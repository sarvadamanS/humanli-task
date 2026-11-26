import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { signToken } from '../utils/jwt';

const publicUser = { id: true, name: true, email: true, role: true, createdAt: true } as const;

export async function register(input: { name: string; email: string; password: string }) {
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw ApiError.conflict('Email is already registered');

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, 10),
      role: Role.USER, // always USER; admins are created via the seed script
    },
    select: publicUser,
  });
  return { user, token: signToken(user.id, user.role) };
}

// Pre-computed hash so a missing user takes as long as a wrong password (no user enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw ApiError.unauthorized('Invalid email or password');

  const { passwordHash: _omit, ...safe } = user;
  return { user: safe, token: signToken(user.id, user.role) };
}
