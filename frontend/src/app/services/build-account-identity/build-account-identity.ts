import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BuildAccountIdentityService {
  buildInspectorIdentity(workspace: any) {
    const account = workspace.concrete_facts.account;
    const ledger = workspace.concrete_facts.ledger_summary_24h;
    const calculated = workspace.calculated_metrics;
    return {
      account,
      score: calculated.score,
      directDisputes: ledger.direct_disputes_count,
      passThrough: calculated.pass_through.percent,
      dwell: calculated.dwell_time.min_lag_minutes,
      typology: calculated.typology.label,
    };
  }
}
