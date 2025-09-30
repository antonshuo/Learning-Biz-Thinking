import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../config/database';
import { logger, securityLogger } from '../utils/logger';
import { generateTokens, refreshAccessToken, AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { ApiResponse, User, CreateUserRequest, LoginRequest, AuthTokens } from '../types';

/**
 * Authentication Controller
 */
export class AuthController {
  /**
   * Register a new user
   */
  register = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { email, password, first_name, last_name }: CreateUserRequest = req.body;

    // Check if user already exists
    const existingUser = await db('users').where({ email }).first();
    if (existingUser) {
      throw new AppError('User with this email already exists', 400, 'USER_EXISTS');
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const [newUser] = await db('users')
      .insert({
        email,
        password_hash: passwordHash,
        first_name,
        last_name,
        role: 'user',
        status: 'active'
      })
      .returning('*') as User[];

    // Generate tokens
    const tokens = generateTokens({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role
    });

    logger.info('User registered successfully', {
      userId: newUser.id,
      email: newUser.email
    });

    // Remove password hash from response
    const { password_hash, ...userResponse } = newUser;

    const response: ApiResponse<{
      user: Omit<User, 'password_hash'>;
      tokens: AuthTokens;
    }> = {
      success: true,
      data: {
        user: userResponse,
        tokens
      }
    };

    res.status(201).json(response);
  });

  /**
   * Login user
   */
  login = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { email, password }: LoginRequest = req.body;

    // Find user by email
    const user = await db('users')
      .where({ email })
      .first() as User | undefined;

    if (!user) {
      securityLogger.warn('Login attempt with non-existent email', {
        email,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    // Check if user is active
    if (user.status !== 'active') {
      securityLogger.warn('Login attempt with inactive account', {
        userId: user.id,
        email: user.email,
        status: user.status,
        ip: req.ip
      });

      throw new AppError('Account is disabled', 401, 'ACCOUNT_DISABLED');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      securityLogger.warn('Login attempt with invalid password', {
        userId: user.id,
        email: user.email,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    // Update last login
    await db('users')
      .where({ id: user.id })
      .update({ last_login_at: new Date() });

    // Generate tokens
    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role
    });

    logger.info('User logged in successfully', {
      userId: user.id,
      email: user.email,
      ip: req.ip
    });

    // Remove password hash from response
    const { password_hash, ...userResponse } = user;

    const response: ApiResponse<{
      user: Omit<User, 'password_hash'>;
      tokens: AuthTokens;
    }> = {
      success: true,
      data: {
        user: userResponse,
        tokens
      }
    };

    res.json(response);
  });

  /**
   * Refresh access token
   */
  refreshToken = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      throw new AppError('Refresh token is required', 400, 'MISSING_REFRESH_TOKEN');
    }

    try {
      const tokens = await refreshAccessToken(refresh_token);

      logger.info('Token refreshed successfully', {
        ip: req.ip
      });

      const response: ApiResponse<AuthTokens> = {
        success: true,
        data: tokens
      };

      res.json(response);
    } catch (error) {
      securityLogger.warn('Invalid refresh token attempt', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }
  });

  /**
   * Logout user
   */
  logout = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    // In a stateless JWT system, logout is handled client-side
    // But we can log the logout event for security monitoring

    if (req.user) {
      logger.info('User logged out', {
        userId: req.user.id,
        email: req.user.email,
        ip: req.ip
      });
    }

    const response: ApiResponse<{ message: string }> = {
      success: true,
      data: {
        message: 'Logged out successfully'
      }
    };

    res.json(response);
  });

  /**
   * Get current user profile
   */
  getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const user = await db('users')
      .where({ id: req.user.id })
      .select('id', 'email', 'first_name', 'last_name', 'role', 'status', 'preferences', 'created_at', 'updated_at')
      .first() as Omit<User, 'password_hash'> | undefined;

    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const response: ApiResponse<Omit<User, 'password_hash'>> = {
      success: true,
      data: user
    };

    res.json(response);
  });

  /**
   * Update user profile
   */
  updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const { first_name, last_name, preferences } = req.body;

    const updateData: Partial<User> = {};
    if (first_name) updateData.first_name = first_name;
    if (last_name) updateData.last_name = last_name;
    if (preferences) updateData.preferences = preferences;

    if (Object.keys(updateData).length === 0) {
      throw new AppError('No valid fields to update', 400, 'NO_FIELDS_TO_UPDATE');
    }

    const [updatedUser] = await db('users')
      .where({ id: req.user.id })
      .update({
        ...updateData,
        updated_at: new Date()
      })
      .returning(['id', 'email', 'first_name', 'last_name', 'role', 'status', 'preferences', 'created_at', 'updated_at']) as Omit<User, 'password_hash'>[];

    logger.info('User profile updated', {
      userId: req.user.id,
      updatedFields: Object.keys(updateData)
    });

    const response: ApiResponse<Omit<User, 'password_hash'>> = {
      success: true,
      data: updatedUser
    };

    res.json(response);
  });

  /**
   * Change password
   */
  changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const { current_password, new_password } = req.body;

    // Get current user with password hash
    const user = await db('users')
      .where({ id: req.user.id })
      .first() as User | undefined;

    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(current_password, user.password_hash);

    if (!isCurrentPasswordValid) {
      securityLogger.warn('Invalid current password in change password attempt', {
        userId: user.id,
        ip: req.ip
      });

      throw new AppError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(new_password, saltRounds);

    // Update password
    await db('users')
      .where({ id: user.id })
      .update({
        password_hash: newPasswordHash,
        updated_at: new Date()
      });

    logger.info('Password changed successfully', {
      userId: user.id,
      ip: req.ip
    });

    const response: ApiResponse<{ message: string }> = {
      success: true,
      data: {
        message: 'Password changed successfully'
      }
    };

    res.json(response);
  });
}

export const authController = new AuthController();