import cors, { CorsOptions } from 'cors';

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://jifuno.ke',
  'https://www.jifuno.ke',
  'https://jifuno.vercel.app'
];

export function getCorsMiddleware() {
  const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  const allowedOrigins = Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));

  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., server-to-server, curl, same-origin)
      if (!origin) return callback(null, true);

      // Allow exact match, localhost ports (non-production only), or this team's Vercel previews.
      // SECURITY: a bare /^https:\/\/jifuno.*\.vercel\.app$/ would match attacker-owned projects
      // such as jifuno-evil.vercel.app, so previews must be pinned to the team slug.
      const isProd = process.env.NODE_ENV === 'production';
      const teamSlug = (process.env.VERCEL_TEAM_SLUG || '').trim().toLowerCase();
      const previewRegex = teamSlug && /^[a-z0-9-]+$/.test(teamSlug)
        ? new RegExp(`^https://jifuno(?:-[a-z0-9]+)*-${teamSlug}\\.vercel\\.app$`)
        : null;
      const isAllowed =
        allowedOrigins.includes(origin) ||
        (previewRegex !== null && previewRegex.test(origin)) ||
        (!isProd && /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(origin));

      if (isAllowed) {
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
