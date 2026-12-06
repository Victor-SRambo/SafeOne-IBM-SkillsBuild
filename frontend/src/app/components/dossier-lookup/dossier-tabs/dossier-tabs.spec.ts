import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph';
import { DossierTabsComponent } from './dossier-tabs';

test('seleciona uma aba e informa o estado acessível', () => {
  TestBed.configureTestingModule({ imports: [DossierTabsComponent], providers: [provideZonelessChangeDetection()] });
  const fixture = TestBed.createComponent(DossierTabsComponent);
  fixture.detectChanges();
  const tab = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLButtonElement>)
    .find((button) => button.textContent?.trim() === 'Risco');
  assert.ok(tab);
  tab.click();
  fixture.detectChanges();
  assert.equal(TestBed.inject(ManageGraphService).inspectorTab(), 'risco');
  assert.equal(tab.getAttribute('aria-selected'), 'true');
  fixture.destroy();
  TestBed.resetTestingModule();
});
