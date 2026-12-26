import { formatarCentavos as r$ } from '../../lib/dinheiro';

export interface Estrategia {
  titulo: string;
  descricao: string;
  meses: number;
  totalCentavos: number;
  jurosCentavos: number;
}

export interface Plano {
  valorCentavos: number;
  guardadoCentavos: number;
  mensalCentavos: number;
  jurosAnualBp: number;
  prazoMeses: number;
  rendimentoAnualBp: number;
}

function jurosMensal(jurosAnualBp: number): number {
  return (1 + jurosAnualBp / 10_000) ** (1 / 12) - 1;
}

/** Meses de aporte do mês atual até o mês alvo (`YYYY-MM`); dezembro até maio = 5. */
export function mesesAte(dataAlvo: string, hoje: Date): number {
  const alvo = mesAlvo(dataAlvo);
  return (alvo.getFullYear() - hoje.getFullYear()) * 12 + alvo.getMonth() - hoje.getMonth();
}

/** Primeiro dia do mês `YYYY-MM`. */
export function mesAlvo(dataAlvo: string): Date {
  const [ano = 0, mes = 1] = dataAlvo.split('-').map(Number);
  return new Date(ano, mes - 1, 1);
}

/** Saldo mês a mês (índice 0 = hoje), aportando no fim de cada mês com o rendimento composto. */
export function projetarSaldo(guardado: number, aporte: number, rendimentoAnualBp: number, meses: number): number[] {
  const i = jurosMensal(rendimentoAnualBp);
  const saldos = [guardado];
  let saldo = guardado;
  for (let k = 1; k <= meses; k++) {
    saldo = saldo * (1 + i) + aporte;
    saldos.push(saldo);
  }
  return saldos;
}

/** Aporte mensal para o guardado + rendimento chegar no valor em `meses`. */
export function aporteNecessario(valor: number, guardado: number, rendimentoAnualBp: number, meses: number): number {
  const i = jurosMensal(rendimentoAnualBp);
  const crescimento = (1 + i) ** meses;
  const falta = valor - guardado * crescimento;
  if (falta <= 0) return 0;
  return Math.ceil(falta / (i === 0 ? meses : (crescimento - 1) / i));
}

const LIMITE_MESES = 600;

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

function guardarAVista({ valorCentavos: v, guardadoCentavos: g, mensalCentavos: m, rendimentoAnualBp }: Plano): Estrategia {
  const i = jurosMensal(rendimentoAnualBp);
  let saldo = g;
  let meses = 0;
  while (saldo < v && meses < LIMITE_MESES) {
    saldo = saldo * (1 + i) + m;
    meses++;
  }
  const rendimento = Math.round(saldo - g - m * meses);
  const extra = rendimento > 0 ? ` O rendimento soma ${r$(rendimento)}.` : '';
  return estrategia('Guardar e comprar à vista', `Guardar ${r$(m)} por mês durante ${meses} meses.${extra}`, meses, m * meses, m * meses);
}

function entradaMaisParcelas({ valorCentavos, guardadoCentavos, mensalCentavos: m, jurosAnualBp, prazoMeses: n }: Plano): Estrategia {
  const r = valorCentavos - guardadoCentavos;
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

function soParcelas({ valorCentavos, guardadoCentavos, mensalCentavos: m, jurosAnualBp }: Plano): Estrategia | null {
  const r = valorCentavos - guardadoCentavos;
  const i = jurosMensal(jurosAnualBp);
  if (i === 0 || m <= r * i) return null; // parcela não cobre nem os juros
  const n = Math.ceil(-Math.log(1 - (r * i) / m) / Math.log(1 + i));
  const parcela = parcelaPara(r, i, n);
  return estrategia('Só parcelas, sem entrada', `${n} parcelas de ${r$(Math.round(parcela))}.`, n, parcela * n, r);
}

/** Caminhos para chegar na meta com o que cabe por mês. Vazio se não há o que calcular. */
export function montarEstrategias(plano: Plano): Estrategia[] {
  if (plano.valorCentavos <= plano.guardadoCentavos || plano.mensalCentavos <= 0) return [];
  const opcoes = [guardarAVista(plano), entradaMaisParcelas(plano), soParcelas(plano)];
  return opcoes.filter((e): e is Estrategia => e !== null);
}
