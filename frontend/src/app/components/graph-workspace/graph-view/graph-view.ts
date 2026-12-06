import { AfterViewInit, Component, ViewEncapsulation, ElementRef, inject, viewChild } from '@angular/core';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph.ts';

@Component({
  selector: 'app-graph-view',
  standalone: true,
  template:
    '<div #canvas class="graph__canvas" id="graph-canvas" aria-label="Grafo de vínculos"></div>@if (graph.message()) { <div class="graph__message" role="status">{{ graph.message() }}</div> }',
  styleUrl: './graph-view.scss',
  encapsulation: ViewEncapsulation.None,
})
export class GraphViewComponent implements AfterViewInit {
  readonly graph = inject(ManageGraphService);
  private canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');

  ngAfterViewInit(): void {
    this.graph.mountGraph(this.canvas().nativeElement);
  }
}
