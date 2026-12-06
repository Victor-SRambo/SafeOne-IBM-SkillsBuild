import { Injectable, inject, signal } from '@angular/core';
import { RequestConsoleApiService } from '../request-console-api/request-console-api.ts';
import { ReviewDecisionService } from '../review-decision/review-decision.ts';
import { summarizeSelection } from '../../components/dossier-lookup/dossier-tabs/tabs/decision-tab/utils/decision-selection';
import { renderReportMarkdown } from '../../components/dossier-lookup/dossier-tabs/tabs/decision-tab/utils/decision-report.ts';

export interface DecisionPanelState {
  accountId: string;
  desk: any;
  summary: string;
  netWindow: number;
  selected: string[];
  selectedPreserved: number;
  selectedReturns: number;
  subtab: string;
  analyst: string;
  draftHtml: string;
  savedReportHtml: string;
  reportBusy: boolean;
  analysis: { busy?: boolean; text?: string } | null;
  weights: { signal: string; label: string }[];
}

@Injectable({ providedIn: 'root' })
export class ManageDecisionWorkflowService {
  private readonly api = inject(RequestConsoleApiService);
  private readonly review = inject(ReviewDecisionService);
  private selectionHandler: ((accountId: string, selected: string[], clearFocus: boolean) => void) | null = null;
  readonly complaintBusy = signal(false);
  readonly retryBusy = signal(false);
  readonly noticesBusy = signal(false);
  private readonly reportsPending = new Set<string>();
  private reportGenerated: ((accountId: string, selected: string[], report: string) => void) | null = null;
  private saveDraftHandler: (() => void) | null = null;
  private draftReader: (() => string | null) | null = null;
  private refreshAccount: ((accountId: string) => Promise<void>) | null = null;
  readonly view = signal<DecisionPanelState | null>(null);
  readonly complaintVisible = signal(false);
  readonly status = signal('');
  readonly statusIsError = signal(false);
  private subtabHandler: ((subtab: string) => void) | null = null;
  private hoverHandler: ((id: string | null) => void) | null = null;
  private draftChangeHandler: (() => void) | null = null;
  private suggestHandler: (() => void) | null = null;

  showDecisionPanel(view: DecisionPanelState): void {
    this.view.set(view);
  }

  hideDecisionPanel(): void {
    this.view.set(null);
    this.complaintVisible.set(false);
    this.setMessage('');
  }

  setMessage(message: string, isError = false): void {
    this.status.set(message);
    this.statusIsError.set(isError);
  }

  setReportBusy(reportBusy: boolean): void {
    this.view.update((view) => (view ? { ...view, reportBusy } : view));
  }

  connectDraftReader(reader: () => string | null): void {
    this.draftReader = reader;
  }

  readDraft(): string | null {
    return this.draftReader?.() ?? null;
  }

  setDraftHtml(draftHtml: string): void {
    this.view.update((view) => (view ? { ...view, draftHtml } : view));
  }

  onReportGenerated(
    handler: (accountId: string, selected: string[], report: string) => void,
    saveDraft: () => void,
  ): void {
    this.reportGenerated = handler;
    this.saveDraftHandler = saveDraft;
  }

  isReportPending(accountId: string): boolean {
    return this.reportsPending.has(accountId);
  }

  async generateReport(): Promise<void> {
    const view = this.view();
    if (!view || this.reportsPending.has(view.accountId) || !this.reportGenerated) return;
    const accountId = view.accountId;
    const selected = [...view.selected].sort();
    const reportGenerated = this.reportGenerated;
    this.saveDraftHandler?.();
    this.reportsPending.add(accountId);
    this.setReportBusy(true);
    this.setMessage('SafeOne AI está preparando o relatório…');
    try {
      const data = await this.api.request<{ report: string }>(
        `/api/accounts/${encodeURIComponent(accountId)}/decision/report`,
        {
          method: 'POST',
          body: JSON.stringify({ selected_action_ids: selected }),
        },
      );
      const report = `Analista responsável: ${view.analyst.trim()}\n\n${String(data.report)}`;
      reportGenerated(accountId, selected, report);
      if (this.view()?.accountId === accountId) {
        this.setDraftHtml(renderReportMarkdown(report));
        this.setMessage('');
      }
    } catch (error) {
      if (this.view()?.accountId === accountId)
        this.setMessage(
          `Não foi possível gerar o relatório: ${error instanceof Error ? error.message : String(error)}`,
          true,
        );
    } finally {
      this.reportsPending.delete(accountId);
      if (this.view()?.accountId === accountId) this.setReportBusy(false);
    }
  }

  onRefreshAccount(handler: (accountId: string) => Promise<void>): void {
    this.refreshAccount = handler;
  }

  async submitComplaint(message: string): Promise<void> {
    const accountId = this.view()?.accountId;
    const text = message.trim();
    if (!accountId || !text || this.complaintBusy()) return;
    this.complaintBusy.set(true);
    try {
      await this.api.request(`/api/accounts/${encodeURIComponent(accountId)}/weights/complaint`, {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      await this.refreshAccount?.(accountId);
      if (this.view()?.accountId === accountId) this.setMessage('Queixa registrada para revisão.');
    } catch (error) {
      if (this.view()?.accountId === accountId)
        this.setMessage(error instanceof Error ? error.message : String(error), true);
    } finally {
      this.complaintBusy.set(false);
    }
  }

  async createNotices(): Promise<void> {
    const accountId = this.view()?.accountId;
    if (!accountId || this.noticesBusy()) return;
    this.noticesBusy.set(true);
    try {
      await this.api.request(`/api/accounts/${encodeURIComponent(accountId)}/notifications`, { method: 'POST' });
      await this.refreshAccount?.(accountId);
    } catch (error) {
      if (this.view()?.accountId === accountId)
        this.setMessage(error instanceof Error ? error.message : String(error), true);
    } finally {
      this.noticesBusy.set(false);
    }
  }

  async retryWeightUpdate(): Promise<void> {
    const accountId = this.view()?.accountId;
    if (!accountId || this.retryBusy()) return;
    this.retryBusy.set(true);
    try {
      await this.api.request(`/api/accounts/${encodeURIComponent(accountId)}/weights/retry`, { method: 'POST' });
      await this.refreshAccount?.(accountId);
    } catch (error) {
      if (this.view()?.accountId === accountId)
        this.setMessage(error instanceof Error ? error.message : String(error), true);
    } finally {
      this.retryBusy.set(false);
    }
  }

  onSelectionChange(handler: (accountId: string, selected: string[], clearFocus: boolean) => void): void {
    this.selectionHandler = handler;
  }

  toggleSelection(actionId: string, checked: boolean): void {
    const view = this.view();
    if (!view) return;
    const selected = new Set(view.selected);
    if (checked) selected.add(actionId);
    else selected.delete(actionId);
    this.updateSelection([...selected], false);
  }

  setAllActionsSelected(all: boolean): void {
    const view = this.view();
    if (!view) return;
    this.updateSelection(
      all ? view.desk.proposed_actions.map((action: { action_id: string }) => action.action_id) : [],
      !all,
    );
  }

  private updateSelection(selected: string[], clearFocus: boolean): void {
    const view = this.view();
    if (!view) return;
    this.review.cancelDecisionReview();
    this.view.set({
      ...view,
      selected,
      ...summarizeSelection(view.desk.proposed_actions, selected),
    });
    this.selectionHandler?.(view.accountId, selected, clearFocus);
  }

  prepareDecision(approve: boolean): void {
    const view = this.view();
    if (!view) return;
    if (approve && !view.selected.length) {
      this.setMessage('Selecione ao menos uma ação.', true);
      return;
    }
    const actions = view.desk.proposed_actions.filter((action: { action_id: string }) =>
      view.selected.includes(action.action_id),
    );
    this.review.showDecisionReview({
      approve,
      accountId: view.accountId,
      analyst: view.analyst,
      actions,
    });
  }

  onSubtabChange(handler: (subtab: string) => void): void {
    this.subtabHandler = handler;
  }

  selectSubtab(subtab: string): void {
    this.view.update((view) => (view ? { ...view, subtab } : view));
    this.subtabHandler?.(subtab);
  }

  onHover(handler: (id: string | null) => void): void {
    this.hoverHandler = handler;
  }

  hoverAction(id: string | null): void {
    this.hoverHandler?.(id);
  }

  onDraftChange(handler: () => void): void {
    this.draftChangeHandler = handler;
  }

  draftChanged(): void {
    this.draftChangeHandler?.();
  }

  onSuggest(handler: () => void): void {
    this.suggestHandler = handler;
  }

  requestActionSuggestions(): void {
    this.suggestHandler?.();
  }

  disconnectDecisionPanel(): void {
    this.hoverHandler = null;
    this.draftChangeHandler = null;
    this.suggestHandler = null;
    this.reportGenerated = null;
    this.saveDraftHandler = null;
    this.draftReader = null;
    this.refreshAccount = null;
    this.selectionHandler = null;
    this.subtabHandler = null;
    this.hideDecisionPanel();
  }

  buildDecisionView({ workspace, state, subtab, analyst, reportPending, analysis }: any) {
    const desk = workspace.decision_desk;
    const selection = state.selectedActionsByAcc[workspace.account_id] || new Set();
    const selectedActions = desk.proposed_actions.filter((action: any) => selection.has(action.action_id));
    return {
      accountId: workspace.account_id,
      desk,
      summary: workspace.calculated_metrics.typology.summary,
      netWindow:
        workspace.concrete_facts.ledger_summary_24h.inbound_total -
        workspace.concrete_facts.ledger_summary_24h.outbound_total,
      selected: [...selection],
      selectedPreserved: selectedActions
        .filter((action: any) => action.type === 'bloquear_conta')
        .reduce((sum: any, action: any) => sum + (action.estimated_preserved || 0), 0),
      selectedReturns: selectedActions
        .filter((action: any) => action.type !== 'bloquear_conta')
        .reduce((sum: any, action: any) => sum + (action.amount || 0), 0),
      subtab,
      analyst,
      draftHtml: renderReportMarkdown(state.draftNotesByAcc[workspace.account_id] || ''),
      savedReportHtml: renderReportMarkdown(desk.decision?.generated_report || ''),
      reportBusy: reportPending,
      analysis,
      weights: state.overview?.weights || [],
    };
  }
}
