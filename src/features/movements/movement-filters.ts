import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { type IClassification } from '@features/classification/classification-api';
import { CLASSIFICATION_LABEL } from '@features/classification/classification-labels';
import { lastDayOf, toCivilDate } from '@shared/lib/format';
import { type IMovementFilters } from './movements-api';

/** O nome de cada filtro na URL. */
const PARAM: Record<keyof IMovementFilters, string> = {
  accountId: 'conta',
  from: 'de',
  to: 'ate',
  status: 'status',
  review: 'revisar',
  classification: 'classificacao',
  categoryId: 'categoria',
  q: 'busca',
};

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/**
 * O período do extrato. Abre no mês atual (sem nada na URL); `mes` escolhe
 * outro mês e `dia` estreita para um dia dele; `de`/`ate` é o período livre;
 * `tudo=1` é o histórico inteiro.
 */
export type IStatementPeriod =
  | { readonly kind: 'month'; readonly month: string; readonly day: string | null }
  | { readonly kind: 'range'; readonly from: string | null; readonly to: string | null }
  | { readonly kind: 'all' };

function isClassification(value: string | null): value is IClassification {
  return value !== null && value in CLASSIFICATION_LABEL;
}

export function periodOf(params: URLSearchParams, today: string = toCivilDate()): IStatementPeriod {
  if (params.get('tudo') === '1') return { kind: 'all' };
  const from = params.get(PARAM.from);
  const to = params.get(PARAM.to);
  if (from || to) return { kind: 'range', from: from || null, to: to || null };
  const requested = params.get('mes');
  const month = requested && MONTH.test(requested) ? requested : today.slice(0, 7);
  const day = params.get('dia');
  return { kind: 'month', month, day: day && DAY.test(day) && day.startsWith(month) ? day : null };
}

/** As datas que o período manda para a API. */
export function datesOf(period: IStatementPeriod): Pick<IMovementFilters, 'from' | 'to'> {
  if (period.kind === 'all') return {};
  if (period.kind === 'range') {
    return {
      ...(period.from ? { from: period.from } : {}),
      ...(period.to ? { to: period.to } : {}),
    };
  }
  if (period.day) return { from: period.day, to: period.day };
  return { from: `${period.month}-01`, to: lastDayOf(period.month) };
}

export type ISetFilter = (key: keyof IMovementFilters, value: string) => void;

export interface IPeriodControls {
  readonly period: IStatementPeriod;
  /** Troca o mês (e esquece o dia, o período livre e o "tudo"). */
  readonly setMonth: (month: string) => void;
  /** Escolhe um dia do mês, ou volta ao mês inteiro com `null`. */
  readonly setDay: (day: string | null) => void;
  /** Liga o histórico inteiro, ou volta ao mês atual. */
  readonly setAll: (all: boolean) => void;
  /** Desliga conta, situação, classificação, categoria, período livre e dia; a busca e a fila ficam. */
  readonly clearFilters: () => void;
}

/** Os filtros vivem na URL: dá para voltar, recarregar e compartilhar o recorte. */
export function useMovementFilters(): [IMovementFilters, ISetFilter, IPeriodControls] {
  const [params, setParams] = useSearchParams();
  const period = useMemo(() => periodOf(params), [params]);
  const filters = useMemo<IMovementFilters>(() => {
    const read = (key: keyof IMovementFilters) => params.get(PARAM[key]) || undefined;
    const status = read('status');
    const classification = params.get(PARAM.classification);
    return {
      ...(read('accountId') ? { accountId: read('accountId') } : {}),
      ...datesOf(period),
      ...(status === 'PENDING' || status === 'POSTED' ? { status } : {}),
      ...(read('review') === '1' ? { review: true } : {}),
      ...(isClassification(classification) ? { classification } : {}),
      ...(read('categoryId') ? { categoryId: read('categoryId') } : {}),
      ...(read('q') ? { q: read('q') } : {}),
    };
  }, [params, period]);

  const update = (change: (next: URLSearchParams) => void): void => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        change(next);
        return next;
      },
      { replace: true },
    );
  };

  const setFilter: ISetFilter = (key, value) => {
    update((next) => {
      if (value) next.set(PARAM[key], value);
      else next.delete(PARAM[key]);
      // O período livre tira o mês, o dia e o "tudo".
      if (key === 'from' || key === 'to')
        ['mes', 'dia', 'tudo'].forEach((name) => next.delete(name));
    });
  };

  const controls: IPeriodControls = {
    period,
    setMonth: (month) =>
      update((next) => {
        [PARAM.from, PARAM.to, 'dia', 'tudo'].forEach((name) => next.delete(name));
        if (month === toCivilDate().slice(0, 7)) next.delete('mes');
        else next.set('mes', month);
      }),
    setDay: (day) =>
      update((next) => {
        if (day) next.set('dia', day);
        else next.delete('dia');
      }),
    setAll: (all) =>
      update((next) => {
        [PARAM.from, PARAM.to, 'mes', 'dia'].forEach((name) => next.delete(name));
        if (all) next.set('tudo', '1');
        else next.delete('tudo');
      }),
    clearFilters: () =>
      update((next) => {
        [PARAM.accountId, PARAM.status, PARAM.classification, PARAM.categoryId]
          .concat([PARAM.from, PARAM.to, 'dia'])
          .forEach((name) => next.delete(name));
      }),
  };
  return [filters, setFilter, controls];
}
