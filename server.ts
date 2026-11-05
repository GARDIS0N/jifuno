import './server/envInit.js';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { apiRouter } from './server/apiRouter.js';
import { getCorsMiddleware } from './server/corsMiddleware.js';
import { securityHeadersMiddleware } from './server/securityHeaders.js';
import { monitoringMiddleware } from './server/monitoring.js';
import { checkRequiredServerEnv } from './server/envCheck.js';

dotenv.config();
dotenv.config({ path: '.env.local' });

// Log presence of required server environment variables on startup
checkRequiredServerEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

const app = express();
app.disable('x-powered-by');
app.use(monitoringMiddleware);
app.use(securityHeadersMiddleware);
app.use(getCorsMiddleware());
app.use(express.json({ limit: '10mb' }));
app.get('/health', (_req, res) => res.redirect('/api/health'));

// Digital Asset Links for Android Trusted Web Activity (TWA) verification
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const assetlinksPath = path.resolve(__dirname, 'public', '.well-known', 'assetlinks.json');
  try {
    if (fs.existsSync(assetlinksPath)) {
      let content = fs.readFileSync(assetlinksPath, 'utf8');
      const envFingerprint = process.env.ANDROID_SHA256_FINGERPRINT || process.env.VITE_ANDROID_SHA256_FINGERPRINT;
      if (envFingerprint) {
        content = content.replace('TODO_SET_PLAY_STORE_SHA256_FINGERPRINT_FROM_PLAY_CONSOLE_APP_SIGNING', envFingerprint);
      }
      res.setHeader('Content-Type', 'application/json');
      return res.send(content);
    }
  } catch (_) {}
  res.status(404).json({ error: 'Asset links not configured' });
});

app.use('/api', apiRouter);

const server = http.createServer(app);

// -------------------------------------------------------------
// Vite middleware / Static Serving
// -------------------------------------------------------------
async function setupServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Jifuno] Server listening on port ${PORT}`);
  });
}

const isTest =
  process.env.NODE_ENV === 'test' ||
  process.argv.some((arg) => typeof arg === 'string' && (arg.includes('test') || arg.includes('.test.')));
if (!isTest) {
  setupServer().catch((err) => {
    console.error('Fatal startup error:', err);
  });
}
