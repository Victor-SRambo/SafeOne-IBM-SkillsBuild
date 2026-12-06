import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecisionTabComponent } from './decision-tab';
import { ManageDecisionWorkflowService } from '../../../../../services/manage-decision-workflow/manage-decision-workflow';

test('selecionar todas chama o serviço do painel', () => {
  let selectAll: boolean | undefined;
  const panel = {
    view: signal({
      desk: {
        decision: null,
        proposed_actions: [
          {
            action_id: 'A',
            label: 'Bloqueio',
            reason: 'Motivo',
            type: 'bloquear_conta',
            estimated_preserved: 5,
          },
        ],
      },
      selected: [],
      selectedPreserved: 0,
      selectedReturns: 0,
      subtab: 'actions',
      summary: '',
      netWindow: 0,
      analyst: 'Ana',
      draftHtml: '',
      analysis: null,
    }),
    status: signal(''),
    statusIsError: signal(false),
    connectDraftReader() {},
    setAllActionsSelected(value: boolean) {
      selectAll = value;
    },
  };
  TestBed.configureTestingModule({
    imports: [DecisionTabComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageDecisionWorkflowService, useValue: panel }],
  });
  const fixture = TestBed.createComponent(DecisionTabComponent);
  fixture.detectChanges();
  fixture.nativeElement.querySelector('[data-select-actions="all"]').click();
  assert.equal(selectAll, true);
  fixture.destroy();
  TestBed.resetTestingModule();
});

test('o relatório fornece o texto editado e o resultado mostra as notificações', () => {
  let readDraft: (() => string | null) | undefined;
  const view = signal<any>({
    desk: {
      decision: null,
      proposed_actions: [
        {
          action_id: 'A',
          label: 'Bloqueio',
          reason: 'Motivo',
          type: 'bloquear_conta',
        },
      ],
    },
    selected: ['A'],
    selectedPreserved: 0,
    selectedReturns: 0,
    subtab: 'report',
    summary: '',
    netWindow: 0,
    analyst: 'Ana',
    draftHtml: '',
    analysis: null,
  });
  const panel = {
    view,
    status: signal(''),
    statusIsError: signal(false),
    noticesBusy: signal(false),
    complaintVisible: signal(false),
    connectDraftReader(reader: () => string | null) {
      readDraft = reader;
    },
  };
  TestBed.configureTestingModule({
    imports: [DecisionTabComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageDecisionWorkflowService, useValue: panel }],
  });
  const fixture = TestBed.createComponent(DecisionTabComponent);
  fixture.detectChanges();
  const editor = fixture.nativeElement.querySelector('#analyst-note-input');
  editor.textContent = 'Parecer do analista';
  fixture.detectChanges();
  assert.match(readDraft?.() ?? '', /Parecer do analista/);
  view.set({
    ...view(),
    desk: {
      decision: {
        status: 'aprovado',
        executed_count: 1,
        decided_by: 'Ana',
        decided_at: '2026-01-01T12:00:00Z',
        amount_preserved_cascade: 10,
        amount_requested_back: 0,
      },
      proposed_actions: [],
      notifications: {
        messages: [
          {
            audience: 'titular',
            account_id: 'ACC-1',
            message: 'Aviso de bloqueio',
          },
        ],
      },
    },
  });
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Decisão Executada/);
  assert.match(fixture.nativeElement.textContent, /Aviso de bloqueio/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
