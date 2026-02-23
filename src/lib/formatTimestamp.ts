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
