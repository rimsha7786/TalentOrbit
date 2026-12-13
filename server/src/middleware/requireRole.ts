import { NextFunction, Request, Response } from "express";
import { Role } from "../constants";
import { AppError } from "../utils/AppError";

// Use AFTER authenticate. Example: requireRole("HR_ADMIN") lets only HR admins through.
export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to do this");
    }
    next();
  };
}
