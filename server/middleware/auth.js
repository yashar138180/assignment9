import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

function unauthorized(res) {
  return res
    .set("WWW-Authenticate", "Bearer")
    .status(401)
    .json({ error: "Authentication required" });
}

export async function requireAuth(req, res, next) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get("Authorization") ?? "");
  if (!match) {
    return unauthorized(res);
  }

  let payload;
  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return unauthorized(res);
    }
    return next(error);
  }

  if (
    typeof payload?.sub !== "string" ||
    !mongoose.isObjectIdOrHexString(payload.sub)
  ) {
    return unauthorized(res);
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return unauthorized(res);
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    return next();
  };
}