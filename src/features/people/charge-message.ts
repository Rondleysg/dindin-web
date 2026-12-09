import { formatCents, formatShortDate, plural } from '@shared/lib/format';
import { type ILoan } from '@features/loans/loans-api';
import { type IPersonDetail, type IScheduleEntry } from './people-api';

function entryLine(entry: IScheduleEntry): string {
  const installment = entry.installment
    ? ` (parcela ${entry.installment.number}/${entry.installment.total})`
    : '';
  const amount =
    entry.amountCents < 0
      ? `− ${formatCents(-entry.amountCents)} (estorno)`
      : formatCents(entry.amountCents);
  return `- ${formatShortDate(entry.dueDate)} · ${entry.description}${installment} · ${amount}`;
}

/** As parcelas atrasadas de cada empréstimo, uma linha por empréstimo. */
function loanLines(loans: readonly ILoan[]): string[] {
  const late = loans.filter((loan) => loan.status === 'ACTIVE' && loan.progress.overdueCents > 0);
  if (late.length === 0) return [];
  return [
    '',
    'Do empréstimo:',
    ...late.map(
      (loan) =>
        `- ${formatCents(loan.principalCents)} em ${loan.installmentsCount}× de ${formatCents(
          loan.installmentCents,
        )} · ${plural(
          loan.progress.overdueInstallmentsCount,
          'parcela atrasada',
          'parcelas atrasadas',
        )} · falta ${formatCents(loan.progress.overdueCents)}`,
    ),
  ];
}

/**
 * A mensagem de cobrança, pronta para colar no WhatsApp: o que já venceu,
 * item por item, o que já foi pago e quanto falta; depois, os próximos
 * vencimentos somados por data. As parcelas atrasadas de empréstimo vêm à
 * parte: o saldo do rateio e o do empréstimo nunca se misturam.
 */
export function chargeMessage(
  detail: IPersonDetail,
  today: string,
  loans: readonly ILoan[] = [],
): string {
  const { person, schedule } = detail;
  const { balance } = person;
  const firstName = person.name.split(' ')[0];
  const lateLoans = loanLines(loans);
  const due = schedule.filter((entry) => entry.dueDate <= today);
  const upcoming = new Map<string, number>();
  for (const entry of schedule.filter((e) => e.dueDate > today)) {
    upcoming.set(entry.dueDate, (upcoming.get(entry.dueDate) ?? 0) + entry.amountCents);
  }

  if (balance.outstandingCents <= 0 && lateLoans.length > 0) {
    // O crédito do rateio não abate o empréstimo: os dois saldos ficam separados.
    const credit =
      balance.outstandingCents < 0
        ? [
            '',
            `Do que a gente dividiu, você me pagou ${formatCents(-balance.outstandingCents)} a mais.`,
          ]
        : [];
    return [`Oi, ${firstName}! Segue o que está em aberto.`, ...lateLoans, ...credit].join('\n');
  }
  if (balance.outstandingCents <= 0) {
    return balance.outstandingCents === 0
      ? `Oi, ${firstName}! Está tudo certo entre a gente: nada em aberto.`
      : `Oi, ${firstName}! Você me pagou ${formatCents(-balance.outstandingCents)} a mais: fica de crédito para a próxima.`;
  }

  const lines = [`Oi, ${firstName}! Segue o resumo do que a gente dividiu.`];
  if (balance.dueCents !== 0) {
    lines.push('', `Já venceu: ${formatCents(balance.dueCents)}`);
    if (balance.openingCents !== 0) {
      lines.push(`- saldo anterior · ${formatCents(balance.openingCents)}`);
    }
    lines.push(...due.map(entryLine));
    if (balance.paidCents !== 0) {
      lines.push(
        `Você já me mandou ${formatCents(balance.paidCents)}, então ${
          balance.overdueCents > 0
            ? `falta ${formatCents(balance.overdueCents)} do que venceu.`
            : 'o que venceu está pago.'
        }`,
      );
    }
  }
  if (upcoming.size > 0) {
    lines.push('', 'Próximos vencimentos:');
    for (const [date, cents] of upcoming) {
      lines.push(`- ${formatShortDate(date)} · ${formatCents(cents)}`);
    }
  }
  lines.push('', `No total, falta ${formatCents(balance.outstandingCents)}.`);
  lines.push(...lateLoans);
  return lines.join('\n');
}
