import { normalizeSearch, approximateName } from './ledger-search.ts';

export interface LedgerTransaction {
  [key: string]: unknown;
  tx_id: string;
  src_account_id: string;
  dst_account_id: string;
  src_institution: string;
  dst_institution: string;
  at: string;
  hop_level: number;
  amount: number;
  disputed?: boolean;
  channel?: string;
  src_age_days?: number;
  dst_age_days?: number;
}
export interface LedgerDispute {
  transaction_id: string;
  src_account_id: string;
  dst_account_id: string;
  src_institution: string;
  amount: number;
}
export interface LedgerWorkspace {
  concrete_facts: {
    account: {
      account_id: string;
      holder_type: string;
      institution_name: string;
      age_days: number;
    };
    ledger_summary_24h: { direct_disputes_count: number };
    transactions: LedgerTransaction[];
    disputes: LedgerDispute[];
  };
  topology?: { nodes: { account_id: string; holder_type?: string }[] };
  calculated_metrics: {
    pass_through: { percent: number };
    dwell_time: { min_lag_minutes: number | null };
  };
}
interface FilterCondition {
  field: string;
  operator: string;
  value: string | number | boolean;
}
export interface WatsonFilter {
  local_time_from?: string | null;
  local_time_to?: string | null;
  account_age_under_days?: number | null;
  account_age_side?: string;
  conditions?: FilterCondition[];
  any_conditions?: FilterCondition[];
  same_institution?: boolean | null;
  direction?: string;
  min_amount?: number | null;
  max_amount?: number | null;
  above_amount?: number | null;
  below_amount?: number | null;
  disputed?: boolean | null;
  account?: string;
  channel?: string;
  hop?: string;
  sort_by?: string;
  sort_order?: string;
  limit?: number;
}
export interface LedgerState {
  filter: string;
  subtab: string;
  watsonFilter: WatsonFilter | null;
  selected: string | null;
  message: string;
  busy: boolean;
  status: string;
}

export function buildLedgerView(ws: LedgerWorkspace, state: LedgerState) {
  const facts = ws.concrete_facts;
  const allTxs = facts.transactions,
    disputes = facts.disputes;
  const nodesByAccount = new Map((ws.topology?.nodes || []).map((node) => [node.account_id, node]));
  const focusFields: Record<string, unknown> = {
    focus_account_id: facts.account.account_id,
    focus_holder_type: facts.account.holder_type,
    focus_institution: facts.account.institution_name,
    focus_age_days: facts.account.age_days,
    focus_med_count: facts.ledger_summary_24h.direct_disputes_count,
    focus_pass_through_percent: ws.calculated_metrics.pass_through.percent,
    focus_dwell_minutes: ws.calculated_metrics.dwell_time.min_lag_minutes,
  };

  const matchesWatson = (tx: LedgerTransaction): boolean => {
    if (!state.watsonFilter) return false;
    const f = state.watsonFilter,
      accountId = facts.account.account_id;
    const time = new Date(tx.at);
    const timeMinutes = time.getHours() * 60 + time.getMinutes();

    const clockMinutes = (value: string): number => {
      const [hours, minutes] = value.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const start = f.local_time_from == null ? null : clockMinutes(f.local_time_from);
    const end = f.local_time_to == null ? null : clockMinutes(f.local_time_to);
    const matchesTime =
      (start == null && end == null) ||
      (Number.isFinite(timeMinutes) &&
        (start != null && end != null && start > end
          ? timeMinutes >= start || timeMinutes <= end
          : (start == null || timeMinutes >= start) && (end == null || timeMinutes <= end)));

    const young = (age: number | undefined): boolean =>
      typeof age === 'number' && f.account_age_under_days != null && age < f.account_age_under_days;

    const matchesAge =
      f.account_age_under_days == null ||
      (f.account_age_side === 'source'
        ? young(tx.src_age_days)
        : f.account_age_side === 'destination'
          ? young(tx.dst_age_days)
          : young(tx.src_age_days) || young(tx.dst_age_days));

    const matchesCondition = ({ field, operator, value }: FilterCondition): boolean => {
      let actual: unknown =
        field === 'src_holder_type'
          ? nodesByAccount.get(tx.src_account_id)?.holder_type
          : field === 'dst_holder_type'
            ? nodesByAccount.get(tx.dst_account_id)?.holder_type
            : field.startsWith('focus_')
              ? focusFields[field]
              : tx[field];
      if (actual == null) return false;
      if (field === 'at') {
        if (typeof actual !== 'string' || typeof value !== 'string') return false;
        actual = Date.parse(actual);
        value = Date.parse(value);
        if (!Number.isFinite(actual) || !Number.isFinite(value)) return false;
      }
      if (operator === 'eq')
        return typeof actual === 'string' && typeof value === 'string'
          ? normalizeSearch(actual) === normalizeSearch(value)
          : actual === value;
      if (operator === 'contains')
        return (
          typeof actual === 'string' &&
          (['src_institution', 'dst_institution', 'src_holder', 'dst_holder', 'focus_institution'].includes(field)
            ? typeof value === 'string' && approximateName(actual, value)
            : normalizeSearch(actual).includes(normalizeSearch(value)))
        );
      if (typeof actual !== 'number' || typeof value !== 'number') return false;
      return operator === 'gt'
        ? actual > value
        : operator === 'gte'
          ? actual >= value
          : operator === 'lt'
            ? actual < value
            : operator === 'lte'
              ? actual <= value
              : false;
    };

    const matchesConditions =
      (f.conditions || []).every(matchesCondition) && (!f.any_conditions || f.any_conditions.some(matchesCondition));
    const matchesInstitution =
      f.same_institution == null ||
      (!!tx.src_institution &&
        !!tx.dst_institution &&
        (tx.src_institution.toLocaleLowerCase('pt-BR') === tx.dst_institution.toLocaleLowerCase('pt-BR')) ===
          f.same_institution);
    return (
      (!f.direction || (f.direction === 'in' ? tx.dst_account_id === accountId : tx.src_account_id === accountId)) &&
      matchesAge &&
      matchesConditions &&
      matchesTime &&
      matchesInstitution &&
      (f.min_amount == null || tx.amount >= f.min_amount) &&
      (f.max_amount == null || tx.amount <= f.max_amount) &&
      (f.above_amount == null || tx.amount > f.above_amount) &&
      (f.below_amount == null || tx.amount < f.below_amount) &&
      (f.disputed == null || !!tx.disputed === f.disputed) &&
      (!f.account || tx.src_account_id === f.account || tx.dst_account_id === f.account) &&
      (!f.channel || String(tx.channel || '').toLocaleLowerCase('pt-BR') === f.channel.toLocaleLowerCase('pt-BR')) &&
      (!f.hop || (f.hop === 'in' ? tx.hop_level < 0 : f.hop === 'hop1' ? tx.hop_level === 1 : tx.hop_level >= 2))
    );
  };

  let watsonRecords = allTxs.filter(matchesWatson);
  if (state.watsonFilter?.sort_by) {
    const field = state.watsonFilter.sort_by;
    const sign = state.watsonFilter.sort_order === 'asc' ? 1 : -1;
    watsonRecords.sort((a, b) => sign * (field === 'at' ? Date.parse(a.at) - Date.parse(b.at) : a.amount - b.amount));
  }
  if (state.watsonFilter?.limit) watsonRecords = watsonRecords.slice(0, state.watsonFilter.limit);
  const filters = [
    ['all', `Todas (${allTxs.length})`],
    ['in', `Entradas (${allTxs.filter((t) => t.hop_level < 0).length})`],
    ['hop1', `1º Salto (${allTxs.filter((t) => t.hop_level === 1).length})`],
    ['hop2', `Cascata 2º+ Salto (${allTxs.filter((t) => t.hop_level >= 2).length})`],
    ['disputes', `⚑ Relatos MED (${disputes.length})`],
  ];
  const activeFilter = state.subtab === 'watson' ? 'watson' : state.filter;
  const records =
    activeFilter === 'disputes'
      ? disputes
      : activeFilter === 'watson'
        ? watsonRecords
        : allTxs.filter(
            (t) =>
              activeFilter === 'all' ||
              (activeFilter === 'in' && t.hop_level < 0) ||
              (activeFilter === 'hop1' && t.hop_level === 1) ||
              (activeFilter === 'hop2' && t.hop_level >= 2),
          );
  return {
    subtab: state.subtab,
    filter: state.filter,
    activeFilter,
    filters: filters.map(([key, label]) => ({ key, label })),
    records,
    selected: state.selected,
    message: state.message,
    busy: state.busy,
    status: `${state.status}${state.watsonFilter ? ` · ${watsonRecords.length} resultado(s)` : ''}`,
    hasWatsonFilter: !!state.watsonFilter,
  };
}
