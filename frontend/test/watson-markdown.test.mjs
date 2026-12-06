import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "../src/app/components/safeone-chatbot/watson-markdown.ts";

test("escapa HTML recebido e preserva botões de contas identificadas", () => {
  const output = renderMarkdown("<img src=x onerror=alert(1)> ACC-900001");
  assert.ok(output.includes("&lt;img"));
  assert.ok(!output.includes("<img"));
  assert.ok(output.includes('data-watson-acc="ACC-900001"'));
});

test("formata tabelas e ênfase", () => {
  const output = renderMarkdown(
    "| Sinal | Evidência |\n| --- | --- |\n| **Risco** | valor |",
  );
  assert.ok(output.includes("<table"));
  assert.ok(output.includes("<strong>Risco</strong>"));
});
