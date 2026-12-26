import { describe, expect, it } from 'vitest';
import { montarEstrategias } from './estrategias';

describe('montarEstrategias', () => {
  it('meta de 5 mil, 200 por mês, 15% a.a., 12 parcelas: entrada guardada e depois parcelas', () => {
    const [vista, entrada, parcelas] = montarEstrategias({
      restanteCentavos: 500_000,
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
    const [, financiar] = montarEstrategias({ restanteCentavos: 100_000, mensalCentavos: 20_000, jurosAnualBp: 0, prazoMeses: 10 });
    expect(financiar).toMatchObject({ titulo: 'Financiar tudo', meses: 10, totalCentavos: 100_000 });
  });

  it('sem valor mensal ou meta já paga não calcula nada', () => {
    expect(montarEstrategias({ restanteCentavos: 0, mensalCentavos: 20_000, jurosAnualBp: 0, prazoMeses: 12 })).toEqual([]);
    expect(montarEstrategias({ restanteCentavos: 1, mensalCentavos: 0, jurosAnualBp: 0, prazoMeses: 12 })).toEqual([]);
  });
});
