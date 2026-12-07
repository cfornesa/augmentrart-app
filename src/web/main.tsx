import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import App from './App';
// Vite handles stylesheet imports; TypeScript has no CSS declaration in this starter.
// @ts-expect-error Vite resolves CSS imports at build time.
import './styles.css';

const publishableKey = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY;
const application = publishableKey
  ? <ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/"><App /></ClerkProvider>
  : <App />;

createRoot(document.getElementById('root')!).render(<StrictMode>{application}</StrictMode>);
