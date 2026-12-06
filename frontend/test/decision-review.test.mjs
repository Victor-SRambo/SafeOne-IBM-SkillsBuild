import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canConfirmDecision,
  snapshotDecisionReview,
  matchesReview,
} from "../src/app/components/dossier-lookup/decision-review/decision-review-model.ts";

test("aprovação exige ações revisadas e não aceita confirmação de outro tipo", () => {
  const review = {
    approve: true,
    accountId: "ACC-900001",
    analyst: "Analista",
    actions: [{ action_id: "A1", label: "Ação" }],
  };
  assert.equal(canConfirmDecision(null, true), false);
  assert.equal(canConfirmDecision({ ...review, actions: [] }, true), false);
  assert.equal(canConfirmDecision(review, false), false);
  assert.equal(canConfirmDecision(review, true), true);
  assert.equal(
    canConfirmDecision({ ...review, approve: false, actions: [] }, false),
    true,
  );
});

test("revisão preserva o conteúdo apresentado se a seleção original mudar", () => {
  const action = { action_id: "A1", label: "Ação" };
  const review = snapshotDecisionReview({
    approve: true,
    accountId: "ACC-900001",
    analyst: "Analista",
    actions: [action],
  });
  action.label = "Alterada";
  assert.equal(review.actions[0].label, "Ação");
});

test("confirmação exige a mesma conta, analista e ações revisadas", () => {
  const review = {
    approve: true,
    accountId: "ACC-1",
    analyst: "Ana",
    actions: [
      { action_id: "A", label: "Ação" },
      { action_id: "B", label: "Outra" },
    ],
  };
  const current = {
    accountId: "ACC-1",
    analyst: "Ana",
    selected: ["B", "A"],
    note: "Relatório",
  };
  assert.equal(matchesReview(review, current), true);
  assert.equal(
    matchesReview(review, { ...current, accountId: "ACC-2" }),
    false,
  );
  assert.equal(matchesReview(review, { ...current, analyst: "Bia" }), false);
  assert.equal(matchesReview(review, { ...current, selected: ["A"] }), false);
});
