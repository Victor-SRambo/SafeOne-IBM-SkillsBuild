import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeSearch,
  approximateName,
} from "../src/app/components/dossier-lookup/dossier-tabs/tabs/ledger-tab/ledger-search.ts";

test("normaliza acentos, caixa e espaços nas buscas", () => {
  assert.equal(normalizeSearch("  BANCO  São  João "), "banco sao joao");
});

test("permite pequenas variações em nomes sem combinar palavras curtas incorretas", () => {
  assert.equal(
    approximateName("Instituição Nimbus", "instituicao nimbu"),
    true,
  );
  assert.equal(approximateName("Banco Azul", "banco sul"), false);
  assert.equal(approximateName("Banco Azul", "banco verde"), false);
});
