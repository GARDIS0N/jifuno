import {createRoot} from 'react-dom/client';
import App from './App.js';
import { AppErrorBoundary } from './components/common/AppErrorBoundary.js';
import { registerServiceWorker } from './serviceWorkerRegistration.js';
import './index.css';

registerServiceWorker();

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
