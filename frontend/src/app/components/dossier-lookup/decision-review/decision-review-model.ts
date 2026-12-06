export interface DecisionReview {
  approve: boolean;
  accountId: string;
  analyst: string;
  actions: { action_id: string; label: string }[];
}

// Keep the review stable even if the selection is changed elsewhere.
export function snapshotDecisionReview(review: DecisionReview): DecisionReview {
  return {
    ...review,
    actions: review.actions.map(({ action_id, label }) => ({
      action_id,
      label,
    })),
  };
}

export function canConfirmDecision(review: DecisionReview | null, approve: boolean): boolean {
  return !!review && review.approve === approve && (!approve || review.actions.length > 0);
}

export interface DecisionExecution {
  accountId: string;
  analyst: string;
  selected: string[];
  note: string;
}

export function matchesReview(review: DecisionReview, current: DecisionExecution): boolean {
  if (review.accountId !== current.accountId || review.analyst !== current.analyst) return false;
  const expected = review.actions.map((action) => action.action_id).sort();
  const selected = [...current.selected].sort();
  return expected.length === selected.length && expected.every((id, index) => id === selected[index]);
}
