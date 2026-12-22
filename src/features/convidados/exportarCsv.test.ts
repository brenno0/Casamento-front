import { csvConvidados } from './exportarCsv';
import type { Convidado, Grupo } from './useConvidados';

const base: Convidado = {
  id: 1,
  grupoId: 1,
  nome: 'Ana; "Aninha"',
  tipo: 'adulto',
  lado: 'noiva',
  funcao: null,
  telefone: '11988887777',
  email: null,
  acompanhantePermitido: true,
  acompanhanteNome: 'Beto',
  acompanhanteRsvp: 'vai',
  festa: true,
  rsvp: 'vai',
  rsvpFesta: 'nao_vai',
  rsvpEm: null,
};
const g = { nome: 'Família' } as Grupo;

describe('csvConvidados', () => {
  it('gera cabeçalho, escapa ; e aspas e marca quem não foi chamado à festa', () => {
    const csv = csvConvidados([{ g, convidados: [base, { ...base, id: 2, nome: 'Rui', festa: false }] }]);
    expect(csv.split('\r\n')).toEqual([
      '﻿Grupo;Nome;Tipo;Lado;Telefone;Cerimônia;Festa;Acompanhante',
      'Família;"Ana; ""Aninha""";Adulto;Noiva;11988887777;Vai;Não vai;Beto',
      'Família;Rui;Adulto;Noiva;11988887777;Vai;Não convidado;Beto',
    ]);
  });
});
