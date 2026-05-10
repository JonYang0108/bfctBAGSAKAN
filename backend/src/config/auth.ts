import dotenv from "dotenv";
import jwt, { Secret, SignOptions } from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { StringValue } from "ms";

dotenv.config();

const JWT_SECRET: Secret = (() => {
  const v = process.env.JWT_SECRET;
  if (!v) {
    console.warn(
      "[backend] JWT_SECRET is not set, using development fallback secret.",
    );
    return "dev-jwt-secret-change-me" as Secret;
  }
  return v as Secret;
})();
const JWT_EXPIRES_IN: StringValue = (process.env.JWT_EXPIRES_IN ||
  "7d") as StringValue;

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
}

export function generateToken(payload: AuthPayload): string {
  const options: SignOptions = { expiresIn: JWT_EXPIRES_IN };
  return jwt.sign(payload, JWT_SECRET, options);
}

export function verifyToken(token: string): AuthPayload {
  return jwt.verify(token, JWT_SECRET) as AuthPayload;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}
