import { type NextFunction, type Request, type Response } from "express";
import { createRemoteJWKSet, errors as joseErrors, jwtVerify } from "jose";
import { Types } from "mongoose";
import { env } from "../config/env.js";
import { type AuthenticatedUser } from "../types/express.d.js";
import { User, type UserRole } from "../modules/user/user.model.js";
import { AppError } from "../utils/AppError.js";

// ফ্রন্টএন্ড URL-এর সাথে JWT issuer ও audience মিলিয়ে নেওয়া হয় (auth.ts-এর baseURL-এর সমান)
const clientUrl = env.CLIENT_URL.replace(/\/+$/, "");

// JWKS কী সরাসরি ব্যাকএন্ডের `BETTER_AUTH_URL` থেকে আনা হয় যাতে ফ্রন্টএন্ড ঘুরে কোনো সার্কুলার লুপ না হয়
const jwksUrl = new URL("/api/auth/jwks", env.BETTER_AUTH_URL);
const jwks = createRemoteJWKSet(jwksUrl);

/**
 * Authorization হেডার থেকে Bearer JWT টোকেন নিরাপদভাবে আলাদা করে।
 */
function extractBearerToken(
  authorizationHeader: string | undefined,
): string | null {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.trim().split(/\s+/);

  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
}

/**
 * JWT অথেন্টিকেশন মিডলওয়্যার:
 * BetterAuth-এর JWKS দিয়ে টোকেন যাচাই করে এবং MongoDB থেকে সর্বশেষ role ও isActive মিলিয়ে req.user সেট করে।
 * এতে কোনো ইউজার ডিঅ্যাক্টিভেটেড বা ডিমোট হলে পুরোনো টোকেন দিয়েও সাথে সাথে ব্লক হয়ে যাবে।
 */
export async function verifyAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      throw new AppError(401, "Authentication required. Please sign in.");
    }

    const { payload } = await jwtVerify(token, jwks, {
      issuer: clientUrl,
      audience: clientUrl,
    });

    const userId = payload.sub;

    if (typeof userId !== "string" || !Types.ObjectId.isValid(userId)) {
      throw new AppError(401, "Invalid authentication token.");
    }

    // টোকেনের পেলোডে থাকা পুরোনো রোলের ওপর ভরসা না করে ডাটাবেস থেকে সর্বশেষ তথ্য পড়া হচ্ছে
    const user = await User.findById(userId)
      .select("_id name email role isActive")
      .lean();

    if (!user) {
      throw new AppError(401, "User account not found.");
    }

    if (!user.isActive) {
      throw new AppError(
        403,
        "Your account has been deactivated. Please contact support.",
      );
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    if (error instanceof joseErrors.JWTExpired) {
      next(
        new AppError(401, "Session token has expired. Please sign in again."),
      );
      return;
    }

    if (error instanceof joseErrors.JOSEError) {
      next(new AppError(401, "Invalid authentication token."));
      return;
    }

    next(error);
  }
}

/**
 * ডাইনামিক রোল-ভিত্তিক অ্যাক্সেস কন্ট্রোল (RBAC) মিডলওয়্যার:
 * আলাদা আলাদা রোল গার্ড না বানিয়ে allowedRoles তালিকার মাধ্যমে সব রাউট সুরক্ষিত করে।
 */
export function requireRole(allowedRoles: readonly UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Authentication required. Please sign in."));
      return;
    }

    if (!req.user.isActive) {
      next(
        new AppError(
          403,
          "Your account has been deactivated. Please contact support.",
        ),
      );
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(403, "You do not have permission to perform this action."),
      );
      return;
    }

    next();
  };
}

/**
 * কন্ট্রোলার থেকে টাইপ-সেফভাবে req.user সংগ্রহ করে; না থাকলে 401 এরর থ্রো করে।
 */
export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError(401, "Authentication required. Please sign in.");
  }

  return req.user;
}
