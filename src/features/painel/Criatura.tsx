import { CRIATURAS, humorPadrao, olhos, type Criatura as Nome, type Humor } from './criaturas';

/** A criaturinha num ladrilho grafite (raio de 30%). Os olhos são caminhos próprios, então a transição os move. */
export function Criatura({ nome, humor, className = 'size-7' }: { nome: Nome; humor?: Humor; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={`criatura shrink-0 ${className}`}>
      <rect width="40" height="40" rx="12" className="fill-grafite" />
      <path d={CRIATURAS[nome].corpo} className="fill-white" />
      {olhos(nome, humor ?? humorPadrao(nome)).map((o) => (
        <path
          key={o.chave}
          d={o.d}
          className={o.tinta === 'traco' ? 'criatura-olho fill-none stroke-grafite' : o.tinta === 'rubor' ? 'fill-rose' : 'criatura-olho fill-grafite'}
          strokeWidth={o.tinta === 'traco' ? 1.6 : undefined}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
