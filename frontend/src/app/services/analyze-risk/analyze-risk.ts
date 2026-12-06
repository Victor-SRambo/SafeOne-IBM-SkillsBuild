import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AnalyzeRiskService {
  classifyScore(score: number): string {
    return score >= 85 ? 'critical' : score >= 60 ? 'warning' : 'safe';
  }

  buildRiskView(workspace: any, active: any, hypothesis: any) {
    return {
      score: workspace.calculated_metrics.score,
      signals: workspace.calculated_metrics.signals,
      active,
      alternatives: workspace.forensic_questions
        .filter((question: any) => question.tone === 'safe' && question.pre_answer)
        .map((question: any) => question.pre_answer),
      busy: !!hypothesis?.busy,
      hypothesis: hypothesis?.text || '',
    };
  }
}
