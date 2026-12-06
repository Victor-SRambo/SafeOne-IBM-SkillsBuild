import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LedgerTabComponent } from './ledger-tab';
import { ManageLedgerService } from '../../../../../services/manage-ledger/manage-ledger';

test('seleciona o filtro de transações no livro-razão', () => {
  let action: string | undefined;
  const ledger = {
    view: signal({
      subtab: 'transactions',
      filters: [{ key: 'all', label: 'Todas' }],
      filter: 'all',
      records: [],
      activeFilter: 'all',
      hasWatsonFilter: false,
    }),
    handleLedgerAction(type: string) {
      action = type;
    },
  };
  TestBed.configureTestingModule({
    imports: [LedgerTabComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageLedgerService, useValue: ledger }],
  });
  const fixture = TestBed.createComponent(LedgerTabComponent);
  fixture.detectChanges();
  fixture.nativeElement.querySelector('.fpill').click();
  assert.equal(action, 'filter');
  fixture.destroy();
  TestBed.resetTestingModule();
});
