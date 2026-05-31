// ==========================================
// @poyb/web — Causal Store
// Reactive causal graph state for D3 visualization
// ==========================================

import { create } from 'zustand';
import type { CausalNode, CausalEdge } from '@poyb/shared';

interface CausalStoreState {
  nodes: CausalNode[];
  edges: CausalEdge[];
  totalNodes: number;
  totalEdges: number;

  setNodes: (nodes: CausalNode[]) => void;
  setEdges: (edges: CausalEdge[]) => void;
  addNodes: (nodes: CausalNode[]) => void;
  addEdges: (edges: CausalEdge[]) => void;
  reset: () => void;
}

export const useCausalStore = create<CausalStoreState>((set) => ({
  nodes: [],
  edges: [],
  totalNodes: 0,
  totalEdges: 0,

  setNodes: (nodes) => set({ nodes, totalNodes: nodes.length }),
  setEdges: (edges) => set({ edges, totalEdges: edges.length }),

  addNodes: (newNodes) =>
    set((s) => {
      const existingIds = new Set(s.nodes.map((n) => n.id));
      const unique = newNodes.filter((n) => !existingIds.has(n.id));
      const all = [...s.nodes, ...unique];
      return { nodes: all, totalNodes: all.length };
    }),

  addEdges: (newEdges) =>
    set((s) => {
      const existingIds = new Set(s.edges.map((e) => e.id));
      const unique = newEdges.filter((e) => !existingIds.has(e.id));
      const all = [...s.edges, ...unique];
      return { edges: all, totalEdges: all.length };
    }),

  reset: () => set({ nodes: [], edges: [], totalNodes: 0, totalEdges: 0 }),
}));
