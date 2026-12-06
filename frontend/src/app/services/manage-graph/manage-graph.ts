import { Injectable, inject, signal } from '@angular/core';
import type * as renderer from '../render-graph/renderer';
import { RenderGraphService } from '../render-graph/render-graph';
import { RequestConsoleApiService } from '../request-console-api/request-console-api.ts';

interface GraphOptions {
  focusId: string;
  selectedNodeId: string | null;
  correlationFilter: renderer.CorrelationFilter | null;
  groupCleanOrigins: boolean;
  dark: boolean;
  reset: boolean;
  onInspect: (id: string) => void;
  onOpen: (id: string) => void;
  onExpand: () => void;
}
export interface GraphBridge {
  current(): string | null;
  selected(): string | null;
  hasNode(id: string): boolean;
  open(id: string): Promise<void>;
  inspect(id: string): void;
  highlight(ids: string[]): void;
  clearHighlight(): void;
  refresh(): Promise<void>;
}

@Injectable({ providedIn: 'root' })
export class ManageGraphService {
  private readonly api = inject(RequestConsoleApiService);
  private readonly graphVisualization = inject(RenderGraphService);
  private container: HTMLElement | null = null;
  private requestId = 0;
  private bridge: GraphBridge | null = null;
  private listeners = new Set<() => void>();
  private groupChanged: (() => void) | null = null;
  private inspectorTabChanged: ((tab: string) => void) | null = null;
  private inspectorToggle: ((closed: boolean) => void) | null = null;
  private queueOpen: ((id: string) => void) | null = null;
  readonly inspectorTab = signal('financeiro');
  readonly inspectorVisible = signal(false);
  readonly inspectorClosed = signal(false);
  readonly isQueryCollapsed = signal(false);
  readonly grouped = signal(true);

  onInspectorTabChanged(callback: (tab: string) => void): void {
    this.inspectorTabChanged = callback;
  }

  selectInspectorTab(tab: string): void {
    this.inspectorTab.set(tab);
    this.inspectorTabChanged?.(tab);
  }

  setInspectorTab(tab: string): void {
    this.inspectorTab.set(tab);
  }

  onInspectorToggle(callback: (closed: boolean) => void): void {
    this.inspectorToggle = callback;
  }

  toggleInspector(): void {
    const closed = !this.inspectorClosed();
    this.inspectorClosed.set(closed);
    this.inspectorToggle?.(closed);
  }

  showInspector(): void {
    this.inspectorVisible.set(true);
    this.inspectorClosed.set(false);
  }

  hideInspector(): void {
    this.inspectorVisible.set(false);
    this.inspectorClosed.set(false);
  }

  toggleQuery(): void {
    this.isQueryCollapsed.update((value) => !value);
  }

  onQueueOpen(callback: (id: string) => void): void {
    this.queueOpen = callback;
  }

  openFromQueue(id: string): void {
    this.queueOpen?.(id);
  }

  readonly message = signal('Selecione uma conta na lateral para visualizar o grafo.');
  readonly account = signal('Selecione uma conta');
  readonly score = signal<number | null>(null);
  mountGraph(container: HTMLElement): void {
    this.container = container;
  }

  connectInvestigation(bridge: GraphBridge): void {
    this.bridge = bridge;
  }

  getBridge(): GraphBridge | null {
    return this.bridge;
  }

  notifyAccountChange(): void {
    this.listeners.forEach((listener) => listener());
  }

  onAccountChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setGroupOrigins(value: boolean): void {
    this.grouped.set(value);
    this.groupChanged?.();
  }

  onGroupChanged(callback: () => void): void {
    this.groupChanged = callback;
  }

  setTitle(account: string, score: number): void {
    this.account.set(account);
    this.score.set(score);
  }

  setScore(score: number): void {
    this.score.set(score);
  }

  showMessage(value: string): void {
    this.message.set(value);
  }

  async loadAccount<T>(id: string): Promise<T | null> {
    if (!/^ACC-\d{3,6}$/.test(id)) return null;
    const request = ++this.requestId;
    this.destroyGraph();
    this.showMessage('Carregando grafo…');
    try {
      const data = await this.api.request<T>(`/api/accounts/${encodeURIComponent(id)}/workspace`);
      return request === this.requestId ? data : null;
    } catch (error) {
      if (request === this.requestId) this.showMessage(error instanceof Error ? error.message : String(error));
      return null;
    }
  }

  renderGraph(topology: unknown, options: GraphOptions): void {
    if (!this.container) return;
    this.message.set('');
    this.graphVisualization.renderGraph(this.container, topology as renderer.Topology, options);
  }

  fitGraph(): void {
    this.graphVisualization.fitGraph();
  }

  destroyGraph(): void {
    this.graphVisualization.destroyGraph();
  }

  disconnectGraph(): void {
    this.requestId++;
    this.destroyGraph();
    this.container = null;
    this.groupChanged = null;
    this.inspectorTabChanged = null;
    this.inspectorToggle = null;
    this.queueOpen = null;
    this.bridge = null;
  }

  buildTransactionEvidence(txs: any, accountId: any) {
    const nodes = new Set([accountId]);
    for (const tx of txs) {
      nodes.add(tx.src_account_id);
      nodes.add(tx.dst_account_id);
    }
    return {
      type: 'evidence',
      nodes: [...nodes],
      transactions: [...new Set(txs.map((tx: any) => tx.tx_id))],
    };
  }

  buildRetentionEvidence(workspace: any, cascade: any) {
    const accounts = new Set(
      cascade.layers.filter((layer: any) => layer.retained_amount > 0).map((layer: any) => layer.account_id),
    );
    const nodes = workspace.topology.nodes
      .filter((node: any) => accounts.has(node.account_id))
      .map((node: any) => node.account_id);
    const transactions = workspace.topology.edges
      .filter((edge: any) => accounts.has(edge.source) && accounts.has(edge.target))
      .flatMap((edge: any) => edge.tx_ids || []);
    return nodes.length ? { type: 'evidence', source: 'med-retention', nodes, transactions } : null;
  }

  findSignalEvidence(workspace: any, signal: any) {
    const transactions = workspace.concrete_facts.transactions;
    const id = workspace.account_id;
    if (signal.correlation_filter === 'disputed') return transactions.filter((tx: any) => tx.disputed);
    if (signal.correlation_filter === 'inbound') return transactions.filter((tx: any) => tx.dst_account_id === id);
    if (signal.correlation_filter === 'hops') return transactions.filter((tx: any) => tx.src_account_id === id);
    if (signal.correlation_filter === 'focus_account') return [];
    return transactions.filter((tx: any) => tx.src_account_id === id || tx.dst_account_id === id);
  }

  createGraphRenderer({ state, inspectAccount }: any) {
    const graph = this;
    function renderGraph() {
      if (!state.ws) return;
      graph.renderGraph(state.ws.topology, {
        focusId: state.current,
        selectedNodeId: state.selected,
        correlationFilter: state.graphFilter || null,
        groupCleanOrigins: graph.grouped(),
        dark: document.documentElement.getAttribute('data-theme') === 'dark',
        reset: !state.view,
        onInspect: (id: any) => inspectAccount(id),
        onOpen: (id: any) => graph.getBridge()?.open(id),
        onExpand: () => graph.setGroupOrigins(false),
      });
      state.view = { cytoscape: true };
    }

    return { renderGraph, fitGraphNodes: () => graph.fitGraph() };
  }
}
