import { describe, expect, it } from 'vitest';
import { aporteNecessario, mesesAte, montarEstrategias, projetarSaldo } from './estrategias';

const SEM_JUROS = { valorCentavos: 1, guardadoCentavos: 0, mensalCentavos: 20_000, jurosAnualBp: 0, prazoMeses: 12, rendimentoAnualBp: 0 };

describe('montarEstrategias', () => {
  it('meta de 5 mil, 200 por mês, 15% a.a., 12 parcelas: entrada guardada e depois parcelas', () => {
    const [vista, entrada, parcelas] = montarEstrategias({
      valorCentavos: 500_000,
      guardadoCentavos: 0,
      rendimentoAnualBp: 0,
      mensalCentavos: 20_000,
      jurosAnualBp: 1500,
      prazoMeses: 12,
    });
    expect(vista).toMatchObject({ meses: 25, totalCentavos: 500_000, jurosCentavos: 0 });
    // 12 x 200 a ~1,17% a.m. financiam ~R$ 2.233; o resto (~R$ 2.767) vira entrada em 14 meses.
    expect(entrada).toMatchObject({ titulo: 'Entrada + parcelas', meses: 14 + 12, jurosCentavos: 17_318 });
    expect(parcelas).toMatchObject({ meses: 30, jurosCentavos: 95_891 });
  });

  it('financia tudo quando a parcela cabe no prazo', () => {
    const [, financiar] = montarEstrategias({ ...SEM_JUROS, valorCentavos: 100_000, prazoMeses: 10 });
    expect(financiar).toMatchObject({ titulo: 'Financiar tudo', meses: 10, totalCentavos: 100_000 });
  });

  it('sem valor mensal ou meta já paga não calcula nada', () => {
    expect(montarEstrategias({ ...SEM_JUROS, valorCentavos: 0 })).toEqual([]);
    expect(montarEstrategias({ ...SEM_JUROS, mensalCentavos: 0 })).toEqual([]);
  });
});

describe('chegar na meta até uma data', () => {
  it('tem 6 mil, armário de 8 mil, rende 15% a.a., até maio: aporte de ~R$ 320 por 5 meses', () => {
    const meses = mesesAte('2027-05', new Date(2026, 11, 26));
    expect(meses).toBe(5);
    const aporte = aporteNecessario(800_000, 600_000, 1500, meses);
    expect(aporte).toBe(32_045);
    const saldos = projetarSaldo(600_000, aporte, 1500, meses);
    expect(saldos).toHaveLength(6);
    expect(saldos[5]).toBeGreaterThanOrEqual(800_000);
    expect(saldos[5]).toBeLessThan(800_100);
  });

  it('rendimento encurta o guardar à vista', () => {
    const [semRendimento] = montarEstrategias({ ...SEM_JUROS, valorCentavos: 800_000, guardadoCentavos: 600_000 });
    const [comRendimento] = montarEstrategias({ ...SEM_JUROS, valorCentavos: 800_000, guardadoCentavos: 600_000, rendimentoAnualBp: 1500 });
    expect(semRendimento?.meses).toBe(10);
    expect(comRendimento?.meses).toBe(8);
  });

  it('já guardado que rende sozinho até a data não precisa de aporte', () => {
    expect(aporteNecessario(610_000, 600_000, 1500, 5)).toBe(0);
  });
});
