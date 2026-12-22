import { create } from 'qrcode';
import { useMemo } from 'react';

/** QR code em SVG puro (imprime nítido em qualquer tamanho). */
export function QrCode({ texto, className = '' }: { texto: string; className?: string }) {
  const { tamanho, caminho } = useMemo(() => {
    const { modules } = create(texto, { errorCorrectionLevel: 'M' });
    let d = '';
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
    }
    return { tamanho: modules.size, caminho: d };
  }, [texto]);
  const margem = 2;
  return (
    <svg
      viewBox={`${-margem} ${-margem} ${tamanho + margem * 2} ${tamanho + margem * 2}`}
      role="img"
      aria-label={`QR code para ${texto}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect x={-margem} y={-margem} width={tamanho + margem * 2} height={tamanho + margem * 2} fill="#fff" />
      <path d={caminho} fill="currentColor" />
    </svg>
  );
}
