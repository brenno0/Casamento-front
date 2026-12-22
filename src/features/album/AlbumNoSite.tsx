import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../../lib/api';
import type { Desafio } from './album';
import { GradeFotos } from './GradeFotos';

/** Conteúdo da seção do álbum no site: fotos dos desafios, agrupadas pelo nome. */
export function AlbumNoSite() {
  const album = useQuery({ queryKey: ['publico', 'album'], queryFn: () => api.get<Desafio[]>('/publico/album') });
  const comFotos = album.data?.filter((d) => d.fotos.length > 0) ?? [];

  if (album.isError) return <p className="text-verde-suave">Não foi possível carregar as fotos agora.</p>;
  if (album.isSuccess && comFotos.length === 0) {
    return <p className="text-center text-lg text-verde-suave">As fotos dos desafios das mesas vão aparecer aqui.</p>;
  }
  return (
    <div className="flex flex-col items-center">
      {comFotos.map((d) => (
        <section key={d.codigo} aria-label={d.titulo} className="mt-10 w-full first:mt-0">
          <h3 className="mb-4 font-caslon text-2xl text-verde">{d.titulo}</h3>
          <GradeFotos fotos={d.fotos} />
        </section>
      ))}
      {comFotos.length > 0 && (
        <Link to="/album" className="botao-pilula mt-12">
          Ver o álbum completo
        </Link>
      )}
    </div>
  );
}
