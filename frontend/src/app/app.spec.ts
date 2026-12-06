import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app';
import { GraphViewComponent } from './components/graph-workspace/graph-view/graph-view';
import { CoordinateInvestigationService } from './services/coordinate-investigation/coordinate-investigation';
import { RequestConsoleApiService } from './services/request-console-api/request-console-api';

test('inicializa a investigação e alterna o tema pelo botão', () => {
  let starts = 0;
  const originalMount = GraphViewComponent.prototype.ngAfterViewInit;
  // O executor JIT não transforma viewChild; a montagem é coberta pelo teste do grafo.
  GraphViewComponent.prototype.ngAfterViewInit = () => {};
  try {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: CoordinateInvestigationService,
          useValue: {
            startInvestigation: () => {
              starts++;
            },
          },
        },
        { provide: RequestConsoleApiService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const before = document.documentElement.getAttribute('data-theme');
    fixture.nativeElement.querySelector('#btn-theme').click();
    fixture.detectChanges();
    assert.notEqual(document.documentElement.getAttribute('data-theme'), before);
    assert.equal(starts, 1);
    fixture.destroy();
    TestBed.resetTestingModule();
  } finally {
    GraphViewComponent.prototype.ngAfterViewInit = originalMount;
  }
});
