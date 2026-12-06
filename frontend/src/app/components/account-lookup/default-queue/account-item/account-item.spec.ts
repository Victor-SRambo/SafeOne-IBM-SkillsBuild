import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AccountItemComponent } from './account-item';

test('exibe a conta e avisa quando ela é selecionada', () => {
  TestBed.configureTestingModule({ imports: [AccountItemComponent], providers: [provideZonelessChangeDetection()] });
  const fixture = TestBed.createComponent(AccountItemComponent);
  fixture.componentRef.setInput('account', {
    account_id: 'ACC-123', holder: 'Maria', holder_type: 'PJ', institution_name: 'Banco',
    age_days: 12, is_suspicious_case: true, is_downstream_hop: false,
    disputes_received: 1, disputes_opened: 0, inbound_24h: 100,
  });
  fixture.componentRef.setInput('active', true);
  let selected = false;
  fixture.componentInstance.selected.subscribe(() => { selected = true; });
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /ACC-123 · Maria/);
  assert.match(fixture.nativeElement.textContent, /CASO/);
  assert.ok(fixture.nativeElement.classList.contains('active'));
  fixture.nativeElement.click();
  assert.equal(selected, true);
  fixture.destroy();
  TestBed.resetTestingModule();
});
