/**
 * Relative time: "5 minutes ago", "2 hours ago", "yesterday", etc.
 */
export function formatRelativeTime(ms: number): string {
  const now = Date.now();
  const diff = now - ms;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);

  if (sec < 60) return "just now";
  if (min < 60) return `${min} minute${min !== 1 ? "s" : ""} ago`;
  if (hr < 24) return `${hr} hour${hr !== 1 ? "s" : ""} ago`;
  if (day === 1) return "yesterday";
  if (day < 7) return `${day} days ago`;
  return formatTimestamp(ms);
}

/**
 * Smart timestamps:
 * - Today → time only (e.g. "2:30 PM")
 * - This year → date + time (e.g. "Jan 15, 2:30 PM")
 * - Older → date + year + time (e.g. "Dec 3, 2024, 2:30 PM")
 */
export function formatTimestamp(ms: number): string {
  const date = new Date(ms);
  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const isThisYear = date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  if (isToday) {
    return timeStr;
  }

  const dateStr = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(isThisYear ? {} : { year: "numeric" }),
  });

  return `${dateStr}, ${timeStr}`;
}
