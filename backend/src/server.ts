import { createServer } from 'http';
import { validateEnvironment, env } from './config/environment';
import { initializeApp } from './app';
import { logger } from './utils/logger';
import { closeDatabaseConnection } from './config/database';
import { closeRedisConnection } from './config/redis';

// Validate environment variables on startup
validateEnvironment();

let server: any = null;

/**
 * Start the server
 */
async function startServer(): Promise<void> {
  try {
    // Initialize the Express application
    const app = await initializeApp();

    // Create HTTP server
    server = createServer(app);

    // Start listening
    server.listen(env.PORT, () => {
      logger.info(`🚀 Server running on port ${env.PORT}`, {
        environment: env.NODE_ENV,
        port: env.PORT,
        processId: process.pid,
        nodeVersion: process.version
      });

      if (env.NODE_ENV === 'development') {
        logger.info('📚 API Documentation available at:', {
          swagger: `http://localhost:${env.PORT}/api-docs`,
          health: `http://localhost:${env.PORT}/health`,
          api: `http://localhost:${env.PORT}/api`
        });
      }
    });

    // Handle server errors
    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.syscall !== 'listen') {
        throw error;
      }

      const bind = typeof env.PORT === 'string' ? 'Pipe ' + env.PORT : 'Port ' + env.PORT;

      switch (error.code) {
        case 'EACCES':
          logger.error(`${bind} requires elevated privileges`);
          process.exit(1);
          break;
        case 'EADDRINUSE':
          logger.error(`${bind} is already in use`);
          process.exit(1);
          break;
        default:
          throw error;
      }
    });

    // Handle server listening event
    server.on('listening', () => {
      const addr = server.address();
      const bind = typeof addr === 'string' ? 'pipe ' + addr : 'port ' + addr?.port;
      logger.info(`Server listening on ${bind}`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal: string): Promise<void> {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  if (server) {
    server.close(async (error: Error) => {
      if (error) {
        logger.error('Error during server shutdown:', error);
      } else {
        logger.info('HTTP server closed');
      }

      try {
        // Close database connections
        await closeDatabaseConnection();

        // Close Redis connections
        await closeRedisConnection();

        logger.info('All connections closed. Exiting process.');
        process.exit(0);
      } catch (shutdownError) {
        logger.error('Error during shutdown:', shutdownError);
        process.exit(1);
      }
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
      logger.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 30000);
  } else {
    process.exit(0);
  }
}

// Handle process signals for graceful shutdown
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle process warnings
process.on('warning', (warning) => {
  logger.warn('Process warning:', {
    name: warning.name,
    message: warning.message,
    stack: warning.stack
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  gracefulShutdown('uncaughtException');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', {
    promise,
    reason: reason instanceof Error ? reason.message : reason
  });
  gracefulShutdown('unhandledRejection');
});

// Log process events
process.on('exit', (code) => {
  logger.info(`Process exiting with code: ${code}`);
});

// Start the server
if (require.main === module) {
  startServer().catch((error) => {
    logger.error('Failed to start application:', error);
    process.exit(1);
  });
}

export { startServer, gracefulShutdown };