import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DefaultQueueComponent } from './default-queue';
import { RequestConsoleApiService } from '../../../services/request-console-api/request-console-api';

test('carrega o catálogo e aplica o filtro selecionado', async () => {
  const requests: string[] = [];
  TestBed.configureTestingModule({
    imports: [DefaultQueueComponent],
    providers: [
      provideZonelessChangeDetection(),
      {
        provide: RequestConsoleApiService,
        useValue: {
          request: async (path: string) => {
            requests.push(path);
            return { accounts: [], matched_count: 0 };
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(DefaultQueueComponent);
  fixture.componentInstance.active = true;
  await Promise.resolve();
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Exibindo 0 de 0/);
  const filter = Array.from(fixture.nativeElement.querySelectorAll('button')).find((element: any) =>
    element.textContent.includes('Com MED'),
  ) as HTMLButtonElement;
  filter.click();
  assert.match(requests[1], /filter_kind=disputed/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
