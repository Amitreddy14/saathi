import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Ek Type's families: matching Devanagari, Tamil and Latin cuts, self-hosted.
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-thambi-2/500.css';
import '@fontsource/baloo-thambi-2/600.css';
import '@fontsource/baloo-thambi-2/700.css';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta-malar/400.css';
import '@fontsource/mukta-malar/600.css';
import './styles.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
