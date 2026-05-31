// ==========================================
// @poyb/engine — CausalGraphEngine (Phase 2)
// Build & maintain the causal graph from AI output
// ==========================================

import type { CausalNode, CausalEdge, CausalGraph, CausalDelta } from '@poyb/shared';
import { generateId } from '@poyb/shared';

export class CausalGraphEngine {
  private graph: CausalGraph = {
    nodes: new Map(),
    edges: new Map(),
    metadata: { totalNodes: 0, totalEdges: 0, lastUpdated: 0, turnRange: { start: 0, end: 0 } },
  };

  get state(): CausalGraph {
    return this.graph;
  }

  /** Add nodes and edges from a [CAUSAL] delta. */
  applyDelta(delta: CausalDelta, turn: number): void {
    for (const nodeData of delta.nodes) {
      const node: CausalNode = {
        id: nodeData.id || generateId('causal'),
        turn,
        type: nodeData.type,
        label: nodeData.label,
        description: nodeData.label,
        importance: 0.5,
      };
      this.graph.nodes.set(node.id, node);
      this.graph.metadata.totalNodes++;
    }

    for (const edgeData of delta.edges) {
      const edge: CausalEdge = {
        id: generateId('edge'),
        sourceId: edgeData.source,
        targetId: edgeData.target,
        relationship: edgeData.relationship,
        strength: edgeData.strength,
        description: '',
        turnCreated: turn,
      };
      this.graph.edges.set(edge.id, edge);
      this.graph.metadata.totalEdges++;
    }

    this.graph.metadata.lastUpdated = Date.now();
    this.graph.metadata.turnRange.end = turn;
  }

  /** Get serializable representation for save files. */
  toJSON(): { nodes: CausalNode[]; edges: CausalEdge[] } {
    return {
      nodes: Array.from(this.graph.nodes.values()),
      edges: Array.from(this.graph.edges.values()),
    };
  }

  reset(): void {
    this.graph = {
      nodes: new Map(),
      edges: new Map(),
      metadata: { totalNodes: 0, totalEdges: 0, lastUpdated: 0, turnRange: { start: 0, end: 0 } },
    };
  }
}
