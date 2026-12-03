/**
 * Duration formatting helpers computed strictly from backend timestamps or millisecond/second totals.
 */

export function formatDurationFromMs(durationMs) {
  if (durationMs === null || durationMs === undefined || Number.isNaN(Number(durationMs))) {
    return '—';
  }

  const totalSeconds = Math.max(0, Math.floor(Number(durationMs) / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }

  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (hours < 24) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function formatDurationFromSeconds(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) {
    return '—';
  }
  return formatDurationFromMs(Number(seconds) * 1000);
}

/**
 * Computes session duration from backend loginAt and optional endedAt/lastActiveAt timestamps.
 * Never invents durations if start timestamp is missing.
 */
export function computeSessionDuration(loginAt, endOrNow = Date.now()) {
  if (!loginAt) return '—';
  const start = new Date(loginAt).getTime();
  const end = endOrNow instanceof Date ? endOrNow.getTime() : new Date(endOrNow).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return '—';
  }

  return formatDurationFromMs(end - start);
}
