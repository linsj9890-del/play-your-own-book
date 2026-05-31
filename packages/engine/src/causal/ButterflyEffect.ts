// ==========================================
// @poyb/engine — ButterflyEffect (Phase 4)
// Reverse flow: rewind decisions, branch timelines, compare outcomes
// ==========================================

import type { GameWorld, StateEvent } from '@poyb/shared';
import { generateId } from '@poyb/shared';

export interface WorldBranch {
  branchId: string;
  label: string;
  divergencePoint: string;  // Event ID where the split occurs
  divergenceTurn: number;
  parentBranchId: string | null;
  worldState: GameWorld;     // World state at divergence point
  events: StateEvent[];      // Events in this branch
  isActive: boolean;
  createdAt: number;
}

export interface BranchComparison {
  branchA: string;
  branchB: string;
  differences: {
    stats: Record<string, { a: number; b: number }>;
    traits: { a: string[]; b: string[] };
    flags: { a: Record<string, unknown>; b: Record<string, unknown> };
    locations: { a: string[]; b: string[] };
  };
}

export class ButterflyEffect {
  private branches: Map<string, WorldBranch> = new Map();
  private activeBranchId: string;

  constructor() {
    const mainBranch = this.createBranch('主世界线', null, 0);
    this.activeBranchId = mainBranch.branchId;
  }

  get activeBranch(): WorldBranch | undefined {
    return this.branches.get(this.activeBranchId);
  }

  get allBranches(): WorldBranch[] {
    return Array.from(this.branches.values());
  }

  get branchTree(): WorldBranch[] {
    // Return branches in tree order (main trunk → branches)
    return this.allBranches.sort((a, b) => a.createdAt - b.createdAt);
  }

  // ============= Branch Management =============

  /** Create a new branch (called when player rewinds and takes a different path). */
  createBranch(
    label: string,
    parentBranchId: string | null,
    divergenceTurn: number,
    worldState?: GameWorld,
  ): WorldBranch {
    const branch: WorldBranch = {
      branchId: generateId('branch'),
      label,
      divergencePoint: generateId('divergence'),
      divergenceTurn,
      parentBranchId,
      worldState: worldState || ({} as GameWorld),
      events: [],
      isActive: false,
      createdAt: Date.now(),
    };

    this.branches.set(branch.branchId, branch);
    return branch;
  }

  /** Switch the active branch. */
  switchBranch(branchId: string): WorldBranch | undefined {
    const branch = this.branches.get(branchId);
    if (!branch) return undefined;

    // Deactivate current
    const current = this.branches.get(this.activeBranchId);
    if (current) current.isActive = false;

    // Activate new
    branch.isActive = true;
    this.activeBranchId = branchId;

    return branch;
  }

  /** Record an event in the active branch. */
  recordEvent(event: StateEvent): void {
    const branch = this.branches.get(this.activeBranchId);
    if (branch) {
      branch.events.push(event);
      if (branch.events.length > 100) {
        branch.events = branch.events.slice(-100);
      }
    }
  }

  // ============= Branch Comparison =============

  /** Compare two branches and identify key differences. */
  compareBranches(branchIdA: string, branchIdB: string): BranchComparison | null {
    const a = this.branches.get(branchIdA);
    const b = this.branches.get(branchIdB);
    if (!a || !b) return null;

    return {
      branchA: a.label,
      branchB: b.label,
      differences: {
        stats: this.compareStats(a.worldState.player.stats, b.worldState.player.stats),
        traits: {
          a: a.worldState.player.traits,
          b: b.worldState.player.traits,
        },
        flags: {
          a: a.worldState.flags,
          b: b.worldState.flags,
        },
        locations: {
          a: a.worldState.locations.map((l) => l.name),
          b: b.worldState.locations.map((l) => l.name),
        },
      },
    };
  }

  private compareStats(
    sa: { hp: number; sanity: number; energy: number },
    sb: { hp: number; sanity: number; energy: number },
  ): Record<string, { a: number; b: number }> {
    const diffs: Record<string, { a: number; b: number }> = {};
    for (const key of ['hp', 'sanity', 'energy'] as const) {
      if (sa[key] !== sb[key]) {
        diffs[key] = { a: sa[key], b: sb[key] };
      }
    }
    return diffs;
  }

  /** Build the "what-if" prompt for the AI when exploring a branch. */
  buildWhatIfPrompt(originalAction: string, alternativeAction: string): string {
    return `【逆流模式】时间回溯到了决策点。原本玩家做了："${originalAction}"。现在，玩家选择了不同的行动："${alternativeAction}"。

请基于当前世界状态，推演如果玩家做出这个不同选择，世界会如何变化。记住：
- 你仍然是世界模拟器，根据世界法则推导因果
- NPC 的行为可能不同
- 环境可能有连锁反应
- 之前"未发生"的事件现在可能发生

以正常叙事格式响应（包含 [STATE] 更新）。`;
  }

  // ============= Serialization =============

  reset(): void {
    this.branches.clear();
    const mainBranch = this.createBranch('主世界线', null, 0);
    this.activeBranchId = mainBranch.branchId;
  }

  toJSON(): { branches: WorldBranch[]; activeBranchId: string } {
    return {
      branches: this.allBranches,
      activeBranchId: this.activeBranchId,
    };
  }

  fromJSON(data: { branches: WorldBranch[]; activeBranchId: string }): void {
    this.branches.clear();
    for (const b of data.branches) {
      this.branches.set(b.branchId, b);
    }
    this.activeBranchId = data.activeBranchId;
  }
}
