import { test } from "node:test";
import assert from "node:assert/strict";
import { renderReportMarkdown } from "../src/app/components/dossier-lookup/dossier-tabs/tabs/decision-tab/utils/decision-report.ts";

test("formata o relatório sem interpretar HTML recebido", () => {
  assert.equal(
    renderReportMarkdown("## Evidências\n- **Alerta** <script>"),
    "<h4>Evidências</h4><ul><li><strong>Alerta</strong> &lt;script&gt;</li></ul>",
  );
});

test("preserva força, pedidos e títulos do relatório", () => {
  const html = renderReportMarkdown(
    "## Recuperação MED\nForça: 80%\nAnalista, por favor aprove as ações",
  );
  assert.equal(
    html,
    "<h4>Recuperação MED</h4><p>Força: 80%</p><p>Analista, por favor aprove as ações</p>",
  );
});

test("preserva todas as colunas da tabela", () => {
  const html = renderReportMarkdown(
    "| Sinal | Força | Evidência |\n| --- | --- | --- |\n| Repasse | 90% | Transferências |",
  );
  assert.equal(
    html,
    "<table><thead><tr><th>Sinal</th><th>Força</th><th>Evidência</th></tr></thead><tbody><tr><td>Repasse</td><td>90%</td><td>Transferências</td></tr></tbody></table>",
  );
});
