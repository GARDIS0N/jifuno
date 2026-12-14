import cors, { CorsOptions } from 'cors';

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://jifuno.com',
  'https://www.jifuno.com',
  'https://jifuno.ke',
  'https://www.jifuno.ke',
  'https://jifuno.vercel.app'
];

export function isOriginAllowed(origin: string | undefined): boolean {
  // Allow requests with no origin (e.g., server-to-server, curl, same-origin)
  if (!origin) return true;

  const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);
  const appUrl = (process.env.APP_URL || '').trim();
  const allowedOrigins = Array.from(
    new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins, ...(appUrl ? [appUrl] : [])])
  );

  if (allowedOrigins.includes(origin)) return true;

  // Localhost dev origins are permitted only outside production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd && /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(origin)) {
    return true;
  }

  return false;
}

export function getCorsMiddleware() {
  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      } else {
        console.warn(`[CORS Policy]: Origin "${origin}" is not allowed.`);
        return callback(new Error(`CORS Error: Origin ${origin} is not allowed.`));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    credentials: true,
    optionsSuccessStatus: 200 // For legacy browser compatibility with preflight OPTIONS
  };

  return cors(corsOptions);
}
