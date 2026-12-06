import { Component, inject } from '@angular/core';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph';

@Component({
  selector: 'nav[app-dossier-tabs]',
  standalone: true,
  templateUrl: './dossier-tabs.html',
  styleUrl: './dossier-tabs.scss',
})
export class DossierTabsComponent {
  readonly graph = inject(ManageGraphService);
}
