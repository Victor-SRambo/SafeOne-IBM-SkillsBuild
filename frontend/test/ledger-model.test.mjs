import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLedgerView } from "../src/app/components/dossier-lookup/dossier-tabs/tabs/ledger-tab/ledger-model.ts";

const ws = {
  concrete_facts: {
    account: {
      account_id: "A",
      holder_type: "PF",
      institution_name: "Banco Azul",
      age_days: 10,
    },
    ledger_summary_24h: { direct_disputes_count: 1 },
    transactions: [
      {
        tx_id: "T1",
        src_account_id: "B",
        dst_account_id: "A",
        src_institution: "Banco Azul",
        dst_institution: "Banco Azul",
        at: "2026-01-01T12:00:00",
        hop_level: -1,
        amount: 100,
        disputed: true,
        channel: "PIX",
        src_age_days: 10,
        dst_age_days: 10,
      },
      {
        tx_id: "T2",
        src_account_id: "A",
        dst_account_id: "C",
        src_institution: "Banco Azul",
        dst_institution: "Banco Verde",
        at: "2026-01-01T13:00:00",
        hop_level: 1,
        amount: 200,
        disputed: false,
        channel: "PIX",
        src_age_days: 10,
        dst_age_days: 100,
      },
    ],
    disputes: [{ transaction_id: "T1" }],
  },
  topology: { nodes: [] },
  calculated_metrics: {
    pass_through: { percent: 90 },
    dwell_time: { min_lag_minutes: 5 },
  },
};
const state = {
  filter: "all",
  subtab: "transactions",
  watsonFilter: null,
  selected: null,
  message: "",
  busy: false,
  status: "",
};

test("filtra transferências por camada e relatos MED", () => {
  assert.deepEqual(
    buildLedgerView(ws, { ...state, filter: "in" }).records.map((t) => t.tx_id),
    ["T1"],
  );
  assert.deepEqual(
    buildLedgerView(ws, { ...state, filter: "hop1" }).records.map(
      (t) => t.tx_id,
    ),
    ["T2"],
  );
  assert.equal(
    buildLedgerView(ws, { ...state, filter: "disputes" }).records[0]
      .transaction_id,
    "T1",
  );
});

test("combina critérios Watson e mantém apenas resultados correspondentes", () => {
  const view = buildLedgerView(ws, {
    ...state,
    subtab: "watson",
    watsonFilter: {
      direction: "out",
      min_amount: 150,
      conditions: [
        { field: "dst_institution", operator: "contains", value: "verde" },
      ],
    },
  });
  assert.deepEqual(
    view.records.map((t) => t.tx_id),
    ["T2"],
  );
  assert.equal(view.hasWatsonFilter, true);
});
