import { Injectable, inject, signal } from '@angular/core';
import { RequestConsoleApiService } from '../request-console-api/request-console-api.ts';
import { buildLedgerView } from '../../components/dossier-lookup/dossier-tabs/tabs/ledger-tab/ledger-model';
import type {
  LedgerWorkspace,
  LedgerState,
  WatsonFilter,
} from '../../components/dossier-lookup/dossier-tabs/tabs/ledger-tab/ledger-model';
import type { LedgerView } from '../../components/dossier-lookup/dossier-tabs/tabs/ledger-tab/ledger-tab.ts';

interface LedgerContext {
  ws: LedgerWorkspace;
  selected: string | null;
}
interface WatsonFilterResponse {
  explanation: string;
  criteria?: WatsonFilter | null;
}

@Injectable({ providedIn: 'root' })
export class ManageLedgerService {
  private readonly api = inject(RequestConsoleApiService);
  private context: LedgerContext | null = null;
  private currentAccountId: string | null = null;
  private requestGeneration = 0;
  private graphAction: ((type: string, value?: string) => void) | null = null;
  private state: LedgerState = {
    filter: 'all',
    subtab: 'transactions',
    watsonFilter: null,
    message: '',
    busy: false,
    status: '',
    selected: null,
  };
  readonly view = signal<LedgerView | null>(null);
  connectGraph(handler: (type: string, value?: string) => void): void {
    this.graphAction = handler;
  }

  disconnectGraph(): void {
    this.graphAction = null;
  }

  showLedger(context: LedgerContext): void {
    this.setContext(context);
  }

  hideLedger(): void {
    this.context = null;
    this.view.set(null);
  }

  private setContext(context: LedgerContext): void {
    const accountId = context.ws.concrete_facts.account.account_id;
    if (accountId !== this.currentAccountId) {
      this.requestGeneration++;
      this.currentAccountId = accountId;
      this.state.watsonFilter = null;
      this.state.message = '';
      this.state.status = '';
      this.state.busy = false;
      if (this.state.filter === 'watson') this.state.filter = 'all';
    }
    this.context = context;
    this.state.selected = context.selected;
    this.refreshLedgerView();
  }

  private refreshLedgerView(): void {
    if (this.context) this.view.set(buildLedgerView(this.context.ws, this.state) as LedgerView);
  }

  handleLedgerAction(type: string, value?: string): void {
    switch (type) {
      case 'input':
        this.state.message = value || '';
        break;
      case 'search':
        void this.searchLedger(value || '');
        break;
      case 'subtab':
        this.state.subtab = value || 'transactions';
        this.refreshLedgerView();
        break;
      case 'filter':
        this.state.filter = value || 'all';
        this.refreshLedgerView();
        break;
      default:
        this.graphAction?.(type, value);
    }
  }

  private async searchLedger(text: string): Promise<void> {
    const message = text.trim();
    const accountId = this.currentAccountId;
    if (!message || !accountId || this.state.busy) return;
    const requestGeneration = ++this.requestGeneration;
    this.state.message = message;
    this.state.watsonFilter = null;
    this.state.busy = true;
    this.state.status = 'SafeOne AI está interpretando o pedido…';
    this.refreshLedgerView();
    try {
      const data = await this.api.post<WatsonFilterResponse>('/api/watson/ledger-filter', {
        message,
        account_id: accountId,
      });
      if (requestGeneration !== this.requestGeneration) return;
      this.state.status = data.explanation;
      this.state.watsonFilter = data.criteria || null;
    } catch (error) {
      if (requestGeneration !== this.requestGeneration) return;
      this.state.status = error instanceof Error ? error.message : String(error);
    } finally {
      if (requestGeneration === this.requestGeneration) {
        this.state.busy = false;
        this.refreshLedgerView();
      }
    }
  }
}
