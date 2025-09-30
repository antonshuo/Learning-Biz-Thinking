import winston from 'winston';
import { env } from '../config/environment';

// Create logger instance
export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      return JSON.stringify({
        timestamp,
        level,
        message,
        service: env.APP_NAME,
        environment: env.NODE_ENV,
        version: env.APP_VERSION,
        ...meta
      });
    })
  ),
  defaultMeta: {
    service: env.APP_NAME,
    environment: env.NODE_ENV,
    version: env.APP_VERSION
  },
  transports: []
});

// Console transport for development
if (env.NODE_ENV === 'development') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
        return `${timestamp} [${level}]: ${message}${metaStr}`;
      })
    )
  }));
} else {
  // Production logging to console (for container logs)
  logger.add(new winston.transports.Console());
}

// File transports for production
if (env.NODE_ENV === 'production') {
  // Error logs
  logger.add(new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    )
  }));

  // Combined logs
  logger.add(new winston.transports.File({
    filename: 'logs/combined.log',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    )
  }));
}

// Request logger for HTTP requests
export const httpLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: {
    service: `${env.APP_NAME}-http`,
    environment: env.NODE_ENV
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          return `${timestamp} [${level}]: ${message} ${JSON.stringify(meta)}`;
        })
      )
    })
  ]
});

// Performance logger
export const performanceLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: {
    service: `${env.APP_NAME}-performance`,
    environment: env.NODE_ENV
  },
  transports: [
    new winston.transports.Console()
  ]
});

// Security logger
export const securityLogger = winston.createLogger({
  level: 'warn',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: {
    service: `${env.APP_NAME}-security`,
    environment: env.NODE_ENV
  },
  transports: [
    new winston.transports.Console(),
    ...(env.NODE_ENV === 'production' ? [
      new winston.transports.File({
        filename: 'logs/security.log',
        maxsize: 5242880,
        maxFiles: 10
      })
    ] : [])
  ]
});

// Export default logger
export default logger;