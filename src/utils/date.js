/**
 * Shared date formatting utilities.
 * Replaces inline formatRelativeTime in search.js.
 */

/**
 * Format a Date or timestamp as a relative time string.
 * Examples: "just now", "5m ago", "3h ago", "2d ago"
 *
 * @param {Date|number} date - Date object or timestamp in ms
 * @returns {string} Relative time string
 */
export function formatRelativeTime(date) {
  const ts = date instanceof Date ? date.getTime() : date;
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);

  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/**
 * Format seconds as "Xm Ys" countdown string.
 * @param {number} seconds
 * @returns {string}
 */
export function formatCountdown(seconds) {
  if (seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

/**
 * Format a Date as "HH:MM" in the user's locale.
 * @param {Date} date
 * @returns {string}
 */
export function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
