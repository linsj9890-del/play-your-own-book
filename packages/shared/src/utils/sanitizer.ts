// ==========================================
// @poyb/shared — Input Sanitizer
// ==========================================

/**
 * Sanitize user input for safe display.
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .trim();
}

/**
 * Strip non-ASCII printable chars from API keys (preserves standard ASCII only).
 */
export function sanitizeApiKey(key: string): string {
  return key.replace(/[^\x20-\x7E]/g, '');
}
