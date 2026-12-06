import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GraphWorkspaceComponent } from './graph-workspace';
import { GraphViewComponent } from './graph-view/graph-view';
import { ManageGraphService } from '../../services/manage-graph/manage-graph';

test('controla o agrupamento de origens no grafo', () => {
  let grouped = false;
  const graph = {
    score: signal(90),
    account: signal('ACC-1'),
    grouped: signal(false),
    message: signal(''),
    setGroupOrigins(value: boolean) {
      grouped = value;
    },
  };
  const originalMount = GraphViewComponent.prototype.ngAfterViewInit;
  GraphViewComponent.prototype.ngAfterViewInit = () => {};
  try {
    TestBed.configureTestingModule({
      imports: [GraphWorkspaceComponent],
      providers: [provideZonelessChangeDetection(), { provide: ManageGraphService, useValue: graph }],
    });
    const fixture = TestBed.createComponent(GraphWorkspaceComponent);
    fixture.detectChanges();
    const checkbox = fixture.nativeElement.querySelector('#group-origins') as HTMLInputElement;
    checkbox.click();
    assert.equal(grouped, true);
    assert.match(fixture.nativeElement.textContent, /ACC-1/);
    fixture.destroy();
    TestBed.resetTestingModule();
  } finally {
    GraphViewComponent.prototype.ngAfterViewInit = originalMount;
  }
});
