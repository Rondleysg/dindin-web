import { formatCents, formatShortDate } from '@shared/lib/format';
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

/**
 * A mensagem de cobrança, pronta para colar no WhatsApp: o que já venceu,
 * item por item, o que já foi pago e quanto falta; depois, os próximos
 * vencimentos somados por data.
 */
export function chargeMessage(detail: IPersonDetail, today: string): string {
  const { person, schedule } = detail;
  const { balance } = person;
  const firstName = person.name.split(' ')[0];
  const due = schedule.filter((entry) => entry.dueDate <= today);
  const upcoming = new Map<string, number>();
  for (const entry of schedule.filter((e) => e.dueDate > today)) {
    upcoming.set(entry.dueDate, (upcoming.get(entry.dueDate) ?? 0) + entry.amountCents);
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
  return lines.join('\n');
}
