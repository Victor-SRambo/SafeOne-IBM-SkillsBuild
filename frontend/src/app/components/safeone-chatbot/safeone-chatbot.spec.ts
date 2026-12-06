import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SafeOneChatbotComponent } from './safeone-chatbot';
import { ManageGraphService } from '../../services/manage-graph/manage-graph';
import { RequestConsoleApiService } from '../../services/request-console-api/request-console-api';

test('o botão de fechar oculta o chat', () => {
  const graph = { onAccountChange: () => () => {}, getBridge: () => null };
  TestBed.configureTestingModule({
    imports: [SafeOneChatbotComponent],
    providers: [
      provideZonelessChangeDetection(),
      { provide: ManageGraphService, useValue: graph },
      { provide: RequestConsoleApiService, useValue: {} },
    ],
  });
  const fixture = TestBed.createComponent(SafeOneChatbotComponent);
  fixture.componentInstance.open.set(true);
  fixture.detectChanges();
  fixture.nativeElement.querySelector('.watson__close').click();
  fixture.detectChanges();
  assert.equal(fixture.componentInstance.open(), false);
  assert.equal(fixture.nativeElement.querySelector('#watson-panel').hidden, true);
  fixture.destroy();
  TestBed.resetTestingModule();
});
