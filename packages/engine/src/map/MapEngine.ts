// ==========================================
// @poyb/engine — MapEngine (Phase 3)
// Progressive world map with procedural terrain & fog-of-war
// ==========================================

import type { MapState, MapDelta, MapTile } from '@poyb/shared';

export type TerrainType = 'unknown' | 'water' | 'underground' | 'ruins' | 'industrial' | 'habitat' | 'void' | 'forest' | 'wasteland';

export class MapEngine {
  private state: MapState = {
    tiles: [],
    width: 30,
    height: 20,
    discoveredRegion: [],
    playerPosition: { x: 15, y: 10 },
    locationMarkers: [],
  };

  get map(): MapState {
    return this.state;
  }

  // ============= Initialization =============

  /**
   * Initialize the map grid with procedurally generated terrain.
   * The world rules description is used as a seed for terrain distribution.
   */
  initialize(width = 30, height = 20, worldRules?: string): void {
    this.state.width = width;
    this.state.height = height;
    this.state.tiles = [];
    this.state.discoveredRegion = [];
    this.state.playerPosition = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
    this.state.locationMarkers = [];

    const seed = this.hashString(worldRules || 'default');

    // Determine dominant terrain from world rules
    const dominantTerrain = this.detectDominantTerrain(worldRules);

    for (let y = 0; y < height; y++) {
      const row: MapTile[] = [];
      for (let x = 0; x < width; x++) {
        const terrain = this.generateTerrainAt(x, y, seed, dominantTerrain);
        row.push({
          terrain,
          discovered: false,
          features: terrain !== 'void' ? [terrain] : [],
        });
      }
      this.state.tiles.push(row);
    }

    // Reveal starting area (player position + surrounding)
    this.revealArea(this.state.playerPosition.x, this.state.playerPosition.y, 3);
  }

  // ============= Procedural Terrain =============

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  /** Simple pseudo-random based on coordinates + seed. */
  private noise(x: number, y: number, seed: number): number {
    const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 437.58) * 43758.5453;
    return n - Math.floor(n);
  }

  private detectDominantTerrain(worldRules?: string): TerrainType {
    if (!worldRules) return 'underground';
    const r = worldRules.toLowerCase();

    if (r.includes('深海') || r.includes('海洋') || r.includes('水下')) return 'water';
    if (r.includes('废土') || r.includes('末日') || r.includes('废墟')) return 'wasteland';
    if (r.includes('森林') || r.includes('丛林') || r.includes('自然')) return 'forest';
    if (r.includes('堡垒') || r.includes('要塞') || r.includes('封闭')) return 'industrial';
    if (r.includes('太空') || r.includes('宇宙') || r.includes('虚空')) return 'void';
    if (r.includes('地下') || r.includes('洞穴') || r.includes('迷宫')) return 'underground';

    return 'underground';
  }

  private generateTerrainAt(x: number, y: number, seed: number, dominant: TerrainType): TerrainType {
    const n = this.noise(x, y, seed);

    // Large-scale noise for region clusters
    const regionNoise = this.noise(Math.floor(x / 6), Math.floor(y / 4), seed * 2);

    if (regionNoise < 0.1) return 'void';       // 10% void/impassable
    if (regionNoise < 0.25) return 'ruins';      // 15% ruins
    if (regionNoise < 0.4) return 'water';       // 15% water

    // Remaining 60% is the dominant terrain with variations
    if (n < 0.15) {
      // Small patches of secondary terrain
      const secondaries: TerrainType[] = ['ruins', 'industrial', 'habitat'];
      return secondaries[Math.floor(n * 20) % secondaries.length]!;
    }

    return dominant;
  }

  // ============= Fog of War =============

  /** Reveal tiles in a radius around a position. */
  revealArea(cx: number, cy: number, radius: number): void {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        this.revealTile(cx + dx, cy + dy);
      }
    }
  }

  /** Reveal a single tile. */
  revealTile(x: number, y: number): void {
    if (x < 0 || x >= this.state.width || y < 0 || y >= this.state.height) return;

    const key = `${x},${y}`;
    if (this.state.discoveredRegion.includes(key)) return;

    this.state.discoveredRegion.push(key);
    const tile = this.state.tiles[y]?.[x];
    if (tile) tile.discovered = true;

    // Soft-reveal adjacent tiles (visible but dim)
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < this.state.width && ny >= 0 && ny < this.state.height) {
        this.state.discoveredRegion.push(`${nx},${ny}`);
        const adjTile = this.state.tiles[ny]?.[nx];
        if (adjTile) adjTile.discovered = true;
      }
    }
  }

  // ============= Player Movement =============

  /** Move player to new position on the map. */
  movePlayer(x: number, y: number): void {
    this.state.playerPosition = { x, y };
    this.revealArea(x, y, 3);
  }

  // ============= Delta Application =============

  /** Apply map revelations from [MAP] AI output. */
  applyDelta(delta: MapDelta): void {
    for (const reveal of delta.reveals) {
      const { tileX, tileY, terrain, locationId } = reveal;
      this.revealTile(tileX, tileY);

      const tile = this.state.tiles[tileY]?.[tileX];
      if (tile) {
        tile.terrain = terrain || tile.terrain;
        if (locationId) tile.locationId = locationId;
      }

      // Add location marker if named
      if (locationId) {
        if (!this.state.locationMarkers.find((m) => m.id === locationId)) {
          this.state.locationMarkers.push({
            id: locationId,
            name: locationId,
            position: { x: tileX, y: tileY },
            icon: '📍',
            discovered: true,
          });
        }
      }
    }
  }

  /** Add a named location marker on the map. */
  addLocationMarker(id: string, name: string, x: number, y: number, icon = '📍'): void {
    if (!this.state.locationMarkers.find((m) => m.id === id)) {
      this.state.locationMarkers.push({ id, name, position: { x, y }, icon, discovered: true });
      this.revealTile(x, y);
    }
  }

  // ============= Serialization =============

  /** Build [MAP] output instruction for the system prompt. */
  static MAP_OUTPUT_INSTRUCTION = `
7. 如果玩家探索了新的区域，请在回复末尾附加 [MAP] JSON 揭示新发现的地图区块：
   [MAP]{"reveals":[{"locationId":"地点ID","tileX":坐标X,"tileY":坐标Y,"terrain":"地形类型"}],"connections":[{"from":"地点A","to":"地点B"}]}
   地形类型可选：water/underground/ruins/industrial/habitat/void/forest/wasteland。仅包含新揭示的区块。`;

  reset(): void {
    this.state = {
      tiles: [],
      width: 30,
      height: 20,
      discoveredRegion: [],
      playerPosition: { x: 15, y: 10 },
      locationMarkers: [],
    };
  }
}
