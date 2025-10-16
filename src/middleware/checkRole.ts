import { Request, Response, NextFunction } from "express";

export const checkRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Please authenticate." });
    }

    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: "You don't have permission to access this resource." });
    }

    next();
  };
};
