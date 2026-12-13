import { Role } from "../constants";

// Adds req.user to Express. It is filled in by the authenticate middleware.
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        employeeId: number;
        name: string;
        email: string;
        role: Role;
      };
    }
  }
}

export {};
