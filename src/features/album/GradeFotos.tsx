import type { ReactNode } from 'react';
import type { FotoAlbum } from './album';

/** Fotos em quadrados; tocar abre a foto inteira. `acao` desenha algo sobre cada uma (ex.: excluir). */
export function GradeFotos({ fotos, acao }: { fotos: FotoAlbum[]; acao?: (f: FotoAlbum) => ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {fotos.map((f) => (
        <li key={f.id} className="relative">
          <a href={f.fotoUrl} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden bg-folha">
            <img src={f.fotoUrl} alt={f.autorNome ? `Foto de ${f.autorNome}` : 'Foto do álbum'} loading="lazy" className="size-full object-cover" />
          </a>
          {f.autorNome && <p className="mt-1 truncate text-sm text-verde-suave">{f.autorNome}</p>}
          {acao?.(f)}
        </li>
      ))}
    </ul>
  );
}
