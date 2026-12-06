import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeSelection } from "../src/app/components/dossier-lookup/dossier-tabs/tabs/decision-tab/utils/decision-selection.ts";

test("soma somente os impactos das ações selecionadas", () => {
  const actions = [
    { action_id: "A", type: "bloquear_conta", estimated_preserved: 150 },
    { action_id: "B", type: "devolver", amount: 40 },
    { action_id: "C", type: "bloquear_conta", estimated_preserved: 900 },
  ];
  assert.deepEqual(summarizeSelection(actions, ["A", "B"]), {
    selectedPreserved: 150,
    selectedReturns: 40,
  });
  assert.deepEqual(summarizeSelection(actions, []), {
    selectedPreserved: 0,
    selectedReturns: 0,
  });
});
