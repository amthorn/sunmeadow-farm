import React from 'react';
import ReactDOM from 'react-dom/client';
import { debugLog, installDebugHooks } from './debug/debugLogger';
import { ErrorBoundary } from './components/ErrorBoundary';
import App from './App';
import './index.css';

installDebugHooks();

if ('serviceWorker' in navigator && window.location.hostname !== '127.0.0.1') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        debugLog('info', 'pwa', 'Service worker registered', { scope: reg.scope });
      })
      .catch((err) => {
        debugLog('warn', 'pwa', 'Service worker registration skipped or failed', {
          error: String(err),
        });
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
