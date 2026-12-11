import { NextFunction, Request, Response } from 'express';
import { AccountStatus, UserRole } from '@prisma/client';
import { AUTH_COOKIE_NAME, verifyToken } from '../lib/auth';
import { prisma } from '../lib/prisma';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  name: string;
  email: string | null;
  phone: string;
  accountStatus: AccountStatus;
  hospitalId?: string;
  doctorId?: string;
  pharmacyId?: string;
  patientId?: string;
  doctorAuthorized?: boolean;
  verificationStatus?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : undefined;
    const token = req.cookies?.[AUTH_COOKIE_NAME] || bearer;

    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        hospitalProfile: { select: { id: true, verificationStatus: true } },
        doctorProfile: { select: { id: true, isAuthorized: true, verificationStatus: true } },
        pharmacyProfile: { select: { id: true, verificationStatus: true } },
        patientProfile: { select: { id: true } }
      }
    });

    if (!user) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }

    if (user.accountStatus === 'SUSPENDED' || user.accountStatus === 'DEACTIVATED') {
      res.status(403).json({
        error: `Your account is ${user.accountStatus.toLowerCase()}. Please contact Mazezha support.`
      });
      return;
    }

    req.user = {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      accountStatus: user.accountStatus,
      hospitalId: user.hospitalProfile?.id,
      doctorId: user.doctorProfile?.id,
      pharmacyId: user.pharmacyProfile?.id,
      patientId: user.patientProfile?.id,
      doctorAuthorized: user.doctorProfile?.isAuthorized,
      verificationStatus:
        user.hospitalProfile?.verificationStatus ||
        user.doctorProfile?.verificationStatus ||
        user.pharmacyProfile?.verificationStatus
    };

    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}

export function requireActiveAccount(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.accountStatus !== 'ACTIVE') {
    res.status(403).json({
      error: 'Your account is pending verification and cannot perform this action yet.',
      accountStatus: req.user.accountStatus
    });
    return;
  }
  next();
}
