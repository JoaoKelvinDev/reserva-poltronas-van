/**
 * Middleware de autenticação JWT para painel admin
 */

import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { config } from '../config/index.js';
import { UnauthorizedError, ForbiddenError } from '../lib/errors.js';

export interface AdminPayload {
  sub: number;
  usuario: string;
  iat: number;
  exp: number;
}

// Estende Request para incluir admin
declare global {
  namespace Express {
    interface Request {
      admin?: AdminPayload;
    }
  }
}

function toAdminPayload(payload: string | JwtPayload): AdminPayload {
  if (typeof payload === 'string') {
    throw new Error('Token inválido');
  }
  const p = payload as JwtPayload & { sub: number; usuario: string; iat: number; exp: number };
  return {
    sub: p.sub,
    usuario: p.usuario,
    iat: p.iat,
    exp: p.exp,
  };
}

/** Middleware: exige token JWT válido */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Token de acesso não fornecido');
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.admin = toAdminPayload(payload);
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Token expirado');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Token inválido');
    }
    throw new UnauthorizedError('Falha na autenticação');
  }
}

/** Middleware opcional: adiciona admin se token válido, mas não exige */
export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.admin = toAdminPayload(payload);
  } catch {
    // Ignora token inválido no modo opcional
  }

  next();
}

/** Gera token JWT para admin */
export function generateAdminToken(admin: { id: number; usuario: string }): string {
  return jwt.sign(
    { sub: admin.id, usuario: admin.usuario },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

/** Verifica token sem middleware (para uso em services) */
export function verifyAdminToken(token: string): AdminPayload | null {
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return toAdminPayload(payload);
  } catch {
    return null;
  }
}