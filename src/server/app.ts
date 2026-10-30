// src/server/app.ts
import fs from 'node:fs';
import path from 'node:path';
import express, { Express } from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { watchesRouter } from './routes/watches';
import { wishlistRouter } from './routes/wishlist';
import { cartRouter } from './routes/cart';
import { ordersRouter, handleOrderCheckout } from './routes/orders';
import { reviewsRouter } from './routes/reviews';
import { adminRouter } from './routes/admin';
import { optionalAuth } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error';
import { securityHeaders, createRateLimiter } from './middleware/security';
import {
  getAllowedCorsOrigins,
  getClientDistDir,
  getUploadsDir,
  isProduction,
} from './config/env';

/**
 * Creates and configures the Express application instance.
 */
export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(securityHeaders);

  // Configurable CORS policy (restricts browser origins when CORS_ORIGINS is defined)
  const allowedOrigins = getAllowedCorsOrigins();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || !allowedOrigins) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Serve uploaded watch photos safely from persistent uploads directory
  const uploadsDir = getUploadsDir();
  if (!fs.existsSync(uploadsDir)) {
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch {
      // Ignore directory creation errors in restricted environments
    }
  }
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(uploadsDir, { maxAge: '7d', fallthrough: false })
  );

  // Brute-force & abuse rate limiters
  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    keyPrefix: 'auth',
    message: 'Too many authentication attempts. Please wait a few minutes and try again.',
  });

  const checkoutRateLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 25,
    keyPrefix: 'checkout',
    message: 'Too many checkout submissions from this IP. Please wait before placing another order.',
  });

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Apply targeted rate limiters to sensitive auth & checkout endpoints
  app.use('/api/auth/login', authRateLimiter);
  app.use('/api/auth/register', authRateLimiter);
  app.use('/auth/login', authRateLimiter);
  app.use('/auth/register', authRateLimiter);

  // Mount API routers under /api/*
  app.use('/api/auth', authRouter);
  app.use('/api/watches', watchesRouter);
  app.use('/api/wishlist', wishlistRouter);
  app.use('/api/cart', cartRouter);
  app.post('/api/orders', checkoutRateLimiter);
  app.post('/api/orders/checkout', checkoutRateLimiter);
  app.use('/api/orders', ordersRouter);
  app.post('/api/checkout', checkoutRateLimiter, optionalAuth, handleOrderCheckout);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/admin', adminRouter);

  // Production / Static Frontend Serving (`dist/client`)
  // Placed BEFORE secondary non-`/api` alias routes so browser HTML navigation to
  // `/admin`, `/watches/:id`, `/orders`, etc. serves the React SPA (`index.html`),
  // while JSON API calls (`Accept: application/json`) continue reaching alias routers.
  const shouldServeStatic =
    isProduction() || String(process.env.SERVE_STATIC).toLowerCase() === 'true';

  if (shouldServeStatic) {
    const clientDistDir = getClientDistDir();
    const indexHtmlPath = path.join(clientDistDir, 'index.html');

    if (fs.existsSync(indexHtmlPath)) {
      app.use(express.static(clientDistDir, { index: false, maxAge: '1d' }));

      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
          next();
          return;
        }
        const accept = String(req.headers.accept || '');
        if (accept.includes('text/html')) {
          res.sendFile(indexHtmlPath);
          return;
        }
        next();
      });
    }
  }

  // Mount secondary alias routes (without /api prefix) for API client flexibility
  app.use('/auth', authRouter);
  app.use('/watches', watchesRouter);
  app.use('/wishlist', wishlistRouter);
  app.use('/cart', cartRouter);
  app.post('/orders', checkoutRateLimiter);
  app.post('/orders/checkout', checkoutRateLimiter);
  app.use('/orders', ordersRouter);
  app.post('/checkout', checkoutRateLimiter, optionalAuth, handleOrderCheckout);
  app.use('/reviews', reviewsRouter);
  app.use('/admin', adminRouter);

  // Error handling middleware
  app.use(errorHandler);
  app.use(notFoundHandler);

  return app;
}

export const app = createApp();
