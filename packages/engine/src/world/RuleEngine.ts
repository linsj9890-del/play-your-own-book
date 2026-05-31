// ==========================================
// @poyb/engine — RuleEngine
// Validates player actions against world rules
// ==========================================

import type { GameWorld } from '@poyb/shared';

export interface RuleValidation {
  valid: boolean;
  warnings: string[];
  suggestions: string[];
}

export class RuleEngine {
  /**
   * Validate a player action against the world rules.
   * Currently uses heuristic checks; can be enhanced with AI-based validation.
   */
  validate(world: GameWorld, action: string): RuleValidation {
    const warnings: string[] = [];
    const suggestions: string[] = [];

    const actionLower = action.toLowerCase();

    // Check stats
    if (world.player.stats.hp <= 10) {
      warnings.push('生命值极低，行动可能失败或导致死亡');
    }
    if (world.player.stats.energy <= 10) {
      suggestions.push('能量不足，建议先休息或寻找能量来源');
    }

    // Check for rule-breaking actions (based on physicalLaws)
    for (const law of world.rules.physicalLaws) {
      const lawLower = law.toLowerCase();
      // Simple heuristic: if the action contradicts a physical law, add warning
      if (lawLower.includes('不可燃') || lawLower.includes('无法生火')) {
        if (actionLower.includes('火') || actionLower.includes('燃烧') || actionLower.includes('点火')) {
          warnings.push(`世界法则限制：${law}`);
        }
      }
      if (lawLower.includes('水下') || lawLower.includes('深海')) {
        if (actionLower.includes('飞') || actionLower.includes('飞行')) {
          warnings.push(`世界法则限制：${law}`);
        }
      }
    }

    return { valid: true, warnings, suggestions };
  }

  /**
   * Derive physical laws from world rules description.
   * This is a heuristic — in production, could use AI to infer laws.
   */
  derivePhysicalLaws(worldDescription: string): string[] {
    const laws: string[] = [];
    const desc = worldDescription.toLowerCase();

    if (desc.includes('深海') || desc.includes('水下') || desc.includes('海底')) {
      laws.push('水下环境，无法使用火源');
      laws.push('水压影响建筑结构');
      laws.push('氧气是稀缺资源');
    }
    if (desc.includes('太空') || desc.includes('宇宙') || desc.includes('星际')) {
      laws.push('真空环境，无法呼吸');
      laws.push('重力可能异常');
    }
    if (desc.includes('魔法') || desc.includes('灵气') || desc.includes('真元')) {
      laws.push('魔法/灵气是有限资源');
      laws.push('施法消耗精神力');
    }
    if (desc.includes('丧尸') || desc.includes('病毒') || desc.includes('感染')) {
      laws.push('感染可通过接触传播');
      laws.push('资源极度匮乏');
    }
    if (desc.includes('封闭') || desc.includes('堡垒') || desc.includes('堡垒')) {
      laws.push('出口受限，空间封闭');
    }

    return laws;
  }
}
