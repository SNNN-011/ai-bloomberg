/**
 * Shared text utilities: HTML stripping, ID hashing.
 */

/**
 * Strip HTML tags from a string, returning plain text.
 * Uses DOMParser (browser) — safe for untrusted HTML.
 *
 * @param {string} html
 * @returns {string} Plain text with collapsed whitespace
 */
export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

/**
 * Generate a short deterministic ID from a string.
 * Uses a simple hash — good enough for deduplication, not cryptographic.
 *
 * @param {string} str - Input string (URL, title, etc.)
 * @returns {string} ID like "n_123456"
 */
export function hashId(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return `n_${Math.abs(h)}`;
}
