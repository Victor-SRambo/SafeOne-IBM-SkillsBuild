import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ManageLedgerService } from '../../../../../services/manage-ledger/manage-ledger.ts';
interface LedgerRow {
  tx_id?: string;
  transaction_id?: string;
  at?: string;
  minutes_ago?: number;
  hop_level?: number;
  direction_label?: string;
  src_account_id: string;
  dst_account_id: string;
  src_holder?: string;
  src_institution: string;
  dst_institution?: string;
  src_age_days?: number;
  dst_age_days?: number;
  channel?: string;
  amount: number;
  disputed?: boolean;
  reason?: string;
  victim_reaction_minutes?: number | null;
  is_direct?: boolean;
}
export interface LedgerView {
  subtab: string;
  filter: string;
  activeFilter: string;
  filters: { key: string; label: string }[];
  records: LedgerRow[];
  selected: string | null;
  message: string;
  busy: boolean;
  status: string;
  hasWatsonFilter: boolean;
}
@Component({
  selector: 'app-ledger-tab',
  standalone: true,
  templateUrl: './ledger-tab.html',
  styleUrl: './ledger-tab.scss',
  encapsulation: ViewEncapsulation.None,
})
export class LedgerTabComponent {
  readonly ledger = inject(ManageLedgerService);
  readonly data = this.ledger.view;
  readonly money = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
  readonly number = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  });

  public action(type: string, value?: string): void {
    this.ledger.handleLedgerAction(type, value);
  }

  public time(value?: string): string {
    return value
      ? new Date(value).toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';
  }
}
