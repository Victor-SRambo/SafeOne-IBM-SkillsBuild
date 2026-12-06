import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RiskTabComponent } from './risk-tab';
import { ManageConsoleStateService } from '../../../../../services/manage-console-state/manage-console-state';

test('seleciona o sinal de risco clicado', () => {
  TestBed.configureTestingModule({
    imports: [RiskTabComponent],
    providers: [provideZonelessChangeDetection(), ManageConsoleStateService],
  });
  const state = TestBed.inject(ManageConsoleStateService);
  let selected: unknown;
  state.onRiskAction((type, id) => {
    selected = [type, id];
  });
  state.risk.set({
    score: 80,
    signals: [
      {
        name: 's1',
        label: 'Repasse',
        evidence: 'Evidência',
        points_contribution: 20,
        max_points: 30,
      },
    ],
    alternatives: [],
    active: null,
    busy: false,
    hypothesis: '',
  });
  const fixture = TestBed.createComponent(RiskTabComponent);
  fixture.detectChanges();
  fixture.nativeElement.querySelector('.risk-view__signal-link').click();
  assert.deepEqual(selected, ['select', 's1']);
  fixture.destroy();
  TestBed.resetTestingModule();
});
