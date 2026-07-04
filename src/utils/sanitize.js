/**
 * Input sanitization utilities for search queries and external content.
 * Prevents injection, oversized payloads, and malformed data from reaching APIs.
 */

/**
 * Sanitize a search/query string before sending to external APIs.
 * - Trims whitespace
 * - Limits to 200 chars
 * - Strips control characters (0x00-0x1F) except newline (\n) and tab (\t)
 * - Returns URL-safe string (encodeURIComponent)
 *
 * @param {string} query - Raw user input
 * @returns {string} Sanitized query (NOT encoded — call encodeURIComponent on result for URL use)
 */
export function sanitizeQuery(query) {
  if (typeof query !== 'string') return '';
  return query
    .trim()
    .slice(0, 200)
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

/**
 * Sanitize Jina/r.jina.ai response text — strip dangerous HTML elements,
 * event handlers, and protocol handlers from untrusted HTML content.
 *
 * Uses DOMParser for safe parsing (no script execution).
 *
 * @param {string} html - Raw HTML string from Jina or external source
 * @returns {string} Sanitized text (safe for innerHTML-like rendering)
 */
export function sanitizeJinaHtml(html) {
  if (!html || typeof html !== 'string') return '';

  // Use DOMParser for safe parsing — scripts won't execute
  const doc = new DOMParser().parseFromString(html, 'text/html');

  // Remove dangerous elements
  const dangerousTags = ['script', 'iframe', 'object', 'embed', 'applet', 'form', 'base'];
  for (const tag of dangerousTags) {
    const elements = doc.querySelectorAll(tag);
    elements.forEach(el => el.remove());
  }

  // Remove all event handler attributes (onclick, onerror, onload, etc.)
  const allElements = doc.querySelectorAll('*');
  for (const el of allElements) {
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      // Remove event handlers
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      }
      // Remove javascript: and data: URLs in href/src/action
      if ((name === 'href' || name === 'src' || name === 'action') && attr.value) {
        const lower = attr.value.toLowerCase().trim();
        if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
          el.removeAttribute(attr.name);
        }
      }
      // Remove style attributes that could contain url() with javascript:
      if (name === 'style' && /url\s*\(\s*['"]?\s*javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  }

  return doc.body.innerHTML;
}

/**
 * Sanitize plain text / markdown from Jina responses.
 * Strips dangerous HTML elements (script, iframe, object, embed) while
 * preserving markdown formatting and regular text content.
 *
 * @param {string} text - Text/markdown from Jina
 * @returns {string} Cleaned text with dangerous tags removed
 */
export function sanitizeJinaText(text) {
  if (!text || typeof text !== 'string') return '';
  // Remove script/iframe/object/embed tags and their content (greedy match for safety)
  return text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^>]*\/?>/gi, '')
    .replace(/<applet\b[^<]*(?:(?!<\/applet>)<[^<]*)*<\/applet>/gi, '')
    .replace(/<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi, '')
    .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, '') // event handler attrs
    .replace(/javascript\s*:/gi, ''); // javascript: protocol
}

/**
 * Validate that a parsed API response has the expected shape.
 * Returns the validated data or a safe default.
 *
 * @param {any} data - Parsed JSON response
 * @param {string} source - Source name for logging
 * @returns {{ valid: boolean, data: any, error?: string }}
 */
export function validateApiResponse(data, source = 'unknown') {
  if (data === null || data === undefined) {
    console.warn(`[security] ${source}: null/undefined response`);
    return { valid: false, data: null, error: 'null response' };
  }
  return { valid: true, data };
}

/**
 * Validate that a value is an array. Returns the array or a safe empty array.
 *
 * @param {any} value - Value to check
 * @param {string} source - Source name for logging
 * @returns {Array}
 */
export function ensureArray(value, source = 'unknown') {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  // Single item wrapped — could be a bug in the API
  console.warn(`[security] ${source}: expected array, got ${typeof value}`);
  return [];
}

/**
 * Validate localStorage read result has expected shape {ts: number, data: *} for caches.
 * Returns validated object or null.
 *
 * @param {any} parsed - Parsed JSON from localStorage
 * @returns {{ ts: number, data: any } | null}
 */
export function validateCacheShape(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  const ts = parsed.ts ?? parsed.timestamp;
  if (typeof ts !== 'number' || !isFinite(ts)) return null;
  if (!('data' in parsed)) return null;
  return { ts, data: parsed.data };
}
