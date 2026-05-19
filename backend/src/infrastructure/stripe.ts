/**
 * Stripe Infrastructure Service
 *
 * Centralizes Stripe SDK initialization and provides high-level functions for:
 *   - Customer management (create, get by ID)
 *   - Checkout sessions
 *   - Customer Portal sessions
 *   - Webhook event verification and processing
 *   - Subscription listing
 *
 * Stripe secret key: STRIPE_SECRET_KEY
 * Webhook signing secret: STRIPE_WEBHOOK_SECRET
 */
import Stripe from 'stripe';
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// Stripe v22 Invoice type augmentation — payment_intent is on the Invoice in this API version
type StripeInvoice = Stripe.Invoice & {
  payment_intent: string | Stripe.PaymentIntent | null;
};

// ─── Stripe Client ────────────────────────────────────────────────────────────

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY environment variable is not set');
  }
  return new Stripe(key, {
    apiVersion: '2025-03-31.basil' as any,
  });
}

// ─── Customers ────────────────────────────────────────────────────────────────

export async function createStripeCustomer(email: string, name?: string): Promise<Stripe.Customer> {
  const stripe = getStripe();
  const customer = await stripe.customers.create({ email, name });
  logger.info({ customerId: customer.id, email }, 'Stripe customer created');
  return customer;
}

export async function getStripeCustomer(customerId: string): Promise<Stripe.Customer> {
  const stripe = getStripe();
  return stripe.customers.retrieve(customerId) as Promise<Stripe.Customer>;
}

// ─── Checkout ─────────────────────────────────────────────────────────────────

export interface CreateCheckoutSessionParams {
  customerId: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export async function createCheckoutSession(
  params: CreateCheckoutSessionParams,
): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    customer: params.customerId,
    line_items: [{ price: params.priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    metadata: params.metadata,
  });
  logger.info({ sessionId: session.id, customerId: params.customerId }, 'Checkout session created');
  return session;
}

// ─── Customer Portal ──────────────────────────────────────────────────────────

export async function createBillingPortalSession(
  customerId: string,
  returnUrl: string,
): Promise<string> {
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
  logger.info({ customerId }, 'Billing portal session created');
  return session.url;
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function listStripeSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
  const stripe = getStripe();
  const subscriptions = await stripe.subscriptions.list({
    customer: customerId,
    status: 'all',
    limit: 10,
    expand: ['data.default_payment_method'],
  });
  return subscriptions.data;
}

// ─── Webhook ──────────────────────────────────────────────────────────────────

/**
 * Verifies the Stripe webhook signature and returns the parsed event.
 * Throws if the signature is invalid or the webhook secret is not configured.
 */
export function verifyWebhookEvent(
  rawBody: Buffer | string,
  signature: string,
): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET environment variable is not set');
  }
  const stripe = getStripe();
  const event = stripe.webhooks.constructEvent(
    rawBody,
    signature,
    webhookSecret,
  );
  logger.info({ type: event.type, eventId: event.id }, 'Webhook event verified');
  return event;
}

/**
 * Processes a verified webhook event and updates local database records.
 * Returns true if the event was handled, false if it was skipped.
 *
 * Supported events:
 *   - checkout.session.completed
 *   - customer.subscription.created
 *   - customer.subscription.updated
 *   - customer.subscription.deleted
 *   - invoice.paid
 *   - invoice.payment_failed
 */
export interface WebhookHandlerDeps {
  prisma: {
    user: {
      findFirst: (args: any) => Promise<any>;
      update: (args: any) => Promise<any>;
    };
    subscription: {
      upsert: (args: any) => Promise<any>;
      findUnique: (args: any) => Promise<any>;
      update: (args: any) => Promise<any>;
    };
    payment: {
      create: (args: any) => Promise<any>;
    };
  };
}

/**
 * Extracts the billing period from the first subscription item.
 * In Stripe API v2025-03-31.basil, current_period_start/end are on SubscriptionItem,
 * not on Subscription itself.
 */
function getSubscriptionPeriod(subscription: Stripe.Subscription): {
  currentPeriodStart: number;
  currentPeriodEnd: number;
} {
  const firstItem = subscription.items?.data?.[0] as any;
  return {
    currentPeriodStart: firstItem?.current_period_start ?? subscription.created,
    currentPeriodEnd: firstItem?.current_period_end ?? (subscription.created + 30 * 24 * 60 * 60),
  };
}

/**
 * Maps Stripe subscription status to our local SubscriptionStatus enum.
 */
function mapSubscriptionStatus(stripeStatus: string): string {
  const statusMap: Record<string, string> = {
    active: 'ACTIVE',
    past_due: 'PAST_DUE',
    canceled: 'CANCELED',
    incomplete: 'INCOMPLETE',
    incomplete_expired: 'INCOMPLETE_EXPIRED',
    trialing: 'TRIALING',
    unpaid: 'UNPAID',
    paused: 'PAUSED',
  };
  return statusMap[stripeStatus] ?? 'INCOMPLETE';
}

export async function processWebhookEvent(
  event: Stripe.Event,
  deps: WebhookHandlerDeps,
): Promise<boolean> {
  const { prisma } = deps;
  const { type, data } = event;

  switch (type) {
    // ── Checkout completed ────────────────────────────────────────────────────
    case 'checkout.session.completed': {
      const session = data.object as Stripe.Checkout.Session & {
        payment_intent?: string | null;
      };
      logger.info({ sessionId: session.id, customerId: session.customer }, 'Checkout completed');

      // Update the user's stripeCustomerId if we don't have it
      if (session.customer && session.metadata?.userId) {
        await prisma.user.update({
          where: { id: session.metadata.userId },
          data: { stripeCustomerId: session.customer as string },
        }).catch(() => {
          // User may not exist or already has the customer ID set
        });
      }

      // If the session has a subscription attached, record the payment
      if (session.subscription && session.metadata?.userId && session.metadata?.productId) {
        const paymentIntentId = session.payment_intent as string | undefined;
        await prisma.payment.create({
          data: {
            userId: session.metadata.userId,
            productId: session.metadata.productId,
            stripePaymentId: paymentIntentId || session.id,
            amount: (session.amount_total ?? 0) / 100,
            currency: session.currency ?? 'usd',
            status: 'SUCCEEDED',
          },
        }).catch((err: any) => {
          logger.warn({ err, sessionId: session.id }, 'Failed to create payment record for checkout.session.completed');
        });
      }
      return true;
    }

    // ── Subscription events ───────────────────────────────────────────────────
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      const stripePriceId = subscription.items?.data[0]?.price?.id;

      // Find user by stripeCustomerId
      const user = await prisma.user.findFirst({ where: { stripeCustomerId: customerId } });
      if (!user) {
        logger.warn({ customerId }, 'No user found for Stripe customer');
        return false;
      }

      const { currentPeriodStart, currentPeriodEnd } = getSubscriptionPeriod(subscription);

      await prisma.subscription.upsert({
        where: { stripeSubscriptionId: subscription.id },
        create: {
          stripeSubscriptionId: subscription.id,
          userId: user.id,
          productId: stripePriceId || 'unknown',
          status: mapSubscriptionStatus(subscription.status),
          currentPeriodStart: new Date(currentPeriodStart * 1000),
          currentPeriodEnd: new Date(currentPeriodEnd * 1000),
          cancelAtPeriodEnd: (subscription as any).cancel_at_period_end ?? false,
          canceledAt: (subscription as any).canceled_at ? new Date((subscription as any).canceled_at * 1000) : null,
          trialEnd: (subscription as any).trial_end ? new Date((subscription as any).trial_end * 1000) : null,
        },
        update: {
          status: mapSubscriptionStatus(subscription.status),
          currentPeriodStart: new Date(currentPeriodStart * 1000),
          currentPeriodEnd: new Date(currentPeriodEnd * 1000),
          cancelAtPeriodEnd: (subscription as any).cancel_at_period_end ?? false,
          canceledAt: (subscription as any).canceled_at ? new Date((subscription as any).canceled_at * 1000) : null,
          trialEnd: (subscription as any).trial_end ? new Date((subscription as any).trial_end * 1000) : null,
        },
      });

      logger.info({ subscriptionId: subscription.id, status: subscription.status }, 'Subscription synced');
      return true;
    }

    case 'customer.subscription.deleted': {
      const subscription = data.object as Stripe.Subscription;

      await prisma.subscription.update({
        where: { stripeSubscriptionId: subscription.id },
        data: {
          status: 'CANCELED',
          canceledAt: new Date(),
          cancelAtPeriodEnd: false,
        },
      }).catch((err: any) => {
        logger.warn({ err, subscriptionId: subscription.id }, 'Failed to update deleted subscription');
      });

      logger.info({ subscriptionId: subscription.id }, 'Subscription deleted');
      return true;
    }

    // ── Invoice events ─────────────────────────────────────────────────────────
    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const invoice = data.object as StripeInvoice;
      const customerId = invoice.customer as string;

      const user = await prisma.user.findFirst({ where: { stripeCustomerId: customerId } });
      if (!user) {
        logger.warn({ customerId }, 'No user found for Stripe customer on invoice event');
        return false;
      }

      if (invoice.payment_intent) {
        const paymentIntentId = typeof invoice.payment_intent === 'string'
          ? invoice.payment_intent
          : invoice.payment_intent.id;

        await prisma.payment.create({
          data: {
            userId: user.id,
            stripePaymentId: paymentIntentId,
            amount: (invoice.amount_paid || invoice.total) / 100,
            currency: invoice.currency,
            status: invoice.status === 'paid' ? 'SUCCEEDED' : 'FAILED',
            description: invoice.description || `Invoice ${invoice.number || invoice.id}`,
          },
        }).catch((err: any) => {
          logger.warn({ err, invoiceId: invoice.id }, 'Failed to create payment record for invoice');
        });
      }

      logger.info({ invoiceId: invoice.id, status: invoice.status }, 'Invoice event processed');
      return true;
    }

    default:
      logger.debug({ type }, 'Unhandled webhook event type');
      return false;
  }
}
