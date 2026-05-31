// ==========================================
// @poyb/web — WorldMap
// Canvas-based progressive world map with fog-of-war
// ==========================================

import { useRef, useEffect, useCallback } from 'react';
import type { MapState } from '@poyb/shared';

// Terrain → color mapping
const TERRAIN_COLORS: Record<string, string> = {
  unknown: '#0a0a0a',
  water: '#1a3a5c',
  underground: '#2a1a0a',
  ruins: '#4a3a2a',
  industrial: '#3a3a4a',
  habitat: '#2a4a2a',
  void: '#0a0a0a',
  forest: '#1a3a1a',
  wasteland: '#4a4a3a',
};

const FOG_COLOR = 'rgba(0,0,0,0.85)';
const PLAYER_COLOR = '#00f0ff';
const MARKER_COLOR = '#d4af37';

interface WorldMapProps {
  map: MapState;
}

export function WorldMap({ map }: WorldMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || map.tiles.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const tileW = rect.width / map.width;
    const tileH = rect.height / map.height;
    const tileSize = Math.min(tileW, tileH);

    const offsetX = (rect.width - tileSize * map.width) / 2;
    const offsetY = (rect.height - tileSize * map.height) / 2;

    // Draw tiles
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tile = map.tiles[y]?.[x];
        if (!tile) continue;

        const px = offsetX + x * tileSize;
        const py = offsetY + y * tileSize;

        if (tile.discovered) {
          // Draw terrain
          ctx.fillStyle = TERRAIN_COLORS[tile.terrain] || '#1a1a1a';
          ctx.fillRect(px, py, tileSize, tileSize);

          // Border
          ctx.strokeStyle = 'rgba(255,255,255,0.05)';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(px, py, tileSize, tileSize);

          // Location marker
          if (tile.locationId) {
            ctx.fillStyle = MARKER_COLOR;
            ctx.font = `${tileSize * 0.6}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('📍', px + tileSize / 2, py + tileSize / 2);
          }
        } else {
          // Fog of war
          ctx.fillStyle = FOG_COLOR;
          ctx.fillRect(px, py, tileSize, tileSize);
        }
      }
    }

    // Draw player position
    const px = offsetX + map.playerPosition.x * tileSize + tileSize / 2;
    const py = offsetY + map.playerPosition.y * tileSize + tileSize / 2;

    // Player glow
    ctx.beginPath();
    ctx.arc(px, py, tileSize * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,240,255,0.2)';
    ctx.fill();

    // Player dot
    ctx.beginPath();
    ctx.arc(px, py, tileSize * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = PLAYER_COLOR;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw location markers for discovered locations
    for (const marker of map.locationMarkers) {
      if (!marker.discovered) continue;
      const mx = offsetX + marker.position.x * tileSize + tileSize / 2;
      const my = offsetY + marker.position.y * tileSize;

      ctx.fillStyle = MARKER_COLOR;
      ctx.font = `${Math.max(10, tileSize * 0.35)}px 'Noto Sans SC', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(marker.name, mx, my);
    }
  }, [map]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  if (map.tiles.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center text-[var(--color-text-muted)] font-serif">
        <div className="text-center">
          <p className="text-2xl mb-4">🗺️</p>
          <p>世界地图尚未生成</p>
          <p className="text-xs mt-2">进入游戏探索后，地图将逐渐展现</p>
        </div>
      </div>
    );
  }

  const discoveredCount = map.discoveredRegion.length;
  const totalCount = map.width * map.height;
  const exploredPercent = Math.round((discoveredCount / totalCount) * 100);

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex justify-between items-center mb-3 px-4 py-2 bg-[rgba(0,0,0,0.3)] rounded">
        <span className="text-xs text-[var(--color-text-muted)] tracking-wider">
          探索进度：{exploredPercent}% ({discoveredCount}/{totalCount})
        </span>
        <div className="flex gap-3 text-[0.65em]">
          {Object.entries(TERRAIN_COLORS)
            .filter(([t]) => t !== 'unknown')
            .slice(0, 5)
            .map(([type, color]) => (
              <div key={type} className="flex items-center gap-1 text-[#999]">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: color }} />
                <span>{type}</span>
              </div>
            ))}
        </div>
      </div>

      <canvas ref={canvasRef} className="flex-1 w-full rounded-lg bg-black border border-[#1a1a1a]" />

      <div className="text-center text-[0.65em] text-[#555] mt-2">
        {map.locationMarkers.filter((m) => m.discovered).length} 个已标记地点 · 玩家坐标 ({map.playerPosition.x}, {map.playerPosition.y})
      </div>
    </div>
  );
}
