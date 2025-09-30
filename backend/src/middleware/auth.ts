import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { env } from '../config/environment';
import { logger, securityLogger } from '../utils/logger';
import { ApiResponse, User } from '../types';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

/**
 * Authentication middleware to verify JWT tokens
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Skip auth in development if configured
    if (env.NODE_ENV === 'development' && env.DEV_SKIP_AUTH) {
      req.user = {
        id: 'dev-user-id',
        email: 'dev@example.com',
        role: 'user'
      };
      return next();
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      securityLogger.warn('Missing or invalid authorization header', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.path
      });

      const response: ApiResponse = {
        success: false,
        error: 'Missing or invalid authorization header'
      };
      res.status(401).json(response);
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

      // Verify user still exists and is active
      const user = await db('users')
        .where({ id: decoded.userId })
        .first() as User | undefined;

      if (!user) {
        securityLogger.warn('Token valid but user not found', {
          userId: decoded.userId,
          ip: req.ip
        });

        const response: ApiResponse = {
          success: false,
          error: 'User not found'
        };
        res.status(401).json(response);
        return;
      }

      if (user.status !== 'active') {
        securityLogger.warn('Token valid but user account disabled', {
          userId: user.id,
          status: user.status,
          ip: req.ip
        });

        const response: ApiResponse = {
          success: false,
          error: 'User account is disabled'
        };
        res.status(401).json(response);
        return;
      }

      // Update last login
      await db('users')
        .where({ id: user.id })
        .update({ last_login_at: new Date() });

      req.user = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      next();
    } catch (jwtError) {
      securityLogger.warn('Invalid JWT token', {
        error: jwtError instanceof Error ? jwtError.message : 'Unknown JWT error',
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      const response: ApiResponse = {
        success: false,
        error: 'Invalid token'
      };
      res.status(401).json(response);
      return;
    }
  } catch (error) {
    logger.error('Error in requireAuth middleware:', error);

    const response: ApiResponse = {
      success: false,
      error: 'Internal server error'
    };
    res.status(500).json(response);
    return;
  }
}

/**
 * Role-based authorization middleware
 */
export function requireRole(roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      const response: ApiResponse = {
        success: false,
        error: 'Authentication required'
      };
      res.status(401).json(response);
      return;
    }

    if (!roles.includes(req.user.role)) {
      securityLogger.warn('Insufficient permissions', {
        userId: req.user.id,
        userRole: req.user.role,
        requiredRoles: roles,
        path: req.path,
        ip: req.ip
      });

      const response: ApiResponse = {
        success: false,
        error: 'Insufficient permissions'
      };
      res.status(403).json(response);
      return;
    }

    next();
  };
}

/**
 * Optional authentication middleware
 * Sets user if token is valid, but doesn't require authentication
 */
export async function optionalAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

      const user = await db('users')
        .where({ id: decoded.userId, status: 'active' })
        .first() as User | undefined;

      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
          role: user.role
        };
      }
    } catch (jwtError) {
      // Invalid token, but don't fail - just continue without user
      logger.debug('Invalid token in optional auth', jwtError);
    }

    next();
  } catch (error) {
    logger.error('Error in optionalAuth middleware:', error);
    next(); // Continue without authentication
  }
}

/**
 * Generate JWT tokens
 */
export function generateTokens(user: { id: string; email: string; role: string }) {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role
  };

  const accessToken = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });

  const refreshToken = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN
  });

  const decoded = jwt.decode(accessToken) as JwtPayload;
  const expiresIn = decoded.exp - decoded.iat;

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: expiresIn
  };
}

/**
 * Verify refresh token and generate new access token
 */
export async function refreshAccessToken(refreshToken: string) {
  try {
    const decoded = jwt.verify(refreshToken, env.JWT_SECRET) as JwtPayload;

    // Verify user still exists and is active
    const user = await db('users')
      .where({ id: decoded.userId, status: 'active' })
      .first() as User | undefined;

    if (!user) {
      throw new Error('User not found or inactive');
    }

    return generateTokens({
      id: user.id,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
}