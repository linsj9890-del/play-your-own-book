// ==========================================
// @poyb/engine — PromptBuilder
// Assembles the system prompt from world state
// ==========================================

import type { GameWorld } from '@poyb/shared';
import { BASE_SYSTEM_PROMPT } from '@poyb/shared';

export class PromptBuilder {
  /**
   * Build the full system prompt from the current world state.
   * @param npcContext - Optional NPC context string from NPCAutonomyEngine
   */
  buildWorldPrompt(world: GameWorld, memory?: string, npcContext?: string): string {
    const locs = world.locations.length
      ? world.locations.map((l, i) => `${i + 1}. ${l.name}：${l.description}`).join('\n')
      : '(尚无)';

    const traits = world.player.traits.length ? world.player.traits.join(', ') : '无';
    const inventory = world.player.inventory.length
      ? world.player.inventory.map(i => i.name).join(', ')
      : '无';

    const mem = memory ? `\n## 长期记忆\n${memory}` : '';
    const flags = Object.keys(world.flags).length ? JSON.stringify(world.flags) : '(尚无)';
    const npcs = npcContext || '当前地点没有其他角色。';

    let prompt = BASE_SYSTEM_PROMPT
      .replace('{worldRules}', world.rules.description || '未设定')
      .replace('{narrativeStyle}', world.rules.narrativeStyle || '未设定')
      .replace('{playerIdentity}', world.player.identity || '未知')
      .replace('{playerGoal}', world.player.goal || '未知')
      .replace('{playerTraits}', traits)
      .replace('{playerInventory}', inventory)
      .replace('{playerHp}', String(world.player.stats.hp))
      .replace('{playerSanity}', String(world.player.stats.sanity))
      .replace('{playerEnergy}', String(world.player.stats.energy))
      .replace('{playerLocations}', locs)
      .replace('{worldFlags}', flags)
      .replace('{worldMemory}', mem)
      .replace('{npcContext}', npcs);

    // Append physical laws if available
    if (world.rules.physicalLaws.length > 0) {
      prompt += `\n\n## 物理法则（由世界规则推导）\n${world.rules.physicalLaws.map(l => `- ${l}`).join('\n')}`;
    }

    return prompt;
  }

  /**
   * Build the opening scene prompt — adds urgency/conflict requirement.
   */
  buildOpeningPrompt(world: GameWorld, memory?: string, npcContext?: string): string {
    const base = this.buildWorldPrompt(world, memory, npcContext);
    return `${base}\n\n【重要】：你必须以一个【紧急危机】作为开局！不要让玩家平淡地醒来，玩家一睁眼必须面临一个紧迫的威胁、冲突或未知的危险。字数约200字。`;
  }

  /**
   * Build an idle trigger prompt for when the player is inactive.
   */
  buildIdlePrompt(): string {
    return '【玩家长时间未做出反应，似乎陷入了呆滞】';
  }
}
