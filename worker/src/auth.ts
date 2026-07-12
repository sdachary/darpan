import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

interface TokenEnv { JWT_SECRET: string }

const getSecret = (env: TokenEnv) => {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET is required in production');
  return new TextEncoder().encode(env.JWT_SECRET);
};

export async function generateToken(userId: number, email: string, env: TokenEnv): Promise<string> {
  const secret = getSecret(env);
  return await new SignJWT({ userId, email })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('24h')
    .sign(secret);
}

export async function verifyToken(token: string, env: TokenEnv): Promise<{ userId: number; email: string }> {
  const secret = getSecret(env);
  try {
    const verified = await jwtVerify(token, secret);
    return {
      userId: verified.payload.userId as number,
      email: verified.payload.email as string,
    };
  } catch {
    throw new Error('Invalid or expired token');
  }
}

export async function generateResetToken(email: string, env: TokenEnv): Promise<string> {
  const secret = getSecret(env);
  return await new SignJWT({ email, type: 'reset' })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('15m')
    .sign(secret);
}

export async function verifyResetToken(token: string, env: TokenEnv): Promise<string> {
  const secret = getSecret(env);
  try {
    const verified = await jwtVerify(token, secret);
    if (verified.payload.type !== 'reset') throw new Error('Invalid token type');
    return verified.payload.email as string;
  } catch {
    throw new Error('Invalid or expired reset token');
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
