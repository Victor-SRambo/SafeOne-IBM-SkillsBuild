import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AccountLookupComponent } from './account-lookup';
import { RequestConsoleApiService } from '../../services/request-console-api/request-console-api';

test('alterna entre fila priorizada e consulta livre', async () => {
  let requests = 0;
  TestBed.configureTestingModule({
    imports: [AccountLookupComponent],
    providers: [
      provideZonelessChangeDetection(),
      {
        provide: RequestConsoleApiService,
        useValue: {
          request: async () => {
            requests++;
            return { accounts: [], matched_count: 0 };
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(AccountLookupComponent);
  fixture.detectChanges();
  assert.equal(fixture.nativeElement.querySelector('#panel-queue').hidden, false);
  assert.equal(fixture.nativeElement.querySelector('[app-default-queue]').hidden, true);
  const searchTab = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLButtonElement>)
    .find((tab) => tab.textContent?.includes('Consulta Livre'));
  assert.ok(searchTab);
  searchTab.click();
  fixture.detectChanges();
  await Promise.resolve();
  assert.equal(fixture.nativeElement.querySelector('#panel-queue').hidden, true);
  assert.equal(fixture.nativeElement.querySelector('[app-default-queue]').hidden, false);
  assert.equal(requests, 1);
  fixture.destroy();
  TestBed.resetTestingModule();
});
