import { Component, inject } from '@angular/core';
import { ManageGraphService } from '../../services/manage-graph/manage-graph';
import { ManageConsoleStateService } from '../../services/manage-console-state/manage-console-state';
import { PriorityQueueComponent } from './priority-queue/priority-queue';
import { DefaultQueueComponent } from './default-queue/default-queue';

@Component({
  selector: 'aside[app-account-lookup]',
  standalone: true,
  imports: [PriorityQueueComponent, DefaultQueueComponent],
  templateUrl: './account-lookup.html',
  styleUrl: './account-lookup.scss',
  host: { class: 'zone__query', id: 'zone-query', 'aria-label': 'Zona de Triagem e Consulta', '[class.collapsed]': 'graph.isQueryCollapsed()' },
})
export class AccountLookupComponent {
  readonly graph = inject(ManageGraphService);
  readonly consoleView = inject(ManageConsoleStateService);
  private activeTab: 'queue' | 'search' = 'queue';

  setActiveTab(selectedTab: 'queue' | 'search'): void {
    this.activeTab = selectedTab;
  }

  getActiveTab(): 'queue' | 'search' {
    return this.activeTab;
  }
}
