import type { Row } from 'read-excel-file/browser';

/** Aba que o modelo `.xlsx` pede para preencher; a de exemplo nunca é importada. */
const ABA = 'Convidados';
// Telefones e números ficam como o texto digitado.
const OPCOES = { parseNumber: (n: string) => n };

function celulaCsv(valor: Row<string>[number]): string {
  const texto = valor === null ? '' : valor instanceof Date ? valor.toISOString().slice(0, 10) : String(valor);
  return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export const linhasParaCsv = (linhas: Row<string>[]) => linhas.map((l) => l.map(celulaCsv).join(';')).join('\r\n');

/** Texto CSV do arquivo: `.xlsx` (modelo com listas) vira CSV aqui, e a API continua só com CSV. */
export async function lerPlanilha(arquivo: File): Promise<string> {
  if (!/\.xlsx$/i.test(arquivo.name)) return arquivo.text();
  const { readSheet, SheetNotFoundError } = await import('read-excel-file/browser');
  const linhas = await readSheet(arquivo, ABA, OPCOES).catch((e: unknown) => {
    if (e instanceof SheetNotFoundError) return readSheet(arquivo, 1, OPCOES);
    throw e;
  });
  return linhasParaCsv(linhas);
}
