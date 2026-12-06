import {
  Component,
  ViewEncapsulation,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderMarkdown } from './watson-markdown.ts';
import { RequestConsoleApiService } from '../../services/request-console-api/request-console-api.ts';
import { ManageGraphService } from '../../services/manage-graph/manage-graph.ts';
import type { GraphBridge } from '../../services/manage-graph/manage-graph.ts';

interface ChatMessage {
  role: 'user' | 'agent';
  html: SafeHtml;
  options?: { account_id: string; holder: string; score: number | null }[];
}
interface ChatResponse {
  action?: 'chat' | 'navigate';
  detail?: string;
  text?: string;
  thread_id?: string;
  accounts?: string[];
  account_id?: string;
  message?: string;
  options?: { account_id: string; holder: string; score: number | null }[];
}

@Component({
  selector: 'app-safeone-chatbot',
  standalone: true,
  templateUrl: './safeone-chatbot.html',
  styleUrl: './safeone-chatbot.scss',
  encapsulation: ViewEncapsulation.None,
})
export class SafeOneChatbotComponent {
  private sanitizer = inject(DomSanitizer);
  private api = inject(RequestConsoleApiService);
  private graphService = inject(ManageGraphService);
  private destroy = inject(DestroyRef);
  private panel = viewChild<ElementRef<HTMLElement>>('panel');
  private input = viewChild<ElementRef<HTMLTextAreaElement>>('input');
  private list = viewChild<ElementRef<HTMLElement>>('list');
  private threadId: string | null = null;
  private configured: boolean | null = null;
  private drag: { id: number; x: number; y: number } | null = null;
  private panelOffset = { x: 0, y: 0 };
  private panelAnimation: Animation | null = null;
  readonly open = signal(false);
  readonly busy = signal(false);
  readonly target = signal<string | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly number = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  });

  constructor() {
    const listener = () => this.updateTarget();

    this.destroy.onDestroy(this.graphService.onAccountChange(listener));
  }

  private graph(): GraphBridge | undefined {
    return this.graphService.getBridge() ?? undefined;
  }

  private html(text: string): SafeHtml {
    // renderMarkdown escapes all input before adding its fixed markup and account buttons.
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdown(text));
  }

  private add(role: ChatMessage['role'], text: string, options?: ChatMessage['options']): void {
    this.messages.update((items) => [...items, { role, html: this.html(text), options }]);
    setTimeout(() => {
      const list = this.list()?.nativeElement;
      if (list) list.scrollTop = list.scrollHeight;
    });
  }

  private request<T>(path: string, body?: unknown): Promise<T> {
    return body === undefined ? this.api.request<T>(path) : this.api.post<T>(path, body);
  }

  private updateTarget(): void {
    this.target.set(this.graph()?.selected() || this.graph()?.current() || null);
  }

  async toggle(): Promise<void> {
    if (this.open()) {
      this.open.set(false);
      return;
    }
    this.open.set(true);
    this.updateTarget();
    if (this.configured === null) {
      try {
        this.configured = (await this.request<{ configured: boolean }>('/api/watson/status')).configured;
      } catch {
        this.configured = false;
      }
      if (!this.configured)
        this.add(
          'agent',
          'SafeOne AI ainda não configurado. Defina WXO_API_KEY em console/.env e reinicie o servidor.',
        );
      else if (!this.messages().length)
        this.add('agent', 'Olá! Pergunte sobre a conta aberta no grafo ou use os atalhos acima.');
    }
    this.input()?.nativeElement.focus();
  }

  close(): void {
    this.open.set(false);
  }

  submit(value: string): void {
    if (!value.trim() || this.busy()) return;
    const element = this.input()?.nativeElement;
    if (element) element.value = '';
    void this.send(value);
  }

  keydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submit(this.input()?.nativeElement.value || '');
    }
  }

  quick(action: 'investigate' | 'trail' | 'hypotheses'): void {
    const id = this.target();
    if (!id) return;
    const prompts = {
      investigate: `Investigue a conta ${id}.`,
      trail: `Para onde foi o dinheiro da conta ${id}?`,
      hypotheses: `Para a conta ${id}, quais hipóteses alternativas legítimas poderiam explicar esse padrão (por exemplo aluguel dividido, comércio, folha de pagamento, vaquinha)? Para cada uma, diga qual dado do rastro a apoia ou enfraquece e o que o analista deveria verificar. Não registre nenhuma decisão.`,
    };
    void this.send(prompts[action]);
  }

  search(): void {
    const input = this.input()?.nativeElement;
    if (input) {
      input.value = 'Quais contas ';
      input.focus();
    }
  }

  async recalibrate(wasFraud: boolean): Promise<void> {
    const id = this.target();
    if (!id) return;
    const result = await this.send(
      `Registre que a conta ${id} era ${wasFraud ? 'fraude' : 'legítima (falso positivo)'} e mostre os pesos antes e depois.`,
    );
    if (!result) return;
    this.busy.set(true);
    try {
      let analyst = '';
      try {
        analyst = localStorage.getItem('safeone.analyst_name') || '';
      } catch {
        /* optional */
      }
      const feedback = await this.request<{
        score_before?: number;
        score_after_learning?: number;
        weight_changes?: Record<string, { before: number; after: number }>;
      }>(`/api/accounts/${encodeURIComponent(id)}/feedback`, {
        was_fraud: wasFraud,
        analyst_name: analyst,
        comment: 'Recalibrado pelo SafeOne AI',
      });
      const changes = Object.entries(feedback.weight_changes || {})
        .map(([name, change]) => `${name}: ${this.number.format(change.before)} → ${this.number.format(change.after)}`)
        .join(' · ');
      this.add(
        'agent',
        `Pesos aplicados no console${feedback.score_before != null && feedback.score_after_learning != null ? ` · score ${this.number.format(feedback.score_before)} → ${this.number.format(feedback.score_after_learning)}` : ''}${changes ? `\n${changes}` : ''}`,
      );
      await this.graph()?.refresh();
    } catch (error) {
      this.add('agent', `Não foi possível aplicar os pesos: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      this.busy.set(false);
    }
  }

  async send(text: string): Promise<ChatResponse | null> {
    const message = text.trim();
    if (!message || this.busy()) return null;
    this.add('user', message);
    this.busy.set(true);
    try {
      const result = await this.request<ChatResponse>('/api/watson/message', {
        message,
        thread_id: this.threadId,
        focus_account: this.graph()?.current() || null,
        selected_account: this.graph()?.selected() || null,
      });
      if (result.action === 'navigate') {
        if (result.account_id) {
          await this.graph()?.open(result.account_id);
          this.add('agent', `Abrindo o grafo da conta ${result.account_id}.`);
        } else this.add('agent', result.message || 'Não encontrei um caso correspondente.', result.options);
        return result;
      }
      this.threadId = result.thread_id || this.threadId;
      this.add('agent', result.text || '');
      const ids = (result.accounts || []).filter((id) => this.graph()?.hasNode(id));
      if (ids.length) this.graph()?.highlight(ids);
      return result;
    } catch (error) {
      this.add('agent', error instanceof Error ? error.message : String(error));
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  openAccount(id: string): void {
    if (this.graph()?.hasNode(id)) this.graph()?.inspect(id);
    else void this.graph()?.open(id);
  }

  clearHighlight(): void {
    this.graph()?.clearHighlight();
  }

  messageClick(event: MouseEvent): void {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-watson-acc]');
    if (button?.dataset['watsonAcc']) this.openAccount(button.dataset['watsonAcc']);
  }

  startDrag(event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary || (event.target as HTMLElement).closest('button')) return;
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    this.drag = {
      id: event.pointerId,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  moveDrag(event: PointerEvent): void {
    if (this.drag?.id === event.pointerId) this.movePanel(event.clientX - this.drag.x, event.clientY - this.drag.y);
  }

  endDrag(event: PointerEvent): void {
    if (this.drag?.id === event.pointerId) this.drag = null;
  }

  @HostListener('window:resize') onResize(): void {
    const panel = this.panel()?.nativeElement;
    if (this.open() && panel && this.panelAnimation) {
      const rect = panel.getBoundingClientRect();
      this.movePanel(rect.left, rect.top);
    }
  }

  private movePanel(left: number, top: number): void {
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const x = Math.max(0, Math.min(left, window.innerWidth - rect.width));
    const y = Math.max(0, Math.min(top, window.innerHeight - rect.height));
    const offset = {
      x: this.panelOffset.x + x - rect.left,
      y: this.panelOffset.y + y - rect.top,
    };
    this.panelAnimation?.cancel();
    this.panelOffset = offset;
    this.panelAnimation = panel.animate(
      { transform: `translate(${offset.x}px, ${offset.y}px)` },
      { duration: 1, fill: 'forwards' },
    );
    this.panelAnimation.finish();
  }
}
