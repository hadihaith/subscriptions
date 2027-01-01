import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ensureTemporal } from './utils/temporal';
import './styles.css';

async function bootstrap() {
  await ensureTemporal();
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root mount element not found.');
  }
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void bootstrap();
