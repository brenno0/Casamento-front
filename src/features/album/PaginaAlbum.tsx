import type { ReactNode } from 'react';

/** Moldura das páginas públicas do álbum, no papel do site. */
export function PaginaAlbum({ titulo, sobretitulo, children }: { titulo: string; sobretitulo?: string; children?: ReactNode }) {
  return (
    <main className="textura-papel min-h-svh px-gutter py-16 text-center">
      <div className="mx-auto flex max-w-5xl flex-col items-center">
        <img src="/images/aquarela/aliancas.webp" alt="" className="h-16 w-auto" />
        {sobretitulo && <p className="versalete mt-6 text-sm text-ocre">{sobretitulo}</p>}
        <h1 className="mt-3 text-5xl sm:text-6xl">{titulo}</h1>
        <div className="mt-8 w-full">{children}</div>
      </div>
    </main>
  );
}
