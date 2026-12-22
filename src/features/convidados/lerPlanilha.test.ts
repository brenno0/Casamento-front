import { describe, expect, it } from 'vitest';
import { linhasParaCsv } from './lerPlanilha';

describe('linhasParaCsv', () => {
  it('junta com ; e põe aspas onde o texto tem separador, aspas ou quebra', () => {
    const csv = linhasParaCsv([
      ['Grupo', 'Nome', 'Telefone'],
      ['Souza; Lima', 'Ana "Aninha"', '61999990000'],
      ['Carlos', null, true],
    ]);
    expect(csv).toBe('Grupo;Nome;Telefone\r\n"Souza; Lima";"Ana ""Aninha""";61999990000\r\nCarlos;;true');
  });
});
