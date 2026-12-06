import type { AccountSearchResult, QueueCase } from './account.model';

export interface AccountSearchResponse {
  accounts: AccountSearchResult[];
  matched_count: number;
  current: string | null;
}

export interface QueueState {
  cases: QueueCase[];
  current: string | null;
  recent: { id: string; score?: number; holder: string }[];
}

