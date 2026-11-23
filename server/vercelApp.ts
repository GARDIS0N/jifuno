import express from 'express';
import dotenv from 'dotenv';
import { apiRouter } from './apiRouter.js';
import { getCorsMiddleware } from './corsMiddleware.js';
import { securityHeadersMiddleware } from './securityHeaders.js';
import { monitoringMiddleware } from './monitoring.js';
import { checkRequiredServerEnv } from './envCheck.js';

dotenv.config();
dotenv.config({ path: '.env.local' });

// Log presence of required server environment variables on startup
checkRequiredServerEnv();

const app = express();
app.disable('x-powered-by');

// Global middleware
app.use(monitoringMiddleware);
app.use(securityHeadersMiddleware);
app.use(getCorsMiddleware());
app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/health', (_req, res) => res.json({ status: 'ok', app: 'Jifuno CBE API', time: new Date().toISOString() }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'Jifuno CBE API', time: new Date().toISOString() }));

// Mount Jifuno CBE API routes under both /api and root rewrite
app.use('/api', apiRouter);
app.use(apiRouter);

export default app;
