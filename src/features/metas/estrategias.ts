import { formatarCentavos as r$ } from '../../lib/dinheiro';

export interface Estrategia {
  titulo: string;
  descricao: string;
  meses: number;
  totalCentavos: number;
  jurosCentavos: number;
}

export interface Plano {
  restanteCentavos: number;
  mensalCentavos: number;
  jurosAnualBp: number;
  prazoMeses: number;
}

function jurosMensal(jurosAnualBp: number): number {
  return (1 + jurosAnualBp / 10_000) ** (1 / 12) - 1;
}

/** Quanto dá para financiar pagando `parcela` por `n` meses (tabela Price). */
function valorFinanciavel(parcela: number, i: number, n: number): number {
  return i === 0 ? parcela * n : (parcela * (1 - (1 + i) ** -n)) / i;
}

function parcelaPara(valor: number, i: number, n: number): number {
  return i === 0 ? valor / n : (valor * i) / (1 - (1 + i) ** -n);
}

function estrategia(titulo: string, descricao: string, meses: number, total: number, restante: number): Estrategia {
  const totalCentavos = Math.round(total);
  return { titulo, descricao, meses, totalCentavos, jurosCentavos: Math.max(0, totalCentavos - restante) };
}

function guardarAVista({ restanteCentavos: r, mensalCentavos: m }: Plano): Estrategia {
  const meses = Math.ceil(r / m);
  return estrategia('Guardar e comprar à vista', `Guardar ${r$(m)} por mês durante ${meses} meses.`, meses, r, r);
}

function entradaMaisParcelas({ restanteCentavos: r, mensalCentavos: m, jurosAnualBp, prazoMeses: n }: Plano): Estrategia {
  const i = jurosMensal(jurosAnualBp);
  const financiavel = valorFinanciavel(m, i, n);
  if (financiavel >= r) {
    const parcela = parcelaPara(r, i, n);
    return estrategia('Financiar tudo', `${n} parcelas de ${r$(Math.round(parcela))}, sem entrada.`, n, parcela * n, r);
  }
  const entrada = r - financiavel;
  const mesesEntrada = Math.ceil(entrada / m);
  return estrategia(
    'Entrada + parcelas',
    `Guardar ${r$(m)} por mês durante ${mesesEntrada} meses para a entrada de ${r$(Math.round(entrada))}, depois ${n} parcelas de ${r$(m)}.`,
    mesesEntrada + n,
    entrada + m * n,
    r,
  );
}

function soParcelas({ restanteCentavos: r, mensalCentavos: m, jurosAnualBp }: Plano): Estrategia | null {
  const i = jurosMensal(jurosAnualBp);
  if (i === 0 || m <= r * i) return null; // parcela não cobre nem os juros
  const n = Math.ceil(-Math.log(1 - (r * i) / m) / Math.log(1 + i));
  const parcela = parcelaPara(r, i, n);
  return estrategia('Só parcelas, sem entrada', `${n} parcelas de ${r$(Math.round(parcela))}.`, n, parcela * n, r);
}

/** Caminhos para chegar na meta com o que cabe por mês. Vazio se não há o que calcular. */
export function montarEstrategias(plano: Plano): Estrategia[] {
  if (plano.restanteCentavos <= 0 || plano.mensalCentavos <= 0) return [];
  const opcoes = [guardarAVista(plano), entradaMaisParcelas(plano), soParcelas(plano)];
  return opcoes.filter((e): e is Estrategia => e !== null);
}
