import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PriorityQueueComponent } from './priority-queue';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph';

test('abre a conta de um cenário selecionado', () => {
  let opened = '';
  TestBed.configureTestingModule({
    imports: [PriorityQueueComponent],
    providers: [
      provideZonelessChangeDetection(),
      {
        provide: ManageGraphService,
        useValue: {
          openFromQueue(id: string) {
            opened = id;
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(PriorityQueueComponent);
  fixture.componentInstance.active = true;
  fixture.detectChanges();
  const button = Array.from(fixture.nativeElement.querySelectorAll('button')).find((element: any) =>
    element.textContent.includes('ACC-900001'),
  ) as HTMLButtonElement;
  button.click();
  assert.equal(opened, 'ACC-900001');
  fixture.destroy();
  TestBed.resetTestingModule();
});
