import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DossierLookupComponent } from './dossier-lookup';
import { ManageGraphService } from '../../services/manage-graph/manage-graph';

test('abre o inspetor e permite selecionar uma aba e recolher o painel', () => {
  TestBed.configureTestingModule({
    imports: [DossierLookupComponent],
    providers: [provideZonelessChangeDetection()],
  });
  const graph = TestBed.inject(ManageGraphService);
  const fixture = TestBed.createComponent(DossierLookupComponent);
  fixture.detectChanges();
  assert.equal(fixture.nativeElement.hidden, true);
  graph.showInspector();
  fixture.detectChanges();
  assert.equal(fixture.nativeElement.hidden, false);
  const riskTab = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]')).find(
    (element: any) => element.textContent.trim() === 'Risco',
  ) as HTMLButtonElement;
  riskTab.click();
  fixture.detectChanges();
  assert.equal(graph.inspectorTab(), 'risco');
  assert.equal(riskTab.getAttribute('aria-selected'), 'true');
  fixture.nativeElement.querySelector('.dossier-lookup__toggle').click();
  assert.equal(graph.inspectorClosed(), true);
  fixture.detectChanges();
  assert.ok(fixture.nativeElement.classList.contains('collapsed'));
  fixture.destroy();
  TestBed.resetTestingModule();
});
