export interface Account {
  account_id: string;
  holder: string;
  holder_type: string;
  institution_name: string;
  age_days: number;
}

export interface AccountSearchResult extends Account {
  is_suspicious_case: boolean;
  is_downstream_hop: boolean;
  disputes_received: number;
  disputes_opened: number;
  inbound_24h: number;
}

export interface QueueCase extends Account {
  case_id: string;
  score: number;
  pass_through_pct: number;
  min_lag_minutes: number | null;
  disputes_count: number;
  typology: { label: string };
  decision_status: string;
  decided_by: string;
}
