
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const SESSION_COOKIE = "vendorbridge_session";

export function createSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000
  };
}

export function clearSessionCookieOptions() {
  const { httpOnly, secure, sameSite, path } =
    createSessionCookieOptions();

  return { httpOnly, secure, sameSite, path };
}

export function setSessionCookie(response, user) {
  const token = jwt.sign(
    { sub: user.id },
    process.env.AUTH_SECRET,
    { expiresIn: "8h" }
  );

  response.cookie(
    SESSION_COOKIE,
    token,
    createSessionCookieOptions()
  );
}

export async function requireAuth(request, response, next) {
  const token = request.cookies?.[SESSION_COOKIE];

  if (!token) {
    return response.status(401).json({
      message: "Authentication is required."
    });
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.AUTH_SECRET
    );

    const user = await User.findById(payload.sub);

    if (!user || user.disabled) {
      return response.status(401).json({
        message: "Your session is no longer valid."
      });
    }

    request.user = user;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return response.status(401).json({
        message: "Your session has expired. Sign in again."
      });
    }

    next(error);
  }
}

export function requireRoles(...roles) {
  return (request, response, next) => {
    if (
      !request.user ||
      !roles.includes(request.user.role)
    ) {
      return response.status(403).json({
        message: "You are not authorized."
      });
    }

    next();
  };
}
