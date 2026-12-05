import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Vite handles stylesheet imports; TypeScript has no CSS declaration in this starter.
// @ts-expect-error Vite resolves CSS imports at build time.
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
