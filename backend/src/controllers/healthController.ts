import { Request, Response } from 'express';
import { getDatabaseHealth } from '../config/database';
import { getRedisHealth } from '../config/redis';
import { env } from '../config/environment';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiResponse } from '../types';

interface HealthCheck {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  services: {
    database: {
      status: 'healthy' | 'unhealthy';
      latency?: number;
      error?: string;
    };
    redis: {
      status: 'healthy' | 'unhealthy';
      latency?: number;
      error?: string;
    };
  };
  memory: {
    used: number;
    free: number;
    total: number;
    usage_percentage: number;
  };
  system: {
    node_version: string;
    platform: string;
    arch: string;
  };
}

/**
 * Health Controller
 */
export class HealthController {
  /**
   * Comprehensive health check
   */
  healthCheck = asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();

    // Get service health statuses in parallel
    const [dbHealth, redisHealth] = await Promise.all([
      getDatabaseHealth(),
      getRedisHealth()
    ]);

    // Calculate memory usage
    const memUsage = process.memoryUsage();
    const totalMemory = memUsage.heapTotal;
    const usedMemory = memUsage.heapUsed;
    const freeMemory = totalMemory - usedMemory;
    const usagePercentage = Math.round((usedMemory / totalMemory) * 100);

    // Determine overall health status
    const isHealthy = dbHealth.status === 'healthy' && redisHealth.status === 'healthy';

    const healthCheck: HealthCheck = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      environment: env.NODE_ENV,
      version: env.APP_VERSION,
      services: {
        database: dbHealth,
        redis: redisHealth
      },
      memory: {
        used: usedMemory,
        free: freeMemory,
        total: totalMemory,
        usage_percentage: usagePercentage
      },
      system: {
        node_version: process.version,
        platform: process.platform,
        arch: process.arch
      }
    };

    const statusCode = isHealthy ? 200 : 503;
    const response: ApiResponse<HealthCheck> = {
      success: isHealthy,
      data: healthCheck
    };

    res.status(statusCode).json(response);
  });

  /**
   * Simple readiness check for load balancers
   */
  readinessCheck = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Quick database check
      const dbHealth = await getDatabaseHealth();

      if (dbHealth.status === 'healthy') {
        res.status(200).json({
          status: 'ready',
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(503).json({
          status: 'not ready',
          timestamp: new Date().toISOString(),
          reason: 'Database unavailable'
        });
      }
    } catch (error) {
      res.status(503).json({
        status: 'not ready',
        timestamp: new Date().toISOString(),
        reason: 'Health check failed'
      });
    }
  });

  /**
   * Liveness check for container orchestrators
   */
  livenessCheck = asyncHandler(async (req: Request, res: Response) => {
    // Basic liveness check - if this endpoint responds, the process is alive
    res.status(200).json({
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime())
    });
  });

  /**
   * Application version and build info
   */
  version = asyncHandler(async (req: Request, res: Response) => {
    const versionInfo = {
      name: env.APP_NAME,
      version: env.APP_VERSION,
      environment: env.NODE_ENV,
      node_version: process.version,
      build_timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime())
    };

    const response: ApiResponse<typeof versionInfo> = {
      success: true,
      data: versionInfo
    };

    res.json(response);
  });
}

export const healthController = new HealthController();