import { LABEL_LADO, LABEL_RSVP, LABEL_TIPO, type Convidado, type Grupo } from './useConvidados';

const CABECALHO = ['Grupo', 'Nome', 'Tipo', 'Lado', 'Telefone', 'Cerimônia', 'Festa', 'Acompanhante'];

const celula = (v: string) => (/[";\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);

function linha(g: Grupo, c: Convidado): string[] {
  return [
    g.nome,
    c.nome,
    LABEL_TIPO[c.tipo],
    LABEL_LADO[c.lado],
    c.telefone ?? '',
    LABEL_RSVP[c.rsvp],
    c.festa ? LABEL_RSVP[c.rsvpFesta] : 'Não convidado',
    c.acompanhanteNome ?? '',
  ];
}

/** `;` e BOM: o Excel em pt-BR abre direto, com acentos. */
export function csvConvidados(grupos: { g: Grupo; convidados: Convidado[] }[]): string {
  const linhas = [CABECALHO, ...grupos.flatMap(({ g, convidados }) => convidados.map((c) => linha(g, c)))];
  return '﻿' + linhas.map((l) => l.map(celula).join(';')).join('\r\n');
}

export function baixarCsvConvidados(grupos: { g: Grupo; convidados: Convidado[] }[]): void {
  const url = URL.createObjectURL(new Blob([csvConvidados(grupos)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'convidados.csv';
  a.click();
  URL.revokeObjectURL(url);
}
