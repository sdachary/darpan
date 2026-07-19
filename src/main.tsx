import * as Sentry from '@sentry/react'
Sentry.init({
  dsn: 'https://758e254531e599b2d89e173b124ef5bb@o4511755199774720.ingest.us.sentry.io/4511755228348416',
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.2,
})

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './i18n';
import { ErrorBoundary } from './components/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
