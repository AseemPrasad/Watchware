import { CanonicalSceneVisualNode as SceneVisualNode } from '@watchware/contracts';

export interface ClusterBoundingBox {
  clusterId: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  nodeIds: string[];
}

export interface ClusteredLayoutResult {
  clusters: ClusterBoundingBox[];
  positionedNodes: SceneVisualNode[];
}

export class HierarchicalLayoutClusterer {
  private readonly PADDING = 24;
  private readonly CLUSTER_MARGIN = 40;

  /**
   * Partitions scene visual nodes by their package/module domain and computes
   * deterministic bounding boxes and compound cluster hulls.
   */
  public clusterNodes(nodes: SceneVisualNode[]): ClusteredLayoutResult {
    const clusterMap = new Map<string, SceneVisualNode[]>();

    for (const node of nodes) {
      // Group by node's module/package tag or fallback to prefix before '/' or default
      const clusterId = this.inferClusterId(node);
      if (!clusterMap.has(clusterId)) {
        clusterMap.set(clusterId, []);
      }
      clusterMap.get(clusterId)!.push(node);
    }

    const clusters: ClusterBoundingBox[] = [];
    const positionedNodes: SceneVisualNode[] = [];
    let currentClusterX = 20;

    for (const [clusterId, clusterNodes] of clusterMap.entries()) {
      let clusterY = 40;
      let maxWidth = 200;

      const updatedClusterNodes: SceneVisualNode[] = [];

      for (let i = 0; i < clusterNodes.length; i++) {
        const node = clusterNodes[i];
        const w = node.position.width || 180;
        const h = node.position.height || 60;
        maxWidth = Math.max(maxWidth, w + this.PADDING * 2);

        const positioned: SceneVisualNode = {
          ...node,
          position: {
            ...node.position,
            x: currentClusterX + this.PADDING,
            y: clusterY + this.PADDING
          }
        };

        updatedClusterNodes.push(positioned);
        positionedNodes.push(positioned);
        clusterY += h + 20;
      }

      const clusterHeight = clusterY + this.PADDING;

      clusters.push({
        clusterId,
        name: this.formatClusterName(clusterId),
        x: currentClusterX,
        y: 20,
        width: maxWidth,
        height: clusterHeight,
        nodeIds: clusterNodes.map(n => n.id)
      });

      currentClusterX += maxWidth + this.CLUSTER_MARGIN;
    }

    return { clusters, positionedNodes };
  }

  private inferClusterId(node: SceneVisualNode): string {
    const label = node.label || node.id;
    if (label.includes('/')) {
      return label.split('/')[0];
    }
    if (label.includes('.')) {
      return label.split('.')[0];
    }
    if (node.type === 'DATABASE_TABLE') return 'Database';
    return 'CoreServices';
  }

  private formatClusterName(clusterId: string): string {
    return clusterId.charAt(0).toUpperCase() + clusterId.slice(1) + ' Module';
  }
}
