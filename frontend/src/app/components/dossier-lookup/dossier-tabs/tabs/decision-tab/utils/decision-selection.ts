export interface ProposedAction {
  action_id: string;
  type: string;
  estimated_preserved?: number;
  amount?: number;
}

export function summarizeSelection(
  actions: ProposedAction[],
  selected: string[],
): { selectedPreserved: number; selectedReturns: number } {
  const ids = new Set(selected);
  return actions.reduce(
    (totals, action) => {
      if (!ids.has(action.action_id)) return totals;
      if (action.type === 'bloquear_conta') totals.selectedPreserved += action.estimated_preserved || 0;
      else totals.selectedReturns += action.amount || 0;
      return totals;
    },
    { selectedPreserved: 0, selectedReturns: 0 },
  );
}
