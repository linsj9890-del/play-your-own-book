// ==========================================
// @poyb/shared — Token Counter (approximate)
// ==========================================

/**
 * Roughly estimate token count for a string.
 * Rule of thumb: ~1 token per 2 characters for English,
 * ~1 token per 1.5 characters for Chinese.
 */
export function estimateTokens(text: string): number {
  const chineseChars = (text.match(/[一-鿿㐀-䶿]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 1.5 + otherChars / 4);
}

/**
 * Estimate tokens for an array of messages.
 */
export function estimateMessagesTokens(messages: { role: string; content: string }[]): number {
  return messages.reduce((sum, m) => sum + estimateTokens(m.content), 0);
}
