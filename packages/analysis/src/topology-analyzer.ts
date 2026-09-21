import {
  DependencyLayer,
  LayeredDependencyGraph,
  StructuralObservation
} from '@watchware/contracts';
import { AnalysisFile } from './parser-interface.js';

export class TopologyAnalyzer {
  public analyzeTopology(
    layers: LayeredDependencyGraph[],
    files: AnalysisFile[]
  ): StructuralObservation {
    const cycles: { layer: DependencyLayer; cycleNodes: string[] }[] = [];
    const highFanInNodes: { nodeId: string; layer: DependencyLayer; fanInCount: number }[] = [];
    const highFanOutNodes: { nodeId: string; layer: DependencyLayer; fanOutCount: number }[] = [];
    const isolatedModules: string[] = [];
    const duplicatedDependenciesMap = new Map<string, Set<string>>();
    const centralInfrastructureComponents: string[] = [];
    const entryPoints: string[] = [];

    // Analyze cycles and degrees for each layer
    for (const graph of layers) {
      // 1. Tarjan's SCC Cycle Detection
      const layerCycles = this.findCycles(graph);
      for (const c of layerCycles) {
        cycles.push({ layer: graph.layer, cycleNodes: c });
      }

      // 2. Compute Fan-In & Fan-Out degrees
      const inDegree = new Map<string, number>();
      const outDegree = new Map<string, number>();

      for (const node of graph.nodes) {
        inDegree.set(node.id, 0);
        outDegree.set(node.id, 0);
      }

      for (const edge of graph.edges) {
        inDegree.set(edge.targetId, (inDegree.get(edge.targetId) || 0) + 1);
        outDegree.set(edge.sourceId, (outDegree.get(edge.sourceId) || 0) + 1);
      }

      for (const [nodeId, count] of inDegree.entries()) {
        if (count >= 3) {
          highFanInNodes.push({ nodeId, layer: graph.layer, fanInCount: count });
        }
        // Entry Points: Nodes with 0 in-degree in FILE layer or index/main files
        if (count === 0 && (nodeId.includes('main') || nodeId.includes('index') || nodeId.includes('app'))) {
          if (!entryPoints.includes(nodeId)) {
            entryPoints.push(nodeId);
          }
        }
      }

      for (const [nodeId, count] of outDegree.entries()) {
        if (count >= 5) {
          highFanOutNodes.push({ nodeId, layer: graph.layer, fanOutCount: count });
        }
      }

      // 3. Isolated Modules (0 in-degree and 0 out-degree)
      for (const node of graph.nodes) {
        if ((inDegree.get(node.id) || 0) === 0 && (outDegree.get(node.id) || 0) === 0) {
          if (graph.layer === 'MODULE' || graph.layer === 'FILE') {
            isolatedModules.push(node.id);
          }
        }
      }
    }

    // 4. Duplicate Dependencies across package.json files
    for (const f of files) {
      if (f.filePath.endsWith('package.json')) {
        try {
          const json = JSON.parse(f.content);
          const allDeps = { ...json.dependencies, ...json.devDependencies };
          for (const [name, ver] of Object.entries(allDeps)) {
            const versions = duplicatedDependenciesMap.get(name) || new Set();
            versions.add(String(ver));
            duplicatedDependenciesMap.set(name, versions);
          }
        } catch {
          // Ignore parse errors safely
        }
      }
    }

    const duplicatedDependencies = Array.from(duplicatedDependenciesMap.entries())
      .filter(([_, versions]) => versions.size > 1)
      .map(([packageName, versions]) => ({
        packageName,
        versions: Array.from(versions)
      }));

    // 5. Central Infrastructure Components
    const infraGraph = layers.find((l) => l.layer === 'INFRASTRUCTURE');
    if (infraGraph) {
      for (const node of infraGraph.nodes) {
        centralInfrastructureComponents.push(node.id);
      }
    }

    return {
      cycles,
      highFanInNodes,
      highFanOutNodes,
      isolatedModules,
      duplicatedDependencies,
      centralInfrastructureComponents,
      entryPoints
    };
  }

  // Tarjan's Strongly Connected Components algorithm for cycle detection
  private findCycles(graph: LayeredDependencyGraph): string[][] {
    const adj = new Map<string, string[]>();
    for (const node of graph.nodes) {
      adj.set(node.id, []);
    }
    for (const edge of graph.edges) {
      if (adj.has(edge.sourceId)) {
        adj.get(edge.sourceId)!.push(edge.targetId);
      }
    }

    let index = 0;
    const stack: string[] = [];
    const indices = new Map<string, number>();
    const lowlink = new Map<string, number>();
    const onStack = new Set<string>();
    const sccs: string[][] = [];

    const strongConnect = (v: string) => {
      indices.set(v, index);
      lowlink.set(v, index);
      index++;
      stack.push(v);
      onStack.add(v);

      const neighbors = adj.get(v) || [];
      for (const w of neighbors) {
        if (!indices.has(w)) {
          strongConnect(w);
          lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!));
        } else if (onStack.has(w)) {
          lowlink.set(v, Math.min(lowlink.get(v)!, indices.get(w)!));
        }
      }

      if (lowlink.get(v) === indices.get(v)) {
        const scc: string[] = [];
        let w: string;
        do {
          w = stack.pop()!;
          onStack.delete(w);
          scc.push(w);
        } while (w !== v);

        // A cycle is an SCC with more than 1 node, or a self-loop
        if (scc.length > 1 || (neighbors.includes(v) && scc.length === 1)) {
          sccs.push(scc);
        }
      }
    };

    for (const node of graph.nodes) {
      if (!indices.has(node.id)) {
        strongConnect(node.id);
      }
    }

    return sccs;
  }
}
