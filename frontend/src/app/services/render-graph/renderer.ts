import cytoscape from 'cytoscape';
import type { Core, ElementDefinition, Position } from 'cytoscape';

export interface CorrelationFilter {
  type: string;
  nodes?: string[];
  transactions?: string[];
  value?: string;
  src?: string;
  dst?: string;
}
export interface GraphNode {
  account_id: string;
  layer: number;
  risk_kind: string;
  disputes_opened: number;
  disputes_received: number;
  cascade_retained: number;
  retained_24h: number;
  inbound_24h: number;
  outbound_24h: number;
  cascade_received: number;
  age_days: number;
  institution_code: string;
  institution_name: string;
  holder: string;
  is_group?: boolean;
  member_count?: number;
}
export interface GraphEdge {
  source: string;
  target: string;
  tx_ids: string[];
  hop_level: number;
  disputed_count: number;
  total_amount: number;
  tx_count: number;
}
export interface Topology {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
export interface GraphOptions {
  focusId: string;
  selectedNodeId: string | null;
  correlationFilter: CorrelationFilter | null;
  groupCleanOrigins: boolean;
  dark: boolean;
  reset: boolean;
  onInspect: (id: string) => void;
  onOpen: (id: string) => void;
  onExpand: () => void;
}

function nodeMatchesFilter(node: GraphNode, filter: CorrelationFilter | null, focusId: string) {
  if (!filter || filter.type === 'all') return true;
  if (filter.type === 'evidence') return !!filter.nodes?.includes(node.account_id);
  if (filter.type === 'account') return node.account_id === filter.value || node.account_id === focusId;
  if (filter.type === 'inbound') return node.layer <= 0;
  if (filter.type === 'hops') return node.layer >= 0;
  if (filter.type === 'disputed') {
    return node.disputes_opened > 0 || node.disputes_received > 0 || node.account_id === focusId;
  }
  if (filter.type === 'retained') {
    return node.cascade_retained > 0 || (node.account_id === focusId && node.retained_24h > 0);
  }
  if (filter.type === 'focus_account') return node.account_id === focusId;
  if (filter.type === 'tx') {
    return node.account_id === filter.src || node.account_id === filter.dst;
  }
  return true;
}

function edgeMatchesFilter(edge: GraphEdge, filter: CorrelationFilter | null) {
  if (!filter || filter.type === 'all') return true;
  if (filter.type === 'evidence') return (edge.tx_ids || []).some((id) => filter.transactions?.includes(id));
  if (filter.type === 'account') return edge.source === filter.value || edge.target === filter.value;
  if (filter.type === 'inbound') return edge.hop_level < 0;
  if (filter.type === 'hops') return edge.hop_level > 0;
  if (filter.type === 'disputed') return edge.disputed_count > 0;
  if (filter.type === 'retained') return edge.hop_level > 0;
  if (filter.type === 'focus_account') return edge.hop_level === -1 || edge.hop_level === 1;
  if (filter.type === 'tx') return !!filter.value && (edge.tx_ids || []).includes(filter.value);
  return true;
}

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});
const TITLES: Record<number, string> = {
  '-2': 'Origem Inicial (-2 Saltos)',
  '-1': 'Origens Diretas (Fan-In)',
  '0': 'Conta em Foco',
  '1': '1º Salto',
  '2': '2º Salto',
  '3': '3º Salto',
};
let instance: Core | null = null;
let lastViewport: { zoom: number; pan: Position } | null = null;

function destroy() {
  if (instance) {
    lastViewport = { zoom: instance.zoom(), pan: instance.pan() };
    instance.destroy();
    instance = null;
  }
}

function fit() {
  if (instance && instance.nodes().length) {
    instance.resize();
    instance.fit(instance.nodes('[kind = "account"]'), 30);
  }
}

function prepare(topology: Topology, options: Pick<GraphOptions, 'selectedNodeId' | 'groupCleanOrigins'>) {
  const nodes = topology.nodes || [];
  const groups = new Map<string, string>();
  const displayed: GraphNode[] = [];
  for (const layer of [-2, -1]) {
    const layerNodes = nodes.filter((node) => node.layer === layer);
    const clean = layerNodes.filter(
      (node) =>
        node.risk_kind === 'origin' &&
        !node.disputes_opened &&
        !node.disputes_received &&
        node.account_id !== options.selectedNodeId,
    );
    if (options.groupCleanOrigins && layerNodes.length > 6 && clean.length >= 3) {
      displayed.push(...layerNodes.filter((node) => !clean.includes(node)));
      const id = `GRP:${layer}`;
      clean.forEach((node) => groups.set(node.account_id, id));
      const institutions = new Set(clean.map((node) => node.institution_code)).size;
      displayed.push({
        account_id: id,
        is_group: true,
        layer,
        risk_kind: 'origin_group',
        member_count: clean.length,
        holder: `${clean.length} remetentes sem MED`,
        institution_name: `${institutions} instituições`,
        outbound_24h: clean.reduce((sum, node) => sum + node.outbound_24h, 0),
        age_days: 0,
        disputes_opened: 0,
        disputes_received: 0,
        cascade_retained: 0,
        retained_24h: 0,
        inbound_24h: 0,
        cascade_received: 0,
        institution_code: '',
      });
    } else displayed.push(...layerNodes);
  }
  displayed.push(...nodes.filter((node) => node.layer >= 0));
  const aggregated = new Map<string, GraphEdge>();
  for (const edge of topology.edges || []) {
    const source = groups.get(edge.source) || edge.source;
    const target = groups.get(edge.target) || edge.target;
    const key = `${source}->${target}`;
    if (!aggregated.has(key))
      aggregated.set(key, {
        ...edge,
        source,
        target,
        tx_ids: [...(edge.tx_ids || [])],
      });
    else {
      const existing = aggregated.get(key)!;
      existing.total_amount += edge.total_amount;
      existing.tx_count += edge.tx_count;
      existing.disputed_count += edge.disputed_count;
      existing.tx_ids.push(...(edge.tx_ids || []));
    }
  }
  return { nodes: displayed, edges: [...aggregated.values()] };
}

function renderInto(container: HTMLElement, topology: Topology, options: GraphOptions) {
  destroy();
  const { nodes, edges } = prepare(topology, options);
  container.replaceChildren();
  if (!nodes.length) {
    container.textContent = 'Sem vínculos transacionais nas últimas 24 horas.';
    container.classList.add('graph__empty');
    return;
  }
  const layers = [...new Set(nodes.map((node) => node.layer))].sort((a, b) => a - b);
  const maxRows = Math.max(...layers.map((layer) => nodes.filter((node) => node.layer === layer).length));
  const nodeById = new Map(nodes.map((node) => [node.account_id, node]));
  const elements: ElementDefinition[] = [];
  layers.forEach((layer, column) => {
    const inLayer = nodes.filter((node) => node.layer === layer);
    const start = (maxRows - inLayer.length) * 50;
    elements.push({
      data: {
        id: `layer:${layer}`,
        kind: 'heading',
        label: TITLES[layer] || `Salto ${layer}`,
      },
      position: { x: column * 310, y: -65 },
    });
    inLayer.forEach((node, row) => {
      const focus = node.account_id === options.focusId;
      const selected = node.account_id === options.selectedNodeId;
      const matched = node.is_group
        ? !options.correlationFilter || ['all', 'inbound'].includes(options.correlationFilter.type)
        : nodeMatchesFilter(node, options.correlationFilter, options.focusId);
      const risk = ['focus_high', 'mule_recent', 'victim_disputed', 'suspicious_origin'].includes(node.risk_kind);
      const color = risk
        ? '#dc2626'
        : ['focus_mid', 'mule_mid'].includes(node.risk_kind)
          ? '#d97706'
          : ['established', 'origin_group'].includes(node.risk_kind)
            ? '#64748b'
            : node.risk_kind === 'focus_low'
              ? '#059669'
              : '#3b82f6';
      const badge = node.is_group
        ? 'Expandir'
        : node.disputes_opened
          ? 'MED'
          : node.disputes_received
            ? `${node.disputes_received} MED`
            : `${node.age_days} dias`;
      const base = focus ? node.inbound_24h : node.cascade_received;
      const retained = focus ? node.retained_24h : node.cascade_retained;
      const summary = node.is_group
        ? `${node.institution_name} · ${BRL.format(node.outbound_24h || 0)}`
        : base > 0
          ? `Retém ${BRL.format(retained || 0)} (${Math.min(100, Math.round((100 * (retained || 0)) / base))}%)`
          : node.institution_name;
      const label = `${node.is_group ? `${node.member_count} origens` : node.account_id}  ·  ${badge}\n${node.holder || ''}\n${summary || ''}`;
      elements.push({
        data: {
          id: node.account_id,
          kind: 'account',
          label,
          color,
          selected,
          focus,
          group: !!node.is_group,
          dimmed: !!options.correlationFilter && !matched,
        },
        position: { x: column * 310, y: start + row * 100 },
      });
    });
  });
  edges.forEach((edge, index) => {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) return;
    const source = nodeById.get(edge.source)!,
      target = nodeById.get(edge.target)!;
    const risk =
      edge.disputed_count > 0 ||
      (edge.hop_level > 0 && target.age_days < 30) ||
      source.risk_kind === 'suspicious_origin';
    const color = risk ? '#dc2626' : edge.hop_level > 0 && target.age_days >= 90 ? '#64748b' : '#3b82f6';
    const label = `${BRL.format(edge.total_amount)}${edge.tx_count > 1 ? ` (${edge.tx_count}x)` : ''}`;
    elements.push({
      data: {
        id: `edge:${index}`,
        source: edge.source,
        target: edge.target,
        label,
        color,
        width: Math.min(5.2, Math.max(1.6, Math.log10(Math.max(50, edge.total_amount)) * 1.1)),
        dimmed: !!options.correlationFilter && !edgeMatchesFilter(edge, options.correlationFilter),
        targetAccount: edge.target === options.focusId ? edge.source : edge.target,
      },
    });
  });
  const dark = !!options.dark;
  instance = cytoscape({
    container,
    elements,
    layout: { name: 'preset', fit: false },
    minZoom: 0.15,
    maxZoom: 4,
    wheelSensitivity: 0.2,
    style: [
      {
        selector: 'node[kind = "account"]',
        style: {
          shape: 'round-rectangle',
          width: 204,
          height: 74,
          'background-color': dark ? '#162032' : '#fff',
          'border-width': 2,
          'border-color': 'data(color)',
          label: 'data(label)',
          color: dark ? '#f1f5f9' : '#0f172a',
          'font-size': 11,
          'font-family': 'sans-serif',
          'text-wrap': 'wrap',
          'text-max-width': '185px',
          'text-valign': 'center',
          'text-halign': 'center',
        },
      },
      {
        selector: 'node[kind = "heading"]',
        style: {
          shape: 'round-rectangle',
          width: 204,
          height: 24,
          'background-color': dark ? '#1e293b' : '#e2e8f0',
          label: 'data(label)',
          color: dark ? '#e2e8f0' : '#475569',
          'font-size': 11,
          'font-weight': 'bold',
          'text-valign': 'center',
          'text-halign': 'center',
          events: 'no',
        },
      },
      {
        selector: 'node[?selected]',
        style: { 'border-width': 4, 'border-color': '#2563eb' },
      },
      {
        selector: 'edge',
        style: {
          'curve-style': 'bezier',
          'line-color': 'data(color)',
          'target-arrow-color': 'data(color)',
          'target-arrow-shape': 'triangle',
          width: 'data(width)',
          label: 'data(label)',
          'font-size': 10,
          color: 'data(color)',
          'text-background-color': dark ? '#162032' : '#fff',
          'text-background-opacity': 0.9,
          'text-background-padding': '3px',
          'text-rotation': 'none',
        },
      },
      { selector: '[?dimmed]', style: { opacity: 0.18 } },
    ],
  });
  instance.nodes().ungrabify();
  instance.on('tap', 'node[kind = "account"]', (event) => {
    const data = event.target.data();
    if (data.group) options.onExpand();
    else options.onInspect(data.id);
  });
  instance.on('cxttap', 'node[kind = "account"]', (event) => {
    const data = event.target.data();
    if (!data.group) options.onOpen(data.id);
  });
  instance.on('tap', 'edge', (event) => {
    const id = event.target.data('targetAccount');
    if (id && !id.startsWith('GRP:')) options.onInspect(id);
    else options.onExpand();
  });
  if (!options.reset && lastViewport) {
    instance.zoom(lastViewport.zoom);
    instance.pan(lastViewport.pan);
  } else instance.fit(instance.nodes('[kind = "account"]'), 30);
}

export { renderInto, fit, destroy, prepare, nodeMatchesFilter, edgeMatchesFilter };
