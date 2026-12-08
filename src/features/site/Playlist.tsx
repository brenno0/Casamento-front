import { useRef, useState } from 'react';

interface Musica {
  id: number;
  titulo: string;
  url: string;
}

const ICONES = {
  anterior: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
  tocar: 'M8 5v14l11-7z',
  pausar: 'M6 19h4V5H6zm8-14v14h4V5z',
  proxima: 'M6 18l8.5-6L6 6zM16 6v12h2V6z',
};

function BotaoPlayer({ icone, rotulo, onClick }: { icone: keyof typeof ICONES; rotulo: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} onClick={onClick} className="grid size-10 place-items-center rounded-full hover:bg-linho/15">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
        <path d={ICONES[icone]} />
      </svg>
    </button>
  );
}

/** Player flutuante, como no iCasei. O navegador não deixa tocar sozinho: a pessoa dá o play. */
export function Playlist({ musicas }: { musicas: Musica[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [atual, setAtual] = useState(0);
  const [tocando, setTocando] = useState(false);
  const musica = musicas[atual % musicas.length]!;

  const ir = (delta: number) => {
    // O `src` muda no próximo render; `autoPlay` segue tocando se já estava.
    setAtual((i) => (i + delta + musicas.length) % musicas.length);
  };
  const alternar = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => setTocando(false));
    else el.pause();
  };

  return (
    <aside
      aria-label="Música"
      className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-1 rounded-full bg-verde py-1 pr-4 pl-1 text-linho shadow-lg"
    >
      <audio
        ref={audio}
        src={musica.url}
        preload="none"
        autoPlay={tocando}
        onPlay={() => setTocando(true)}
        onPause={() => setTocando(false)}
        onEnded={() => {
          setTocando(true);
          ir(1);
        }}
      />
      {musicas.length > 1 && <BotaoPlayer icone="anterior" rotulo="Música anterior" onClick={() => ir(-1)} />}
      <BotaoPlayer icone={tocando ? 'pausar' : 'tocar'} rotulo={tocando ? 'Pausar' : 'Tocar'} onClick={alternar} />
      {musicas.length > 1 && <BotaoPlayer icone="proxima" rotulo="Próxima música" onClick={() => ir(1)} />}
      <span aria-live="polite" className="ml-1 max-w-48 truncate text-sm">
        {musica.titulo}
      </span>
    </aside>
  );
}
