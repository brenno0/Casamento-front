import type { ReactNode } from 'react';
import { Criatura } from './Criatura';

/** Lista vazia: bandeja tracejada e o fantasminha dormindo, com uma frase do que vai aparecer. */
export function Vazio({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-card border border-dashed border-linha-forte px-6 py-12 text-center text-grafite-suave ${className}`}
    >
      <Criatura nome="Ghost" humor="sleepy" className="size-12" />
      <p>{children}</p>
    </div>
  );
}
