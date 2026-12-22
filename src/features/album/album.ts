import { apiFetch } from '../../lib/api';

export interface FotoAlbum {
  id: number;
  fotoUrl: string;
  autorNome: string;
  criadoEm: string;
}

export interface Desafio {
  codigo: string;
  titulo: string;
  descricao: string;
  fotos: FotoAlbum[];
}

export interface DesafioPainel extends Desafio {
  id: number;
  ordem: number;
  ativo: boolean;
}

/** Link que vai no QR code impresso. */
export const linkDesafio = (codigo: string) => `${window.location.origin}/desafio/${codigo}`;

const LADO_MAXIMO = 2048;

/**
 * Reduz a foto do celular (10+ MB) para um JPEG de até 2048px antes do envio.
 * Se o navegador não decodificar o arquivo, envia o original e o servidor decide.
 */
export async function reduzirFoto(arquivo: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
    return blob ?? arquivo;
  } catch {
    return arquivo;
  }
}

export async function enviarFotoDesafio(codigo: string, arquivo: File, autorNome: string): Promise<FotoAlbum> {
  const form = new FormData();
  form.append('arquivo', await reduzirFoto(arquivo), 'foto.jpg');
  const query = new URLSearchParams({ autorNome: autorNome.trim() });
  return apiFetch<FotoAlbum>(`/publico/desafios/${encodeURIComponent(codigo)}/fotos?${query}`, { method: 'POST', body: form });
}
