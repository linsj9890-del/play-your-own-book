// ==========================================
// @poyb/shared — JSON Parsing Utilities
// ==========================================

/**
 * Safely extracts a JSON object from a string, handling nested braces.
 * Used to parse AI output sections like [STATE]{...}, [CAUSAL]{...}, etc.
 */
export function extractJSONBlock(content: string, startTag?: string): { json: unknown; raw: string } | null {
  let searchFrom = 0;

  if (startTag) {
    const tagIdx = content.indexOf(startTag);
    if (tagIdx === -1) return null;
    searchFrom = tagIdx + startTag.length;
  }

  const braceStart = content.indexOf('{', searchFrom);
  if (braceStart === -1) return null;

  let depth = 0;
  let pos = braceStart;
  for (; pos < content.length; pos++) {
    if (content[pos] === '{') depth++;
    else if (content[pos] === '}') {
      depth--;
      if (depth === 0) { pos++; break; }
    }
  }

  if (depth !== 0) return null;

  const jsonStr = content.substring(braceStart, pos);
  try {
    return { json: JSON.parse(jsonStr), raw: jsonStr };
  } catch {
    // AI doesn't always output valid JSON in structured blocks — expected, not an error
    return null;
  }
}

/**
 * Extracts a plain-text section between two tags.
 * e.g., extractSection(content, '[NOVEL]', '[CAUSAL]') returns the novel text.
 */
export function extractSection(content: string, startTag: string, endTag?: string): string | null {
  const startIdx = content.indexOf(startTag);
  if (startIdx === -1) return null;

  const textStart = startIdx + startTag.length;
  let textEnd = content.length;

  if (endTag) {
    const endIdx = content.indexOf(endTag, textStart);
    if (endIdx !== -1) textEnd = endIdx;
  } else {
    // If no end tag, find the next [TAG] boundary
    const nextTagMatch = content.slice(textStart).match(/\n\s*\[[A-Z]+\]/);
    if (nextTagMatch && nextTagMatch.index !== undefined) {
      textEnd = textStart + nextTagMatch.index;
    }
  }

  return content.substring(textStart, textEnd).trim();
}

/**
 * Strips all structured [TAG] sections from content, leaving clean display text.
 */
export function cleanDisplayText(content: string): string {
  let text = content;

  // Remove [STATE]{...JSON...}
  const stateIdx = text.indexOf('[STATE]');
  if (stateIdx >= 0) {
    const after = text.substring(stateIdx + 7);
    const bracePos = after.indexOf('{');
    if (bracePos >= 0) {
      let depth = 0, endPos = bracePos;
      for (; endPos < after.length; endPos++) {
        if (after[endPos] === '{') depth++;
        else if (after[endPos] === '}') {
          depth--;
          if (depth === 0) { endPos++; break; }
        }
      }
      text = (text.substring(0, stateIdx) + after.substring(endPos)).trim();
    }
  }

  // Remove [MOOD: ...] tags
  text = text.replace(/\[MOOD:\s*[a-zA-Z]+\]/gi, '');

  // Remove other structured tags and their content
  const sectionsToStrip = ['[NOVEL]', '[CAUSAL]', '[NPC]', '[MAP]'];
  for (const tag of sectionsToStrip) {
    const idx = text.indexOf(tag);
    if (idx >= 0) {
      const after = text.substring(idx + tag.length);
      // Find next tag boundary or end of string
      const nextTag = after.match(/\[[A-Z]+\]/);
      if (nextTag && nextTag.index !== undefined) {
        text = (text.substring(0, idx) + after.substring(nextTag.index)).trim();
      } else {
        text = text.substring(0, idx).trim();
      }
    }
  }

  return text.trim();
}
