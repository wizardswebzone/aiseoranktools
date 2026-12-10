import { StrictMode, startTransition } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App, { preloadRoute } from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root')!;
preloadRoute(window.location.pathname).finally(() => {
  const root = createRoot(rootEl);
  startTransition(() => {
    root.render(
      <StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StrictMode>,
    );
  });
});
