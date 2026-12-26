import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { queryClient } from './lib/queryClient';
import { createAppRouter } from './router';
import './styles/theme.css';

// Aba aberta antes de um deploy pede chunks que não existem mais: recarrega para pegar a versão nova.
window.addEventListener('vite:preloadError', (evento) => {
  const ultima = Number(sessionStorage.getItem('recarregou-deploy') ?? 0);
  if (Date.now() - ultima < 10_000) return; // já recarregou agora há pouco: deixa o erro aparecer
  evento.preventDefault();
  sessionStorage.setItem('recarregou-deploy', String(Date.now()));
  window.location.reload();
});

const router = createAppRouter();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
