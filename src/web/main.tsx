import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createAppRouter } from './router.tsx';
import './styles.css';

// After a deploy, a tab that was already open asks for files that are gone.
// The server answers 404 and a reload fetches the new page. The time of the
// last reload stops a loop when the file is still missing afterwards.
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('reloaded-for-deploy'));
  if (Date.now() - last < 60_000) return;
  sessionStorage.setItem('reloaded-for-deploy', String(Date.now()));
  window.location.reload();
});

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});
const router = createAppRouter(queryClient);

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element.');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
