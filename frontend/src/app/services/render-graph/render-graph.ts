import { Injectable } from '@angular/core';
import * as renderer from './renderer';

@Injectable({ providedIn: 'root' })
export class RenderGraphService {
  renderGraph(container: HTMLElement, topology: renderer.Topology, options: renderer.GraphOptions): void {
    renderer.renderInto(container, topology, options);
  }

  fitGraph(): void {
    renderer.fit();
  }

  destroyGraph(): void {
    renderer.destroy();
  }
}
