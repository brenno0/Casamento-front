import { Criatura } from './Criatura';
import { criaturaDe } from './criaturas';

/** Cada pessoa é uma criaturinha escolhida pelo nome; o nome fica ao lado ou no title. */
export function Avatar({ nome, className = '' }: { nome: string; className?: string }) {
  return (
    <span title={nome} className={`avatar ${className}`}>
      <Criatura nome={criaturaDe(nome)} className="size-full" />
    </span>
  );
}
