import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FinancialTabComponent } from './financial-tab';
import { ManageConsoleStateService } from '../../../../../services/manage-console-state/manage-console-state';

test('exibe os dados financeiros fornecidos ao componente', () => {
  TestBed.configureTestingModule({
    imports: [FinancialTabComponent],
    providers: [provideZonelessChangeDetection(), ManageConsoleStateService],
  });
  const state = TestBed.inject(ManageConsoleStateService);
  state.financial.set({
    concrete: [{ label: 'Créditos', value: 'R$ 100' }],
    calculated: [],
  });
  const fixture = TestBed.createComponent(FinancialTabComponent);
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Créditos/);
  assert.match(fixture.nativeElement.textContent, /R\$ 100/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
