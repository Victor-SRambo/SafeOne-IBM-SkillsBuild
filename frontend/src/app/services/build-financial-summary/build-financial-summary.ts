import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BuildFinancialSummaryService {
  buildFinancialView(workspace: any, { number, money, minutes }: any) {
    const toRows = (values: [string, any][]) => values.map(([label, value]) => ({ label, value }));
    const facts = workspace.concrete_facts;
    const ledger = facts.ledger_summary_24h;
    const calculated = workspace.calculated_metrics;
    const dwell = calculated.dwell_time;
    const distribution = calculated.inflow_distribution;

    const pct = (value: any) => (value == null ? 'A confirmar' : `${number(value)}%`);

    return {
      concrete: toRows([
        ['Créditos brutos', money(ledger.inbound_total)],
        ['Débitos brutos', money(ledger.outbound_total)],
        ['Saldo líquido na janela', money(ledger.inbound_total - ledger.outbound_total)],
        ['Transferências recebidas', number(ledger.inbound_tx_count)],
        ['Transferências enviadas', number(ledger.outbound_tx_count)],
        ['Instituições de origem', number(distribution.distinct_institutions)],
        ['Histórico prévio (30 dias)', money(facts.prior_history_30d.inbound_total)],
      ]),
      calculated: toRows([
        ['Taxa de repasse', pct(calculated.pass_through.percent)],
        ['Permanência média (FIFO)', minutes(dwell.fifo_avg_minutes)],
        ['Latência mínima', minutes(dwell.min_lag_minutes)],
        ['Dispersão das entradas (CV)', pct(distribution.cv_percent)],
        ['Janela de rajada', minutes(dwell.burst_duration_minutes)],
        [
          'Volume contestado',
          ledger.inbound_total > 0 ? pct((100 * ledger.direct_disputes_total) / ledger.inbound_total) : 'A confirmar',
        ],
      ]),
    };
  }
}
