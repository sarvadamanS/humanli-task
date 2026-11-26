import { RequestHandler, Response } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyToken } from '../utils/jwt';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export const currentUser = (res: Response) => res.locals.user as AuthUser;

/** Verifies the Bearer token, then loads the user fresh from the DB so
 *  deleted users / changed roles take effect immediately. */
export const authenticate: RequestHandler = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw ApiError.unauthorized();

  let userId: string;
  try {
    userId = verifyToken(header.slice(7)).sub;
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) throw ApiError.unauthorized('Invalid or expired token');

  res.locals.user = user;
  next();
});

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (_req, res, next) => {
    if (!roles.includes(currentUser(res).role)) return next(ApiError.forbidden());
    next();
  };
