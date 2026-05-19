/**
 * Payment routes (Stripe).
 *
 * GET   /api/payments/products       — available products
 * POST  /api/payments/checkout        — create Stripe checkout session
 * POST  /api/payments/portal          — create Stripe Customer Portal session
 * GET   /api/payments/subscriptions   — user's subscriptions + payment history
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { checkoutSchema, portalSchema } from './validators.js';
import {
  createStripeCustomer,
  getStripeCustomer,
  createCheckoutSession,
  createBillingPortalSession,
} from '../../../infrastructure/stripe.js';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// ─── GET /api/payments/products ──────────────────────────────────────────────

router.get('/payments/products', authMiddleware, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });
    res.json(products);
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/payments/checkout ─────────────────────────────────────────────

router.post(
  '/payments/checkout',
  authMiddleware,
  validate({ body: checkoutSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });

      const user = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: {
          id: true,
          email: true,
          stripeCustomerId: true,
          profile: true,
        },
      });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const product = await prisma.product.findUnique({ where: { id: req.body.productId } });
      if (!product) return res.status(404).json({ error: 'Product not found' });

      // Resolve Stripe Price ID: prefer product.stripeId (or use env mapping as fallback)
      let priceId: string;
      if (product.stripeId && product.stripeId.startsWith('price_')) {
        priceId = product.stripeId;
      } else {
        // Fallback to environment variable mapping by product name
        const envKey = `STRIPE_PRICE_${product.name.toUpperCase().replace(/ /g, '_')}`;
        priceId = process.env[envKey] || '';
      }

      if (!priceId) {
        logger.error({ productId: product.id, productName: product.name }, 'No Stripe price ID for product');
        return res.status(500).json({ error: 'Stripe price not configured for this product' });
      }

      // Get or create Stripe customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        // Check if user already has a Stripe customer ID from a previous purchase
        const customer = await createStripeCustomer(
          user.email,
          (user.profile as any)?.name,
        );
        customerId = customer.id;
        await prisma.user.update({
          where: { id: user.id },
          data: { stripeCustomerId: customerId },
        });
      } else {
        // Verify the customer still exists in Stripe
        try {
          await getStripeCustomer(customerId);
        } catch {
          const customer = await createStripeCustomer(
            user.email,
            (user.profile as any)?.name,
          );
          customerId = customer.id;
          await prisma.user.update({
            where: { id: user.id },
            data: { stripeCustomerId: customerId },
          });
        }
      }

      const successUrl = req.body.successUrl
        || `${req.protocol}://${req.get('host')}/dashboard/settings/billing?success=true`;
      const cancelUrl = req.body.cancelUrl
        || `${req.protocol}://${req.get('host')}/dashboard/settings/billing?canceled=true`;

      const session = await createCheckoutSession({
        customerId,
        priceId,
        successUrl,
        cancelUrl,
        metadata: {
          userId: user.id,
          productId: product.id,
        },
      });

      // Store a pending purchase record
      await prisma.purchaseRecord.create({
        data: {
          userId: user.id,
          productId: product.id,
          quantity: req.body.quantity || 1,
          amount: product.price * (req.body.quantity || 1),
        },
      });

      logger.info({ userId: user.id, productName: product.name, sessionId: session.id }, 'Checkout session created');

      res.json({
        sessionId: session.id,
        sessionUrl: session.url,
        productName: product.name,
        amount: product.price * (req.body.quantity || 1),
        currency: product.currency,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ─── POST /api/payments/portal ───────────────────────────────────────────────

router.post(
  '/payments/portal',
  authMiddleware,
  validate({ body: portalSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });

      const user = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: { id: true, stripeCustomerId: true, email: true, profile: true },
      });
      if (!user) return res.status(404).json({ error: 'User not found' });

      let customerId = user.stripeCustomerId;
      if (!customerId) {
        // Create a Stripe customer if one doesn't exist yet
        const customer = await createStripeCustomer(
          user.email,
          (user.profile as any)?.name,
        );
        customerId = customer.id;
        await prisma.user.update({
          where: { id: user.id },
          data: { stripeCustomerId: customerId },
        });
      }

      const returnUrl = req.body.returnUrl
        || `${req.protocol}://${req.get('host')}/dashboard/settings/billing`;

      const portalUrl = await createBillingPortalSession(customerId, returnUrl);

      logger.info({ userId: user.id }, 'Customer portal session created');

      res.json({ portalUrl });
    } catch (error) {
      next(error);
    }
  },
);

// ─── GET /api/payments/subscriptions ─────────────────────────────────────────

router.get(
  '/payments/subscriptions',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });

      const user = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: { id: true },
      });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const subscriptions = await prisma.subscription.findMany({
        where: { userId: user.id },
        include: { product: true },
        orderBy: { createdAt: 'desc' },
      });

      const payments = await prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      res.json({ subscriptions, recentPayments: payments });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
