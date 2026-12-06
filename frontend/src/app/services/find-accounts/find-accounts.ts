import { Injectable, inject } from '@angular/core';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';
import { ManageConsoleStateService } from '../manage-console-state/manage-console-state';
import type { QueueCase } from '../../components/account-lookup/models/account.model';
import type { QueueState } from '../../components/account-lookup/models/queue-state.model';

interface AccountOverview {
  kpis: { suspicious_cases_count: number; total_accounts_network: number };
  cases: QueueCase[];
}

interface PriorityQueueSource {
  overview: Pick<AccountOverview, 'cases'> | null;
  current: string | null;
  recentVisited: string[];
  workspaces: Record<string, {
    calculated_metrics: { score: number };
    concrete_facts: { account: { holder: string } };
  } | undefined>;
}

@Injectable({ providedIn: 'root' })
export class FindAccountsService {
  private readonly api = inject(RequestConsoleApiService);
  private readonly view = inject(ManageConsoleStateService);

  async loadOverview(): Promise<AccountOverview> {
    try {
      const overview = await this.api.request<AccountOverview>('/api/overview');
      this.view.queueCount.set(overview.kpis.suspicious_cases_count);
      this.view.directoryCount.set(overview.kpis.total_accounts_network);
      return overview;
    } catch (error) {
      this.view.queueError.set(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  buildPriorityQueue(state: PriorityQueueSource): QueueState {
    const cases = state.overview?.cases ?? [];
    const caseAccountIds = new Set(cases.map((item) => item.account_id));
    const recent = state.recentVisited
      .filter((accountId) => !caseAccountIds.has(accountId))
      .slice(0, 6)
      .map((accountId) => {
        const workspace = state.workspaces[accountId];
        return {
          id: accountId,
          score: workspace?.calculated_metrics.score,
          holder: workspace?.concrete_facts.account.holder || '',
        };
      });

    return {
      cases,
      current: state.current,
      recent,
    };
  }
}
