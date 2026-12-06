import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecisionReviewComponent } from './decision-review';
import { ReviewDecisionService } from '../../../services/review-decision/review-decision';

test('apresenta a revisão e encaminha a confirmação', () => {
  let approved: boolean | undefined;
  const decisions = {
    review: signal({
      approve: true,
      accountId: 'ACC-1',
      analyst: 'Ana',
      actions: [{ action_id: 'A', label: 'Bloqueio' }],
    }),
    busy: signal(false),
    cancelDecisionReview() {},
    confirmDecision(value: boolean) {
      approved = value;
    },
  };
  TestBed.configureTestingModule({
    imports: [DecisionReviewComponent],
    providers: [provideZonelessChangeDetection(), { provide: ReviewDecisionService, useValue: decisions }],
  });
  const fixture = TestBed.createComponent(DecisionReviewComponent);
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Bloqueio/);
  fixture.nativeElement.querySelectorAll('button')[1].click();
  assert.equal(approved, true);
  fixture.destroy();
  TestBed.resetTestingModule();
});
