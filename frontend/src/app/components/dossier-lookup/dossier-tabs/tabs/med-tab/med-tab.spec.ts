import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MedTabComponent } from './med-tab';
import { ManageConsoleStateService } from '../../../../../services/manage-console-state/manage-console-state';

test('mostra os dados MED e a estimativa de retenção', () => {
  TestBed.configureTestingModule({
    imports: [MedTabComponent],
    providers: [provideZonelessChangeDetection(), ManageConsoleStateService],
  });
  TestBed.inject(ManageConsoleStateService).med.set({
    hasLayers: true,
    segments: [],
    retained: [{ label: 'Rede', value: 'R$ 20' }],
    rows: [{ label: 'Contestações', value: '2' }],
  });
  const fixture = TestBed.createComponent(MedTabComponent);
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Rede/);
  assert.match(fixture.nativeElement.textContent, /Contestações/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
