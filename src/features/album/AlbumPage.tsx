import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { Desafio } from './album';
import { GradeFotos } from './GradeFotos';
import { PaginaAlbum } from './PaginaAlbum';

/** Álbum público: as fotos dos convidados agrupadas pelo desafio. */
export function AlbumPage() {
  const album = useQuery({ queryKey: ['publico', 'album'], queryFn: () => api.get<Desafio[]>('/publico/album') });
  const comFotos = album.data?.filter((d) => d.fotos.length > 0) ?? [];

  return (
    <PaginaAlbum titulo="Nosso álbum" sobretitulo="Fotos dos convidados">
      {album.isPending && <p role="status">Carregando…</p>}
      {album.isError && (
        <p role="alert" className="text-erro">
          Não foi possível carregar o álbum.
        </p>
      )}
      {album.isSuccess && comFotos.length === 0 && (
        <p className="text-lg text-verde-suave">Ainda não tem fotos. Procure o QR code na sua mesa!</p>
      )}
      {comFotos.map((d) => (
        <section key={d.codigo} aria-label={d.titulo} className="mt-14 text-left">
          <h2 className="text-3xl">{d.titulo}</h2>
          <p className="mb-5 mt-1 text-sm text-verde-suave">
            {d.fotos.length} {d.fotos.length === 1 ? 'foto' : 'fotos'}
          </p>
          <GradeFotos fotos={d.fotos} />
        </section>
      ))}
    </PaginaAlbum>
  );
}
