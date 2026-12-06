import { Injectable, inject, signal } from '@angular/core';
import { RequestConsoleApiService } from '../request-console-api/request-console-api.ts';
import {
  canConfirmDecision,
  matchesReview,
  snapshotDecisionReview,
} from '../../components/dossier-lookup/decision-review/decision-review-model';
import type { DecisionExecution, DecisionReview } from '../../components/dossier-lookup/decision-review/decision-review-model';

interface DecisionReviewCallbacks {
  current(): DecisionExecution | null;
  refresh(accountId: string): Promise<void>;
  error(message: string): void;
}

@Injectable({ providedIn: 'root' })
export class ReviewDecisionService {
  private readonly api = inject(RequestConsoleApiService);
  readonly review = signal<DecisionReview | null>(null);
  readonly busy = signal(false);
  private callbacks: DecisionReviewCallbacks | null = null;

  connectDecisionReview(callbacks: DecisionReviewCallbacks): void {
    this.callbacks = callbacks;
  }

  disconnectDecisionReview(): void {
    this.callbacks = null;
    this.review.set(null);
  }

  showDecisionReview(review: DecisionReview): void {
    this.review.set(snapshotDecisionReview(review));
  }

  cancelDecisionReview(): void {
    this.review.set(null);
  }

  async confirmDecision(approve: boolean): Promise<void> {
    const review = this.review();
    const callbacks = this.callbacks;
    if (this.busy() || !callbacks || !canConfirmDecision(review, approve) || !review) return;
    const currentDecision = callbacks.current();
    if (!currentDecision || !matchesReview(review, currentDecision) || !currentDecision.analyst) {
      this.cancelDecisionReview();
      callbacks.error('A conta ou a seleção mudou. Revise a decisão novamente.');
      return;
    }
    this.busy.set(true);
    try {
      await this.api.request(`/api/accounts/${encodeURIComponent(currentDecision.accountId)}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          approved: approve,
          analyst_name: currentDecision.analyst,
          selected_action_ids: currentDecision.selected,
          technical_note: '',
          generated_report: currentDecision.note,
          validated_questions: [],
        }),
      });
      await callbacks.refresh(currentDecision.accountId);
      if (this.review() === review) this.cancelDecisionReview();
    } catch (error) {
      if (callbacks.current()?.accountId === currentDecision.accountId)
        callbacks.error(error instanceof Error ? error.message : String(error));
    } finally {
      this.busy.set(false);
    }
  }
}
