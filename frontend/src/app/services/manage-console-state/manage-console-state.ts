import { Injectable, signal } from '@angular/core';
import type { QueueState } from '../../components/account-lookup/models/queue-state.model';

export interface InspectorIdentity {
  loading?: string;
  account?: {
    holder: string;
    account_id: string;
    holder_type: string;
    institution_name: string;
    age_days: number;
  };
  score?: number;
  directDisputes?: number;
  passThrough?: number;
  dwell?: number | null;
  typology?: string;
}
export interface FinancialData {
  concrete: { label: string; value: string }[];
  calculated: { label: string; value: string }[];
}
export interface MedView {
  hasLayers: boolean;
  segments: { width: number; color: string; label: string }[];
  retained: { label: string; value: string }[];
  rows: { label: string; value: string }[];
}
export interface RiskSignal {
  name: string;
  label: string;
  evidence: string;
  points_contribution: number;
  max_points: number;
}
export interface RiskView {
  score: number;
  signals: RiskSignal[];
  alternatives: string[];
  active: string | null;
  busy: boolean;
  hypothesis: string;
}

@Injectable({ providedIn: 'root' })
export class ManageConsoleStateService {
  readonly queue = signal<QueueState>({ cases: [], current: null, recent: [] });
  readonly queueError = signal('');
  readonly queueCount = signal(0);
  readonly directoryCount = signal(0);
  readonly contextMessage = signal('Clique em um nó para ver os dados da conta.');
  readonly contextVisible = signal(true);
  readonly ledgerExpanded = signal(false);
  readonly identity = signal<InspectorIdentity | null>(null);
  readonly financial = signal<FinancialData | null>(null);
  readonly risk = signal<RiskView | null>(null);
  readonly med = signal<MedView | null>(null);
  private riskHandler: ((type: string, id?: string) => void) | null = null;
  private themeHandler: (() => void) | null = null;

  setQueue(value: QueueState): void {
    this.queue.set(value);
    this.queueError.set('');
  }

  clearInspector(): void {
    this.financial.set(null);
    this.risk.set(null);
    this.med.set(null);
  }

  onRiskAction(handler: (type: string, id?: string) => void): void {
    this.riskHandler = handler;
  }

  dispatchRiskAction(type: string, id?: string): void {
    this.riskHandler?.(type, id);
  }

  onThemeChange(handler: () => void): void {
    this.themeHandler = handler;
  }

  notifyThemeChanged(): void {
    this.themeHandler?.();
  }

  disconnectConsoleView(): void {
    this.riskHandler = null;
    this.themeHandler = null;
    this.identity.set(null);
    this.clearInspector();
  }
}
