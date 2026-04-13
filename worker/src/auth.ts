import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

const getSecret = (env: any) => {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET is required in production');
  return new TextEncoder().encode(env.JWT_SECRET);
};

export async function generateToken(userId: number, email: string, env: any): Promise<string> {
  const secret = getSecret(env);
  return await new SignJWT({ userId, email })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('24h')
    .sign(secret);
}

export async function verifyToken(token: string, env: any): Promise<{ userId: number; email: string }> {
  const secret = getSecret(env);
  try {
    const verified = await jwtVerify(token, secret);
    return {
      userId: verified.payload.userId as number,
      email: verified.payload.email as string,
    };
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
