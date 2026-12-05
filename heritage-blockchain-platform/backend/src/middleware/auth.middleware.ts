import { NextFunction, Request, Response } from "express";
import { TokenServices } from "../services/token.service.js";
import { errorHandler } from "../utils/responseHandler.js";

export class AuthMiddleware {
  static authenticate(req: Request, res: Response, next: NextFunction) {
    const header = req.headers.authorization;

    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'NO_TOKEN_PROVIDED' });
    }

    const token = header.slice(7);
    try {
      const payload = TokenServices.verify(token);
      req.user = payload;
      next();
    } catch (error: any) {
      const message = error.name === 'TokenExpiredError'
        ? 'TOKEN_EXPIRED'
        : 'TOKEN_INVALID';
      return res.status(401).json({ message });
    }
  }

  static optionalAuthenticate(request: Request, response: Response, next: NextFunction) {
    const authHeader = request.headers.authorization;

    // Không có token -> Khách vãng lai, cho đi tiếp với request.user = undefined
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next();
    }

    try {
      const decoded = TokenServices.verify(token);
      request.user = decoded;
      return next();
    } catch {
      // Nếu token hết hạn hoặc không hợp lệ -> trả 401 để frontend interceptor tự refresh token
      return response.status(401).json(errorHandler(401, 'Token không hợp lệ hoặc đã hết hạn'));
    }
  }

}
