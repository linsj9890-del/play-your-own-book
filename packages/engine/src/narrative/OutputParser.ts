// ==========================================
// @poyb/engine — OutputParser
// Parses multi-channel AI output: [NARRATIVE] [STATE] [NOVEL] [CAUSAL] [NPC] [MAP]
// ==========================================

import type { ParsedNarrativeOutput, StateChange, CausalDelta, NPCDelta, MapDelta } from '@poyb/shared';
import { extractJSONBlock, extractSection, cleanDisplayText } from '@poyb/shared';

export class OutputParser {
  /**
   * Parse the raw AI response into structured output channels.
   */
  parse(raw: string): ParsedNarrativeOutput {
    return {
      narrative: this.extractNarrative(raw),
      state: this.extractStateChange(raw),
      novel: extractSection(raw, '[NOVEL]'),
      causal: this.extractCausalDelta(raw),
      npcUpdates: this.extractNPCDeltas(raw),
      mapReveal: this.extractMapDelta(raw),
      mood: this.extractMood(raw),
      rawText: raw,
    };
  }

  /**
   * Extract the [NARRATIVE] section — the main game text shown to the player.
   * This is everything before the first structured tag.
   */
  private extractNarrative(content: string): string | null {
    // Find the first structured tag
    const firstTagMatch = content.match(/\[(STATE|NOVEL|CAUSAL|NPC|MAP|MOOD)\]/);
    let narrativeEnd = content.length;

    if (firstTagMatch && firstTagMatch.index !== undefined) {
      narrativeEnd = firstTagMatch.index;
    }

    const narrative = content.substring(0, narrativeEnd).trim();
    return narrative || null;
  }

  /**
   * Extract [STATE]{...} JSON using the proven nested-brace approach from the demo.
   */
  private extractStateChange(content: string): StateChange | null {
    const result = extractJSONBlock(content, '[STATE]');
    return result ? (result.json as StateChange) : null;
  }

  /**
   * Extract [CAUSAL]{...} JSON for causal graph updates.
   */
  private extractCausalDelta(content: string): CausalDelta | null {
    const result = extractJSONBlock(content, '[CAUSAL]');
    return result ? (result.json as CausalDelta) : null;
  }

  /**
   * Extract [NPC]{...} JSON for NPC autonomous behavior updates.
   */
  private extractNPCDeltas(content: string): NPCDelta[] | null {
    const result = extractJSONBlock(content, '[NPC]');
    if (!result) return null;
    const json = result.json as Record<string, unknown>;
    // Support both { updates: [...] } and direct NPCDelta
    if (json.updates && Array.isArray(json.updates)) {
      return json.updates as NPCDelta[];
    }
    return null;
  }

  /**
   * Extract [MAP]{...} JSON for progressive map revelation.
   */
  private extractMapDelta(content: string): MapDelta | null {
    const result = extractJSONBlock(content, '[MAP]');
    return result ? (result.json as MapDelta) : null;
  }

  /**
   * Extract [MOOD: ...] tag from content.
   */
  private extractMood(content: string): string | null {
    const match = content.match(/\[MOOD:\s*([a-zA-Z]+)\]/i);
    return match ? match[1]!.toLowerCase() : null;
  }

  /**
   * Clean display text by stripping all structured tags and their content.
   */
  cleanForDisplay(content: string): string {
    return cleanDisplayText(content);
  }
}
