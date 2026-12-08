import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { formatarTempo } from './tempo';

interface Musica {
  id: number;
  titulo: string;
  url: string;
}

const CHAVE_RESPOSTA = 'musica-perguntada';

const ICONES = {
  anterior: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
  tocar: 'M8 5v14l11-7z',
  pausar: 'M6 19h4V5H6zm8-14v14h4V5z',
  proxima: 'M6 18l8.5-6L6 6zM16 6v12h2V6z',
  som: 'M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4',
  mudo: 'M3 9v6h4l5 5V4L7 9zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z',
};

/** No iPhone o volume só muda pelos botões do aparelho: o atributo é ignorado. */
const volumeAjustavel = () => {
  const teste = document.createElement('audio');
  teste.volume = 0.5;
  return teste.volume === 0.5;
};

function BotaoPlayer({ icone, rotulo, onClick }: { icone: keyof typeof ICONES; rotulo: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} onClick={onClick} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-linho/15">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
        <path d={ICONES[icone]} />
      </svg>
    </button>
  );
}

interface FaixaProps {
  rotulo: string;
  max: number;
  passo: number;
  valor: number;
  onChange: (v: number) => void;
  className: string;
}

function Faixa({ rotulo, max, passo, valor, onChange, className }: FaixaProps) {
  const preenchido = max > 0 ? `${(valor / max) * 100}%` : '0%';
  return (
    <input
      type="range"
      aria-label={rotulo}
      min={0}
      max={max}
      step={passo}
      value={valor}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ '--preenchido': preenchido } as CSSProperties}
      className={`faixa-player ${className}`}
    />
  );
}

/** Fica abaixo do envelope (z-50): aparece quando o convite é aberto. */
function PerguntaMusica({ onResposta }: { onResposta: (tocar: boolean) => void }) {
  const tocar = useRef<HTMLButtonElement>(null);
  useEffect(() => tocar.current?.focus(), []);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-tinta/40 p-gutter">
      <div role="dialog" aria-modal="true" aria-labelledby="pergunta-musica" className="w-full max-w-sm rounded-2xl bg-linho p-8 text-center shadow-xl">
        <p id="pergunta-musica" className="font-caslon text-2xl text-verde">
          Quer ouvir nossas músicas enquanto passeia pelo site?
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button ref={tocar} type="button" onClick={() => onResposta(true)} className="botao px-6">
            Tocar música
          </button>
          <button type="button" onClick={() => onResposta(false)} className="botao-contorno px-6">
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}

/** Player flutuante, como no iCasei. O navegador só deixa tocar depois de um clique. */
export function Playlist({ musicas }: { musicas: Musica[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  // Ao trocar de faixa, segue tocando se já estava.
  const continuar = useRef(false);
  const [perguntar, setPerguntar] = useState(() => !sessionStorage.getItem(CHAVE_RESPOSTA));
  const [atual, setAtual] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [tempo, setTempo] = useState({ agora: 0, total: 0 });
  const [volume, setVolume] = useState(1);
  const [mudo, setMudo] = useState(false);
  const [comVolume] = useState(volumeAjustavel);
  const musica = musicas[atual % musicas.length]!;

  useEffect(() => {
    if (continuar.current) void audio.current?.play().catch(() => setTocando(false));
  }, [atual]);

  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = volume;
    audio.current.muted = mudo;
  }, [volume, mudo]);

  const tocar = () => {
    continuar.current = true;
    void audio.current?.play().catch(() => setTocando(false));
  };
  const pausar = () => {
    continuar.current = false;
    audio.current?.pause();
  };
  const ir = (delta: number) => setAtual((i) => (i + delta + musicas.length) % musicas.length);
  const responder = (sim: boolean) => {
    sessionStorage.setItem(CHAVE_RESPOSTA, '1');
    setPerguntar(false);
    if (sim) tocar();
  };

  return (
    <>
      {perguntar && <PerguntaMusica onResposta={responder} />}
      <aside aria-label="Música" className="fixed bottom-4 left-4 z-30 w-[min(22rem,calc(100vw-2rem))] rounded-2xl bg-verde px-2 pt-1 pb-2 text-linho shadow-lg">
        <audio
          ref={audio}
          src={musica.url}
          preload="metadata"
          onPlay={() => setTocando(true)}
          onPause={() => setTocando(false)}
          onTimeUpdate={(e) => setTempo({ agora: e.currentTarget.currentTime, total: e.currentTarget.duration })}
          onLoadedMetadata={(e) => setTempo({ agora: 0, total: e.currentTarget.duration })}
          onEnded={() => {
            continuar.current = true;
            ir(1);
          }}
        />
        <div className="flex items-center">
          {musicas.length > 1 && <BotaoPlayer icone="anterior" rotulo="Música anterior" onClick={() => ir(-1)} />}
          <BotaoPlayer icone={tocando ? 'pausar' : 'tocar'} rotulo={tocando ? 'Pausar' : 'Tocar'} onClick={tocando ? pausar : tocar} />
          {musicas.length > 1 && <BotaoPlayer icone="proxima" rotulo="Próxima música" onClick={() => ir(1)} />}
          <span aria-live="polite" className="mx-2 min-w-0 flex-1 truncate text-sm">
            {musica.titulo}
          </span>
          <BotaoPlayer icone={mudo ? 'mudo' : 'som'} rotulo={mudo ? 'Ligar o som' : 'Silenciar'} onClick={() => setMudo(!mudo)} />
          {comVolume && (
            <Faixa
              rotulo="Volume"
              max={1}
              passo={0.05}
              valor={mudo ? 0 : volume}
              onChange={(v) => {
                setVolume(v);
                setMudo(false);
              }}
              className="mr-2 w-16"
            />
          )}
        </div>
        <div className="flex items-center gap-2 px-2 text-[0.6875rem] tabular-nums opacity-80">
          <span>{formatarTempo(tempo.agora)}</span>
          <Faixa
            rotulo="Posição da música"
            max={tempo.total || 0}
            passo={1}
            valor={tempo.agora}
            onChange={(v) => {
              if (audio.current) audio.current.currentTime = v;
            }}
            className="min-w-0 flex-1"
          />
          <span>{formatarTempo(tempo.total)}</span>
        </div>
      </aside>
    </>
  );
}
