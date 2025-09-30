import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/environment';
import { logger, httpLogger } from './utils/logger';
import { testDatabaseConnection } from './config/database';
import { testRedisConnection } from './config/redis';

// Middleware imports
import { rateLimiters } from './middleware/rateLimit';
import {
  globalErrorHandler,
  notFoundHandler,
  handleUncaughtException,
  handleUnhandledRejection
} from './middleware/errorHandler';

// Routes
import routes from './routes';

// Handle uncaught exceptions and unhandled rejections
handleUncaughtException();
handleUnhandledRejection();

/**
 * Create Express application
 */
export function createApp(): express.Application {
  const app = express();

  // Trust proxy for accurate IP addresses
  app.set('trust proxy', 1);

  // Request logging middleware
  app.use((req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - start;
      const logData = {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        duration: `${duration}ms`,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        contentLength: res.get('Content-Length')
      };

      if (res.statusCode >= 400) {
        httpLogger.warn('HTTP Request', logData);
      } else {
        httpLogger.info('HTTP Request', logData);
      }
    });

    next();
  });

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "https://api.openai.com", "https://api.anthropic.com"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false
  }));

  // CORS configuration
  app.use(cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, etc.)
      if (!origin) return callback(null, true);

      const allowedOrigins = [
        env.FRONTEND_URL,
        'http://localhost:3000',
        'http://127.0.0.1:3000'
      ];

      if (env.NODE_ENV === 'development') {
        // Allow all origins in development
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-Total-Count', 'X-Rate-Limit-Remaining']
  }));

  // Rate limiting
  app.use(rateLimiters.general);

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Swagger API documentation
  if (env.NODE_ENV !== 'production') {
    const swaggerOptions = {
      definition: {
        openapi: '3.0.0',
        info: {
          title: 'Startup Research Platform API',
          version: env.APP_VERSION,
          description: 'AI-powered startup research platform based on Manny\'s analysis framework',
          contact: {
            name: 'API Support',
            email: 'support@startup-research.com'
          }
        },
        servers: [
          {
            url: `http://localhost:${env.PORT}`,
            description: 'Development server'
          },
          {
            url: env.NODE_ENV === 'staging' ? 'https://api-staging.startup-research.com' : 'https://api.startup-research.com',
            description: env.NODE_ENV === 'staging' ? 'Staging server' : 'Production server'
          }
        ],
        components: {
          securitySchemes: {
            BearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT'
            }
          }
        }
      },
      apis: ['./src/routes/*.ts', './src/controllers/*.ts']
    };

    const specs = swaggerJsdoc(swaggerOptions);

    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'Startup Research API Documentation'
    }));

    logger.info('Swagger documentation available at /api-docs');
  }

  // Routes
  app.use('/', routes);

  // 404 handler
  app.use(notFoundHandler);

  // Global error handler
  app.use(globalErrorHandler);

  return app;
}

/**
 * Initialize application with dependency checks
 */
export async function initializeApp(): Promise<express.Application> {
  logger.info('Initializing application...');

  // Test database connection
  const dbConnected = await testDatabaseConnection();
  if (!dbConnected) {
    throw new Error('Failed to connect to database');
  }

  // Test Redis connection
  const redisConnected = await testRedisConnection();
  if (!redisConnected) {
    throw new Error('Failed to connect to Redis');
  }

  // Create Express app
  const app = createApp();

  logger.info('Application initialized successfully');
  return app;
}

export default createApp;