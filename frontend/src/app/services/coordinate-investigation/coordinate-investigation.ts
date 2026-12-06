import { DestroyRef, Injectable, inject } from '@angular/core';
import { RequestConsoleApiService } from '../request-console-api/request-console-api.ts';
import { ManageConsoleStateService } from '../manage-console-state/manage-console-state.ts';
import { ManageGraphService } from '../manage-graph/manage-graph.ts';
import { ManageLedgerService } from '../manage-ledger/manage-ledger.ts';
import { ReviewDecisionService } from '../review-decision/review-decision.ts';
import { ManageDecisionWorkflowService } from '../manage-decision-workflow/manage-decision-workflow.ts';
import { BuildAccountIdentityService } from '../build-account-identity/build-account-identity';
import { BuildFinancialSummaryService } from '../build-financial-summary/build-financial-summary';
import { AnalyzeRiskService } from '../analyze-risk/analyze-risk';
import { BuildMedSummaryService } from '../build-med-summary/build-med-summary';
import { FindAccountsService } from '../find-accounts/find-accounts';
import { ManageCaseAiWorkflowsService } from '../manage-case-ai-workflows/manage-case-ai-workflows.ts';

function createAccountState() {
  return {
    overview: null,
    recentVisited: [],
    workspaces: {},
    current: null,
    selected: null,
    ws: null,
    view: null,
    selectedActionsByAcc: {},
    draftNotesByAcc: {},
  };
}

function createAccountActions({
  state,
  graph,
  decisionReview,
  setTab,
  resetInspection,
  clearSelectedTransaction,
  number,
  renderQueue,
  renderGraph,
  inspectAccount,
}: any) {
  async function openAccount(id: any, { fitGraph = false }: any = {}) {
    if (!/^ACC-\d{3,6}$/.test(id)) return;
    if (id !== state.current) {
      setTab('financeiro');
      decisionReview.cancelDecisionReview();
    }
    resetInspection();
    const workspace = await graph.loadAccount(id);
    if (!workspace) return;
    state.ws = workspace;
    state.current = id;
    state.selected = null;
    state.graphFilter = null;
    graph.notifyAccountChange();
    if (fitGraph) state.view = null;
    state.workspaces[id] = workspace;
    state.recentVisited = [id, ...state.recentVisited.filter((item: any) => item !== id)];
    history.replaceState(null, '', `#${encodeURIComponent(id)}`);
    const account = workspace.concrete_facts.account;
    const metrics = workspace.calculated_metrics;
    const caseInfo = state.overview?.cases.find((item: any) => item.account_id === id);
    graph.setTitle(
      `${caseInfo ? `${caseInfo.case_id} · ` : ''}${id} · ${account.holder} (${account.holder_type}) · ${account.institution_name} · ${number(account.age_days)} dias`,
      metrics.score,
    );
    renderQueue();
    renderGraph();
    clearSelectedTransaction();
    if (graph.inspectorVisible() && !graph.inspectorClosed()) inspectAccount(id);
  }

  return { openAccount };
}

@Injectable({ providedIn: 'root' })
export class CoordinateInvestigationService {
  private readonly api = inject(RequestConsoleApiService);
  private readonly accountLookup = inject(FindAccountsService);
  private readonly destroyRef = inject(DestroyRef);
  private started = false;
  private readonly graph = inject(ManageGraphService);
  private readonly ai = inject(ManageCaseAiWorkflowsService);
  private readonly ledger = inject(ManageLedgerService);
  private readonly decisionReview = inject(ReviewDecisionService);
  private readonly decisionPanel = inject(ManageDecisionWorkflowService);
  private readonly consoleView = inject(ManageConsoleStateService);
  private readonly inspectorIdentity = inject(BuildAccountIdentityService);
  private readonly financialView = inject(BuildFinancialSummaryService);
  private readonly riskView = inject(AnalyzeRiskService);
  private readonly medView = inject(BuildMedSummaryService);

  startInvestigation(): void {
    if (this.started) return;
    this.started = true;

    const api = (path: string, options?: RequestInit): Promise<any> => this.api.request(path, options);

    const {
      graph,
      ledger,
      decisionReview,
      decisionPanel,
      consoleView,
      inspectorIdentity,
      financialView,
      riskView,
      medView,
      accountLookup,
    } = this;
    const NUM = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
    const BRL = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
    const state: any = createAccountState();

    function clearInspectorViews(): void {
      decisionPanel.hideDecisionPanel();
      consoleView.clearInspector();
      ledger.hideLedger();
    }

    function renderQueue() {
      consoleView.setQueue(accountLookup.buildPriorityQueue(state));
    }

    const { renderGraph, fitGraphNodes } = graph.createGraphRenderer({
      state,
      inspectAccount,
    });
    const { openAccount } = createAccountActions({
      state,
      graph,
      decisionReview,
      setTab: (tab: string) => {
        contextTab = tab;
      },
      resetInspection: () => {
        ++inspectRequest;
        inspected = null;
      },
      clearSelectedTransaction: () => {
        selectedTransactionId = null;
      },
      number: (value: number | null) => number(value),
      renderQueue,
      renderGraph,
      inspectAccount,
    });
    let inspected: any = null;
    let lastInspected: any = null;
    let inspectRequest = 0;
    let contextTab = 'financeiro';
    let contextMode: string | null = null;
    let selectedTransactionId: string | null = null;
    const selectionRevisions = new Map<string, number>();
    const weightPollTimers = new Map<string, ReturnType<typeof setTimeout>>();
    this.destroyRef.onDestroy(() => {
      for (const timer of weightPollTimers.values()) clearTimeout(timer);
      weightPollTimers.clear();
    });
    let decisionSubtab = 'actions';
    let activeSignal: any = null;

    const number = (v: number | null | undefined) => (v == null ? 'A confirmar' : NUM.format(v));

    const money = (v: number | null | undefined) => (v == null ? 'A confirmar' : BRL.format(v));

    const minutes = (v: number | null | undefined) => (v == null ? 'A confirmar' : `${number(v)} min`);

    const { riskHypotheses, decisionAnalyses, generateDecisionSuggestion, generateRiskHypothesis } =
      this.ai.createWorkflows({
        state,
        selectionRevisions,
        decisionReview,
        getContextTab: () => contextTab,
        getContextMode: () => contextMode,
        saveDecisionDraft,
        renderDecisionSection,
        renderContext,
      });

    async function inspectAccount(id: string) {
      decisionReview.cancelDecisionReview();
      const request = ++inspectRequest;
      lastInspected = { graph: state.current, account: id };
      actionHoverFilter = null;
      inspected = null;
      selectedTransactionId = null;
      state.selected = id;
      state.graphFilter = null;
      activeSignal = null;
      contextMode = null;
      graph.notifyAccountChange();
      const openingInspector = !graph.inspectorVisible() || graph.inspectorClosed();
      graph.showInspector();
      consoleView.identity.set({ loading: id });
      clearInspectorViews();
      consoleView.contextVisible.set(true);
      consoleView.contextMessage.set('Carregando dados da conta…');
      renderGraph();
      if (openingInspector && ['financeiro', 'risco', 'med'].includes(contextTab)) requestAnimationFrame(fitGraphNodes);
      try {
        const ws = await api(`/api/accounts/${encodeURIComponent(id)}/workspace`);
        if (request !== inspectRequest) return;
        state.workspaces[id] = ws;
        inspected = ws;
        if (!state.selectedActionsByAcc[id]) state.selectedActionsByAcc[id] = new Set();
        renderContext();
      } catch (err: any) {
        if (request === inspectRequest) {
          inspected = null;
          consoleView.contextMessage.set(`Não foi possível carregar a conta: ${err.message}`);
        }
      }
    }

    function renderContext() {
      if (!inspected) return;
      consoleView.ledgerExpanded.set(contextTab === 'razao' && contextMode !== 'statement');
      const facts = inspected.concrete_facts,
        a = facts.account;
      const cascade = inspected.calculated_metrics.cascade_recovery;
      consoleView.identity.set(inspectorIdentity.buildInspectorIdentity(inspected));
      graph.setInspectorTab(contextTab);
      clearInspectorViews();
      consoleView.contextVisible.set(true);
      if (contextTab === 'decisao') {
        consoleView.contextVisible.set(false);
        renderDecisionSection();
        return;
      } else if (contextTab === 'razao') {
        renderLedger();
        return;
      } else if (contextTab === 'financeiro') {
        consoleView.financial.set(financialView.buildFinancialView(inspected, { number, money, minutes }));
        consoleView.contextVisible.set(false);
        return;
      } else if (contextTab === 'risco') {
        consoleView.risk.set(riskView.buildRiskView(inspected, activeSignal, riskHypotheses.get(a.account_id)));
        consoleView.contextVisible.set(false);
        return;
      } else {
        consoleView.med.set(medView.buildMedView(inspected, { number, money }));
        consoleView.contextVisible.set(false);
        highlightRetention(cascade);
        return;
      }
    }

    const analystStore = {
      get: () => 'Pedro Ammes',
      set: () => {},
    };

    function renderDecisionSection() {
      const ws = inspected;
      if (!ws || contextTab !== 'decisao') return;
      const desk = ws.decision_desk;
      if (desk.weight_update?.status === 'pending' && !weightPollTimers.has(ws.account_id)) {
        const id = ws.account_id;
        weightPollTimers.set(
          id,
          setTimeout(async () => {
            weightPollTimers.delete(id);
            if (inspected?.account_id !== id || contextTab !== 'decisao') return;
            try {
              await refreshDecisionAccount(id);
              if (state.current) {
                state.ws = await api(`/api/accounts/${encodeURIComponent(state.current)}/workspace`);
                state.workspaces[state.current] = state.ws;
                graph.setScore(state.ws.calculated_metrics.score);
                renderGraph();
              }
            } catch (err: any) {
              decisionMessage(err.message, true);
            }
          }, 3000),
        );
      }
      decisionPanel.showDecisionPanel(
        decisionPanel.buildDecisionView({
          workspace: ws,
          state,
          subtab: decisionSubtab,
          analyst: analystStore.get(),
          reportPending: decisionPanel.isReportPending(ws.account_id),
          analysis: decisionAnalyses.get(ws.account_id) || null,
        }),
      );
    }

    function renderLedger() {
      const ws = inspected || state.ws;
      if (!ws) return;
      ledger.showLedger({
        ws,
        selected: selectedTransactionId,
      });
      consoleView.contextVisible.set(false);
    }

    function highlightTransactions(txs: any[], accountId = inspected?.account_id) {
      state.graphFilter = graph.buildTransactionEvidence(txs, accountId);
      renderGraph();
    }

    function highlightRetention(cascade: any) {
      if (!state.ws) return;
      state.graphFilter = graph.buildRetentionEvidence(state.ws, cascade);
      renderGraph();
    }

    function evidenceForSignal(signal: any) {
      return graph.findSignalEvidence(inspected, signal);
    }

    let actionHoverFilter: any = null;
    let ledgerHoverFilter: any = null;
    let riskHoverFilter: any = null;
    consoleView.onRiskAction((type, id) => {
      if (!inspected || contextTab !== 'risco') return;
      if (type === 'generate') {
        void generateRiskHypothesis(inspected.account_id);
        return;
      }
      if (type === 'leave') {
        if (riskHoverFilter) {
          state.graphFilter = riskHoverFilter.previous;
          riskHoverFilter = null;
          renderGraph();
        }
        return;
      }
      const signal = inspected.calculated_metrics.signals.find((item: any) => item.name === id);
      if (!signal) return;
      if (type === 'hover' && !activeSignal) {
        if (!riskHoverFilter) riskHoverFilter = { previous: state.graphFilter };
        highlightTransactions(evidenceForSignal(signal));
      }
      if (type === 'select') {
        riskHoverFilter = null;
        if (activeSignal === id) {
          activeSignal = null;
          state.graphFilter = null;
          renderGraph();
        } else {
          activeSignal = id;
          selectedTransactionId = null;
          highlightTransactions(evidenceForSignal(signal));
        }
        renderContext();
      }
    });
    ledger.connectGraph((type, value) => {
      if (!inspected || contextTab !== 'razao') return;
      if (type === 'leave') {
        if (ledgerHoverFilter) {
          state.graphFilter = ledgerHoverFilter.previous;
          ledgerHoverFilter = null;
          renderGraph();
        }
        return;
      }
      const matches = inspected.concrete_facts.transactions.filter((tx: any) => tx.tx_id === value);
      if (!matches.length) return;
      if (
        type === 'hover' &&
        !selectedTransactionId &&
        state.ws?.topology.edges.some((edge: any) => (edge.tx_ids || []).includes(value))
      ) {
        if (!ledgerHoverFilter) ledgerHoverFilter = { previous: state.graphFilter };
        highlightTransactions(matches);
        return;
      }
      if (type === 'select') {
        ledgerHoverFilter = null;
        if (selectedTransactionId === value) {
          selectedTransactionId = null;
          state.graphFilter = null;
          renderGraph();
        } else {
          selectedTransactionId = value ?? null;
          activeSignal = null;
          highlightTransactions(matches);
        }
        renderLedger();
      }
    });
    decisionPanel.onHover((actionId) => {
      if (!actionId) {
        if (actionHoverFilter) {
          state.graphFilter = actionHoverFilter.previous;
          actionHoverFilter = null;
          renderGraph();
        }
        return;
      }
      if (!inspected || !state.ws) return;
      const action = inspected.decision_desk.proposed_actions.find((item: any) => item.action_id === actionId);
      if (!action) return;
      let filter;
      if (action.type === 'bloquear_conta') {
        if (!state.ws.topology.nodes.some((node: any) => node.account_id === action.target)) return;
        filter = { type: 'evidence', nodes: [action.target], transactions: [] };
      } else {
        const tx = inspected.concrete_facts.transactions.find((item: any) => item.tx_id === action.target);
        if (!tx || !state.ws.topology.edges.some((edge: any) => (edge.tx_ids || []).includes(tx.tx_id))) return;
        filter = {
          type: 'evidence',
          nodes: [tx.src_account_id, tx.dst_account_id],
          transactions: [tx.tx_id],
        };
      }
      if (!actionHoverFilter) actionHoverFilter = { previous: state.graphFilter };
      state.graphFilter = filter;
      renderGraph();
    });

    function resizeDecisionNote() {
      // O campo editável cresce junto com o conteúdo, sem rolagem interna.
    }

    function saveDecisionDraft() {
      if (!inspected) return;
      const note = decisionPanel.readDraft();
      if (note !== null) state.draftNotesByAcc[inspected.account_id] = note;
    }

    async function refreshDecisionAccount(id: string) {
      const [ws, overview] = await Promise.all([
        api(`/api/accounts/${encodeURIComponent(id)}/workspace`),
        accountLookup.loadOverview(),
      ]);
      state.workspaces[id] = ws;
      state.overview = overview;
      renderQueue();
      if (inspected?.account_id === id) {
        inspected = ws;
        if (contextTab === 'decisao') renderDecisionSection();
      }
    }

    function decisionMessage(message: string, isError = false) {
      decisionPanel.setMessage(message, isError);
    }

    decisionReview.connectDecisionReview({
      current: () =>
        inspected
          ? {
              accountId: inspected.account_id,
              analyst: analystStore.get(),
              selected: [...(state.selectedActionsByAcc[inspected.account_id] || [])],
              note: state.draftNotesByAcc[inspected.account_id] || '',
            }
          : null,
      refresh: refreshDecisionAccount,
      error: (message) => decisionMessage(message, true),
    });
    decisionPanel.onRefreshAccount(refreshDecisionAccount);
    graph.onInspectorTabChanged((tab) => {
      if (contextTab === 'risco' && tab !== 'risco' && riskHoverFilter) {
        state.graphFilter = riskHoverFilter.previous;
        riskHoverFilter = null;
        renderGraph();
      }
      if (contextTab === 'razao' && tab !== 'razao' && ledgerHoverFilter) {
        state.graphFilter = ledgerHoverFilter.previous;
        ledgerHoverFilter = null;
        renderGraph();
      }
      if (contextTab === 'razao' && tab !== 'razao' && selectedTransactionId) {
        selectedTransactionId = null;
        state.graphFilter = null;
        renderGraph();
      }
      if (contextTab === 'risco' && tab !== 'risco' && activeSignal) {
        activeSignal = null;
        state.graphFilter = null;
        renderGraph();
      }
      if (contextTab === 'med' && tab !== 'med' && state.graphFilter?.source === 'med-retention') {
        state.graphFilter = null;
        renderGraph();
      }
      const shouldFitGraph = contextTab !== tab && ['razao', 'financeiro', 'risco', 'med'].includes(tab);
      if (tab !== 'decisao') decisionReview.cancelDecisionReview();
      saveDecisionDraft();
      contextTab = tab;
      contextMode = null;
      renderContext();
      if (shouldFitGraph && inspected) fitGraphNodes();
    });
    decisionPanel.onDraftChange(saveDecisionDraft);
    decisionPanel.onSelectionChange((accountId, selected, clearFocus) => {
      if (inspected?.account_id !== accountId) return;
      saveDecisionDraft();
      state.selectedActionsByAcc[accountId] = new Set(selected);
      selectionRevisions.set(accountId, (selectionRevisions.get(accountId) || 0) + 1);
      if (actionHoverFilter) {
        state.graphFilter = actionHoverFilter.previous;
        actionHoverFilter = null;
        renderGraph();
      }
      if (clearFocus) {
        state.selected = null;
        state.graphFilter = null;
        renderGraph();
      }
    });
    decisionPanel.onSubtabChange((subtab) => {
      decisionSubtab = subtab;
      if (subtab === 'report') resizeDecisionNote();
    });
    decisionPanel.onReportGenerated((accountId, selected, report) => {
      const current = [...(state.selectedActionsByAcc[accountId] || [])].sort();
      if (state.workspaces[accountId]?.decision_desk.decision || JSON.stringify(current) !== JSON.stringify(selected)) {
        throw new Error('A decisão ou as ações selecionadas mudaram; gere o relatório novamente.');
      }
      state.draftNotesByAcc[accountId] = report;
    }, saveDecisionDraft);
    decisionPanel.onSuggest(() => {
      if (inspected) void generateDecisionSuggestion(inspected.account_id);
    });
    graph.onInspectorToggle((closed) => {
      if (closed) {
        saveDecisionDraft();
        decisionReview.cancelDecisionReview();
        contextTab = 'financeiro';
        ++inspectRequest;
        inspected = null;
        state.selected = null;
        state.graphFilter = null;
        actionHoverFilter = null;
        ledgerHoverFilter = null;
        riskHoverFilter = null;
        state.view = null;
        consoleView.identity.set(null);
        clearInspectorViews();
        consoleView.contextVisible.set(true);
        consoleView.contextMessage.set('Clique em um nó para ver os dados da conta.');
        renderGraph();
        selectedTransactionId = null;
      }
      if (!closed && lastInspected?.graph === state.current) inspectAccount(lastInspected.account);
    });
    graph.onQueueOpen((id) => {
      if (!graph.isQueryCollapsed()) graph.toggleQuery();
      graph.hideInspector();
      openAccount(id, { fitGraph: true });
    });
    graph.onGroupChanged(renderGraph);
    // Ponte para o chat do SafeOne AI (watson.js): abrir, focar e destacar contas no grafo
    graph.connectInvestigation({
      current: () => state.current,
      selected: () => state.selected,
      hasNode: (id) => !!state.ws?.topology.nodes.some((n: any) => n.account_id === id),
      open(id) {
        graph.hideInspector();
        return openAccount(id, { fitGraph: true });
      },
      inspect: (id) => inspectAccount(id),
      highlight(ids) {
        if (!state.ws) return;
        const nodes = new Set(ids.filter((id) => state.ws.topology.nodes.some((n: any) => n.account_id === id)));
        if (!nodes.size) return;
        nodes.add(state.current);
        const txs = state.ws.concrete_facts.transactions.filter(
          (t: any) => nodes.has(t.src_account_id) && nodes.has(t.dst_account_id),
        );
        state.graphFilter = {
          type: 'evidence',
          nodes: [...nodes],
          transactions: txs.map((t: any) => t.tx_id),
          source: 'watson',
        };
        renderGraph();
      },
      clearHighlight() {
        if (state.graphFilter?.source !== 'watson') return;
        state.graphFilter = null;
        renderGraph();
      },
      async refresh() {
        const wasInspecting =
          graph.inspectorVisible() && !graph.inspectorClosed() && inspected ? inspected.account_id : null;
        state.overview = await accountLookup.loadOverview();
        renderQueue();
        if (state.current) await openAccount(state.current);
        if (wasInspecting) inspectAccount(wasInspecting);
      },
    });

    consoleView.onThemeChange(() => {
      if (state.ws) {
        renderGraph();
      }
    });
    void accountLookup
      .loadOverview()
      .then((overview) => {
        state.overview = overview;
        renderQueue();
        graph.showMessage('Selecione uma conta na lateral para visualizar o grafo.');
      })
      .catch(() => {
        graph.showMessage('Não foi possível carregar o grafo.');
      });
  }
}
