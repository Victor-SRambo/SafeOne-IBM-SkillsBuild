import { Component, DestroyRef, Input, inject, signal } from '@angular/core';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph';
import { ManageConsoleStateService } from '../../../services/manage-console-state/manage-console-state';
import { RequestConsoleApiService } from '../../../services/request-console-api/request-console-api';
import type { AccountSearchResponse } from '../models/queue-state.model';
import { AccountItemComponent } from './account-item/account-item';

@Component({
  selector: 'div[app-default-queue]',
  standalone: true,
  imports: [AccountItemComponent],
  templateUrl: './default-queue.html',
  styleUrl: './default-queue.scss',
  host: { '[hidden]': '!getActive()' },
})
export class DefaultQueueComponent {
  private isActive = false;
  
  @Input() set active(value: boolean) {
    if (value && !this.isActive) void this.searchAccounts();
    this.isActive = value;
  }

  readonly graph = inject(ManageGraphService);
  private readonly api = inject(RequestConsoleApiService);
  readonly queue = inject(ManageConsoleStateService).queue;

  readonly searchResults = signal<AccountSearchResponse | null>(null);
  readonly searchError = signal('');
  readonly selectedFilter = signal('all');

  private searchQuery = '';
  private searchDebounceTimer: ReturnType<typeof setTimeout> | undefined;
  private searchRequest: AbortController | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.searchDebounceTimer);
      this.searchRequest?.abort();
    });
  }

  public getActive(): boolean {
    return this.isActive;
  }

  updateSearchQuery(query: string): void {
    this.searchQuery = query;
    clearTimeout(this.searchDebounceTimer);
    this.searchDebounceTimer = setTimeout(() => void this.searchAccounts(), 180);
  }

  setSelectedFilter(filter: string): void {
    this.selectedFilter.set(filter);
    this.searchAccounts();
  }
  
  private async searchAccounts(): Promise<void> {
    this.searchRequest?.abort();
    const request = new AbortController();
    this.searchRequest = request;
    const params = new URLSearchParams({ q: this.searchQuery, filter_kind: this.selectedFilter(), limit: '70' });
    try {
      const data = await this.api.request<Omit<AccountSearchResponse, 'current'>>(`/api/accounts?${params}`, {
        signal: request.signal,
      });
      if (this.searchRequest === request) {
        this.searchResults.set({ ...data, current: this.queue().current });
        this.searchError.set('');
      }
    } catch (error) {
      if (!request.signal.aborted) this.searchError.set(error instanceof Error ? error.message : String(error));
    }
  }
}
