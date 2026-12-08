import { useState } from 'react';
import { urlPlayer } from './playlist';

/** Player flutuante, como no iCasei: o navegador não deixa tocar sozinho, a pessoa dá o play. */
export function Playlist({ link }: { link: string }) {
  const [aberto, setAberto] = useState(false);
  const src = urlPlayer(link);
  if (!src) return null;
  const spotify = src.includes('spotify.com');
  return (
    <aside aria-label="Música" className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2">
      <div hidden={!aberto} className="w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl shadow-lg">
        <iframe
          title="Playlist do casamento"
          src={src}
          className="block w-full"
          height={spotify ? 152 : 200}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      </div>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="botao px-5 shadow-lg">
        {aberto ? 'Esconder música' : '♪ Música'}
      </button>
    </aside>
  );
}
