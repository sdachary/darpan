import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Fix for potential fetch polyfill issues in some environments
if (typeof window !== 'undefined' && !window.fetch) {
  // If fetch is missing, we might need a polyfill, but we should NOT try to overwrite it if it's a getter
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
