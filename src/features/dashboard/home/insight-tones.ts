import { AttentionIcon, TrendDownIcon, TrendUpIcon } from '@shared/ui/icons';
import { type Status } from '@shared/ui/status-tones';
import { type IInsightTone } from '../dashboard-api';

/** O tom vai em ícone e em palavra, além da cor do significado. */
export const TONES: Record<
  IInsightTone,
  { Mark: typeof TrendUpIcon; word: string; status: Status }
> = {
  POSITIVE: { Mark: TrendUpIcon, word: 'boa notícia', status: 'good' },
  ATTENTION: { Mark: AttentionIcon, word: 'atenção', status: 'attention' },
  NEGATIVE: { Mark: TrendDownIcon, word: 'cuidado', status: 'bad' },
};
