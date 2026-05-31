// ==========================================
// @poyb/web — CausalGraph
// D3 force-directed graph visualization of world cause-effect chains
// ==========================================

import { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import type { CausalNode, CausalEdge } from '@poyb/shared';

interface CausalGraphProps {
  nodes: CausalNode[];
  edges: CausalEdge[];
}

// Node type → color mapping
const NODE_COLORS: Record<string, string> = {
  player_action: '#00f0ff',
  player_decision: '#00b8d4',
  npc_action: '#d4af37',
  world_event: '#ff6b6b',
  state_change: '#8866dd',
  environmental: '#44cc88',
  reverse_flow: '#ff44ff',
};

const NODE_RADIUS = 18;
const EDGE_COLOR = '#333';

export function CausalGraph({ nodes, edges }: CausalGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<any, any> | null>(null);

  const render = useCallback(() => {
    const svg = d3.select(svgRef.current);
    if (!svgRef.current || nodes.length === 0) return;

    const width = svgRef.current.clientWidth || 800;
    const height = svgRef.current.clientHeight || 600;

    svg.selectAll('*').remove();

    // Build graph data
    const graphNodes = nodes.map((n) => ({ ...n, x: undefined, y: undefined }));
    const graphEdges = edges.map((e) => ({
      ...e,
      source: e.sourceId,
      target: e.targetId,
    }));

    // Zoom behavior
    const g = svg.append('g');
    svg.call(
      d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.3, 3])
        .on('zoom', (event) => {
          g.attr('transform', event.transform);
        }),
    );

    // Arrow markers
    const defs = g.append('defs');
    defs
      .append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', NODE_RADIUS + 10)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', EDGE_COLOR);

    // Draw edges
    const link = g
      .append('g')
      .selectAll('line')
      .data(graphEdges)
      .join('line')
      .attr('stroke', EDGE_COLOR)
      .attr('stroke-width', (d) => Math.max(1, (d.strength || 0.5) * 3))
      .attr('stroke-opacity', 0.5)
      .attr('marker-end', 'url(#arrow)');

    // Draw nodes
    const node = g
      .append('g')
      .selectAll('g')
      .data(graphNodes)
      .join('g')
      .attr('cursor', 'pointer')
      .call(
        d3.drag<any, any>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }),
      );

    // Node circles
    node
      .append('circle')
      .attr('r', NODE_RADIUS)
      .attr('fill', (d: any) => NODE_COLORS[d.type] || '#666')
      .attr('stroke', '#1a1a1a')
      .attr('stroke-width', 2);

    // Node labels
    node
      .append('text')
      .text((d: any) => d.label.length > 8 ? d.label.slice(0, 8) + '...' : d.label)
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('fill', '#fff')
      .attr('font-size', '9px')
      .attr('font-family', 'Noto Sans SC, sans-serif');

    // Tooltips
    node.append('title').text((d: any) => `${d.label}\n${d.description || ''}\n回合 #${d.turn}`);

    // Force simulation
    const simulation = d3
      .forceSimulation(graphNodes)
      .force(
        'link',
        d3
          .forceLink(graphEdges)
          .id((d: any) => d.id)
          .distance(120),
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(NODE_RADIUS + 4));

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    simulationRef.current = simulation;
  }, [nodes, edges]);

  useEffect(() => {
    render();
    return () => {
      if (simulationRef.current) simulationRef.current.stop();
    };
  }, [render]);

  // Resize handler
  useEffect(() => {
    const handleResize = () => render();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [render]);

  if (nodes.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center text-[var(--color-text-muted)] font-serif">
        <div className="text-center">
          <p className="text-2xl mb-4">🔗</p>
          <p>因果图谱尚未形成</p>
          <p className="text-xs mt-2">每次行动都会在世界中留下因果痕迹</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Legend */}
      <div className="flex gap-4 flex-wrap mb-3 px-4 py-2 bg-[rgba(0,0,0,0.3)] rounded">
        <span className="text-xs text-[var(--color-text-muted)] tracking-wider">图例：</span>
        {Object.entries(NODE_COLORS).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5 text-[0.65em] text-[#999]">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span>
              {type === 'player_action' && '玩家行动'}
              {type === 'player_decision' && '玩家抉择'}
              {type === 'npc_action' && 'NPC行动'}
              {type === 'world_event' && '世界事件'}
              {type === 'state_change' && '状态变更'}
              {type === 'environmental' && '环境变化'}
              {type === 'reverse_flow' && '逆流'}
            </span>
          </div>
        ))}
      </div>

      {/* Graph Canvas (SVG) */}
      <svg ref={svgRef} className="flex-1 w-full rounded-lg bg-[rgba(0,0,0,0.2)] border border-[#1a1a1a]" />

      <div className="text-center text-[0.65em] text-[#555] mt-2">
        🖱 拖拽节点 · 滚轮缩放 · 共 {nodes.length} 节点 {edges.length} 条因果链
      </div>
    </div>
  );
}
