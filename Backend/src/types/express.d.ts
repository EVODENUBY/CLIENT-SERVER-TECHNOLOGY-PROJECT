import type { UserRole } from '../constants/enums';

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: UserRole;
      };
      requestId: string;
    }
  }
}

export {};
