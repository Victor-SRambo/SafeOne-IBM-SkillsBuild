import { Injectable, inject } from '@angular/core';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';

@Injectable({ providedIn: 'root' })
export class ManageCaseAiWorkflowsService {
  private readonly api = inject(RequestConsoleApiService);

  createWorkflows(context: any) {
    const {
      state,
      selectionRevisions,
      decisionReview,
      getInspected,
      getContextTab,
      getContextMode,
      saveDecisionDraft,
      renderDecisionSection,
      renderContext,
    } = context;
    const api = (path: string, options?: RequestInit) => this.api.request<any>(path, options);

    const riskHypotheses = new Map<string, { busy?: boolean; text?: string }>();
    const decisionAnalyses = new Map<string, { busy?: boolean; text?: string }>();

    function isVisibleAccountView(accountId: string, tab: 'decisao' | 'risco'): boolean {
      return getContextTab() === tab && getContextMode() !== 'statement' && getInspected()?.account_id === accountId;
    }

    async function generateDecisionSuggestion(accountId: string) {
      if (decisionAnalyses.get(accountId)?.busy) return;
      const originalSelection = [...(state.selectedActionsByAcc[accountId] || [])].sort().join('\n');
      const originalRevision = selectionRevisions.get(accountId) || 0;
      const originalContext = state.workspaces[accountId]?.decision_context_hash;
      if (getInspected()?.account_id === accountId && getContextTab() === 'decisao') saveDecisionDraft();
      decisionAnalyses.set(accountId, { busy: true });
      if (isVisibleAccountView(accountId, 'decisao'))
        renderDecisionSection();
      try {
        const data = await api(`/api/accounts/${encodeURIComponent(accountId)}/decision/suggest`, {
          method: 'POST',
          body: JSON.stringify({
            decision_context_hash: originalContext || null,
          }),
        });
        const currentSelection = [...(state.selectedActionsByAcc[accountId] || [])].sort().join('\n');
        const available = new Set(
          (state.workspaces[accountId]?.decision_desk.proposed_actions || []).map((action: any) => action.action_id),
        );
        if (state.workspaces[accountId]?.decision_desk.decision) {
          decisionAnalyses.set(accountId, {
            text: 'O caso já foi decidido; a sugestão não foi aplicada.',
          });
        } else if (
          currentSelection !== originalSelection ||
          (selectionRevisions.get(accountId) || 0) !== originalRevision
        ) {
          decisionAnalyses.set(accountId, {
            text: 'A seleção foi alterada durante a análise. Sua seleção foi preservada; peça outra sugestão se desejar.',
          });
        } else if (
          !originalContext ||
          data.decision_context_hash !== originalContext ||
          state.workspaces[accountId]?.decision_context_hash !== originalContext
        ) {
          throw new Error(
            'Os dados do caso mudaram durante a análise. Sua seleção foi preservada; reabra a conta e tente novamente.',
          );
        } else if (
          !Array.isArray(data.selected_action_ids) ||
          data.selected_action_ids.some((id: string) => !available.has(id))
        ) {
          throw new Error('A resposta contém ações que não estão mais disponíveis. Sua seleção foi preservada.');
        } else {
          decisionReview.cancelDecisionReview();
          state.selectedActionsByAcc[accountId] = new Set(data.selected_action_ids);
          const explanation = String(data.explanation || '');
          decisionAnalyses.set(accountId, {
            text: explanation || (data.selected_action_ids.length ? '' : 'Nenhuma ação selecionada pelo SafeOne AI.'),
          });
        }
      } catch (error: any) {
        decisionAnalyses.set(accountId, {
          text: `Não foi possível consultar o SafeOne AI: ${error.message}`,
        });
      }
      if (isVisibleAccountView(accountId, 'decisao')) {
        saveDecisionDraft();
        renderDecisionSection();
      }
    }

    async function generateRiskHypothesis(accountId: string) {
      if (riskHypotheses.get(accountId)?.busy) return;
      riskHypotheses.set(accountId, { busy: true });
      if (isVisibleAccountView(accountId, 'risco'))
        renderContext();
      try {
        const message = `Para a conta ${accountId}, analise uma hipótese alternativa legítima para o padrão observado. Responda de forma concisa em texto simples, sem HTML ou Markdown, com exatamente três parágrafos identificados assim: "Hipótese Alternativa:" (uma explicação plausível), "Coisas que enfraquecem a hipótese:" (evidências contrárias ou dados ausentes) e "Outros Fatores de Risco:" (riscos presentes nos dados além dos já considerados na pontuação; se não houver dados suficientes, diga isso). Não invente fatos e não registre nenhuma decisão.`;
        const data = await api('/api/watson/chat', {
          method: 'POST',
          body: JSON.stringify({ message, selected_account: accountId }),
        });
        const text = String(data.text || 'O SafeOne AI não devolveu uma hipótese.');
        riskHypotheses.set(accountId, { text });
      } catch (error: any) {
        riskHypotheses.set(accountId, {
          text: `Não foi possível gerar a hipótese: ${error.message}`,
        });
      }
      if (isVisibleAccountView(accountId, 'risco'))
        renderContext();
    }

    async function requestDecisionReport(accountId: string, selectedIds: string[]) {
      const data = await api(`/api/accounts/${encodeURIComponent(accountId)}/decision/report`, {
        method: 'POST',
        body: JSON.stringify({ selected_action_ids: selectedIds }),
      });
      if (
        state.workspaces[accountId]?.decision_desk.decision ||
        JSON.stringify([...(state.selectedActionsByAcc[accountId] || [])].sort()) !== JSON.stringify(selectedIds)
      ) {
        throw new Error('A decisão ou as ações selecionadas mudaram; gere o relatório novamente.');
      }
      return String(data.report);
    }

    return {
      riskHypotheses,
      decisionAnalyses,
      generateDecisionSuggestion,
      generateRiskHypothesis,
      requestDecisionReport,
    };
  }
}
