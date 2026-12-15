import { formatCents, formatMonth, formatShortDate } from '@shared/lib/format';
import { type IMonthItem, type IPerson } from './people-api';

/**
 * A mensagem de cobrança de UM MÊS, pronta para colar no WhatsApp.
 *
 * Cobrar o saldo total de quem tem uma compra em 12× é pedir o que ainda não
 * venceu: a pessoa não reconhece o número e a conversa começa errada. O que
 * se cobra é o que vence no mês, item por item, para ela conferir, mais o que
 * ficou de antes. A primeira linha já traz o total com o atraso: quem lê só
 * ela não pode achar que deve menos.
 *
 * Função pura: crédito, quitado, mês sem nada e mês com atraso são frases
 * diferentes, e nenhuma depende de desenhar a tela.
 */
export function chargeMessage(person: IPerson): string {
  const { month } = person;
  const greeting = `Oi, ${person.name.split(' ')[0]}!`;
  const monthName = formatMonth(month.month).split(' ')[0];

  if (month.toChargeCents <= 0) {
    if (month.creditCents > 0) {
      return `${greeting} Está tudo certo entre a gente. Na verdade, você tem ${formatCents(month.creditCents)} de crédito comigo.`;
    }
    if (person.balance.outstandingCents > 0) {
      return `${greeting} Não tem nada a vencer em ${monthName}. O seu saldo comigo está em ${formatCents(person.balance.outstandingCents)}, que vence mais para frente.`;
    }
    return `${greeting} Está tudo quitado entre a gente. Obrigado!`;
  }

  const current = month.items.filter((item) => !item.overdue);
  const overdue = month.items.filter((item) => item.overdue);
  const purchases = current.filter((item) => item.kind !== 'LOAN');
  const loan = current.filter((item) => item.kind === 'LOAN');
  const due = dueClause(current);

  const headline =
    current.length === 0
      ? `${greeting} O valor em aberto comigo é ${formatCents(month.overdueCents)}, que já venceu.`
      : overdue.length === 0
        ? `${greeting} O total de ${monthName} é ${formatCents(month.toChargeCents)}${due}.`
        : `${greeting} O total de ${monthName} é ${formatCents(month.toChargeCents)} (${formatCents(month.dueCents)}${due} + ${formatCents(month.overdueCents)} que já venceu).`;

  return [
    headline,
    ...block(`Compras de ${monthName}:`, purchases, currentLine),
    ...block('Empréstimo:', loan, currentLine),
    ...block('Já venceu:', overdue, overdueLine),
    ...(month.creditCents > 0 && loan.length + overdue.length > 0
      ? ['', `Do que a gente dividiu, você tem ${formatCents(month.creditCents)} de crédito.`]
      : []),
  ].join('\n');
}

function block(
  title: string,
  items: readonly IMonthItem[],
  line: (item: IMonthItem) => string,
): string[] {
  return items.length === 0 ? [] : ['', title, ...items.map(line)];
}

/** "Mercado (parcela 2/10)" ou "parcela 3/10 do empréstimo". */
function describe(item: IMonthItem): string {
  const installment = item.installment
    ? `parcela ${item.installment.number}/${item.installment.total}`
    : null;
  if (item.kind === 'LOAN') return `${installment ?? 'parcela'} do empréstimo`;
  return installment && item.installment!.total > 1
    ? `${item.description} (${installment})`
    : item.description;
}

/** "R$ 40,00", ou "R$ 25,00 de R$ 40,00" quando parte já foi paga. */
function amount(item: IMonthItem): string {
  return item.amountCents < item.totalCents
    ? `${formatCents(item.amountCents)} de ${formatCents(item.totalCents)}`
    : formatCents(item.amountCents);
}

function currentLine(item: IMonthItem): string {
  return `- ${describe(item)} · ${amount(item)}`;
}

function overdueLine(item: IMonthItem): string {
  return `- ${formatShortDate(item.dueDate)} · ${describe(item)} · ${amount(item)}`;
}

/**
 * " vencendo em 10/12", só quando tudo do mês vence no mesmo dia. Citar uma
 * data só, com vencimentos diferentes, adiantaria a cobrança dos outros.
 */
function dueClause(items: readonly IMonthItem[]): string {
  const dates = new Set(items.map((item) => item.dueDate));
  return dates.size === 1 ? ` vencendo em ${formatShortDate([...dates][0]!)}` : '';
}
