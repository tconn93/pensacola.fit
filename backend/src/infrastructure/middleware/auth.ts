/**
 * Firebase token verification middleware.
 * Extracts Bearer token from Authorization header, verifies with Firebase Admin.
 * Attaches decoded token to req.user.
 */
import type { Request, Response, NextFunction } from 'express';
import admin from 'firebase-admin';

export interface AuthRequest extends Request {
  user?: admin.auth.DecodedIdToken;
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: Bearer token required' });
    }
    const idToken = authHeader.slice(7);
    const decodedToken = await admin.auth().verifyIdToken(idToken, true);
    req.user = decodedToken;
    next();
  } catch (error: any) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

/**
 * Optional auth: attaches user if token present, but does not fail if missing.
 */
export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const idToken = authHeader.slice(7);
      const decodedToken = await admin.auth().verifyIdToken(idToken, true);
      req.user = decodedToken;
    }
    next();
  } catch {
    // Token invalid — continue without user
    next();
  }
};
