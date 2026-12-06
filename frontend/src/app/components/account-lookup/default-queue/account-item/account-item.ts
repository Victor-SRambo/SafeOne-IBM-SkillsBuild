import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { AccountSearchResult } from '../../models/account.model';

@Component({
  selector: 'button[app-account-item]',
  standalone: true,
  templateUrl: './account-item.html',
  styleUrl: './account-item.scss',
  host: { '[class.active]': 'active', '(click)': 'selected.emit()' },
})
export class AccountItemComponent {
  @Input({ required: true }) account!: AccountSearchResult;
  @Input() active = false;
  @Output() readonly selected = new EventEmitter<void>();
  readonly currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
}
