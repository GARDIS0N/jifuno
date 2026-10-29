import {createRoot} from 'react-dom/client';
import { AppErrorBoundary } from './components/common/AppErrorBoundary.js';
import { registerServiceWorker } from './serviceWorkerRegistration.js';
import { initPostHog } from './services/posthog.js';
import { initFrontendSentry } from './services/sentry.js';
import { errorTracker } from './utils/errorTracking.js';
import './index.css';

registerServiceWorker();
initPostHog();
initFrontendSentry();
errorTracker.init();

const root = createRoot(document.getElementById('root')!);

function Splash({ failed }: { failed?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        background: '#06140F',
        color: '#ECFDF5',
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          border: '4px solid #10B981',
          borderTopColor: 'transparent',
          animation: failed ? 'none' : 'jifuno-splash-spin 0.9s linear infinite',
        }}
      />
      <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 0.5 }}>Jifuno</div>
      {failed && (
        <>
          <div style={{ fontSize: 14, opacity: 0.8 }}>Could not load the app. Check your connection.</div>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 20px',
              borderRadius: 12,
              border: 'none',
              background: '#10B981',
              color: '#06140F',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </>
      )}
      <style>{'@keyframes jifuno-splash-spin { to { transform: rotate(360deg); } }'}</style>
    </div>
  );
}

// Paint the splash immediately, then load the app and curriculum data.
root.render(<Splash />);

import('./App.js')
  .then(({ default: App }) => {
    root.render(
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    );
  })
  .catch((err) => {
    console.error('Failed to load app bundle', err);
    root.render(<Splash failed />);
  });
