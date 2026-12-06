import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BuildMedSummaryService {
  buildMedView(workspace: any, { number, money }: any) {
    const toRows = (values: [string, any][]) => values.map(([label, value]) => ({ label, value }));
    const ledger = workspace.concrete_facts.ledger_summary_24h;
    const cascade = workspace.calculated_metrics.cascade_recovery;
    const center = cascade.layers.find(
      (layer: any) => layer.hop === 0 && layer.account_id === workspace.concrete_facts.account.account_id,
    );
    const estimate = center && center.eligible_med_block ? center.retained_amount : null;
    const retained = cascade.layers.filter((layer: any) => layer.retained_amount > 0);
    const totalIn = ledger.inbound_total || 1;
    return {
      hasLayers: cascade.layers.length > 0,
      segments: retained.map((layer: any) => ({
        width: Math.min(100, (100 * layer.retained_amount) / totalIn),
        color: !layer.eligible_med_block
          ? '#64748b'
          : layer.hop === 0
            ? '#10b981'
            : layer.hop === 1
              ? '#059669'
              : '#047857',
        label: `${layer.account_id}: ${money(layer.retained_amount)} (${number(layer.share_of_inflow_pct)}%)`,
      })),
      retained: toRows([
        ['Potencial estimado na rede', `${money(cascade.med2_cascade_amount)} (${number(cascade.med2_share_pct)}%)`],
        ...retained.map((layer: any) => [
          `${layer.account_id} · ${layer.layer_label} · ${number(layer.age_days)}d`,
          money(layer.retained_amount),
        ]),
      ]),
      rows: toRows([
        ['Contestações diretas', number(ledger.direct_disputes_count)],
        ['Valor contestado', money(ledger.direct_disputes_total)],
        ['Saldo líquido na janela', money(ledger.inbound_total - ledger.outbound_total)],
        ['Saldo disponível', 'A confirmar'],
        ['Potencial na conta (estimativa)', money(estimate)],
        ['Potencial na rede (estimativa)', money(cascade.med2_cascade_amount)],
        ['Efetivamente recuperável', 'A confirmar'],
        ['Valor bloqueado', 'A confirmar'],
        ['Valor devolvido', 'A confirmar'],
      ]),
    };
  }
}
