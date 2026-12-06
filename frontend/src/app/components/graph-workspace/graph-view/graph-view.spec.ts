import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ElementRef, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GraphViewComponent } from './graph-view';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph';

test('monta o grafo no elemento da visualização', () => {
  let canvas: HTMLElement | undefined;
  const graph = {
    message: signal(''),
    mountGraph(element: HTMLElement) {
      canvas = element;
    },
  };
  TestBed.configureTestingModule({
    imports: [GraphViewComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageGraphService, useValue: graph }],
  });
  const fixture = TestBed.createComponent(GraphViewComponent);
  (fixture.componentInstance as any).canvas = () =>
    new ElementRef(fixture.nativeElement.querySelector('#graph-canvas'));
  fixture.detectChanges();
  assert.equal(canvas?.id, 'graph-canvas');
  fixture.destroy();
  TestBed.resetTestingModule();
});
