import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ManageConsoleStateService } from '../../../services/manage-console-state/manage-console-state';
import { DossierHeaderComponent } from './dossier-header';

test('exibe a identidade e o score da conta selecionada', () => {
  TestBed.configureTestingModule({ imports: [DossierHeaderComponent], providers: [provideZonelessChangeDetection()] });
  const view = TestBed.inject(ManageConsoleStateService);
  view.identity.set({
    account: { account_id: 'ACC-123', holder: 'Maria', holder_type: 'PF', institution_name: 'Banco', age_days: 10 },
    score: 75,
  });
  const fixture = TestBed.createComponent(DossierHeaderComponent);
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Maria/);
  assert.match(fixture.nativeElement.textContent, /ACC-123/);
  assert.match(fixture.nativeElement.textContent, /Score 75\/100/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
