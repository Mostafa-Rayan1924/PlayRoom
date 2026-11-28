const dateFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'long',
});

const dateTimeFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

const relativeFormatter = new Intl.RelativeTimeFormat('ar-EG', { numeric: 'auto' });

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatter.format(date);
}

export function formatRelative(value) {
  if (!value) return 'لسه ما اتلعبتش';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'لسه ما اتلعبتش';

  const diffMinutes = Math.round((date.getTime() - Date.now()) / 60_000);
  const absolute = Math.abs(diffMinutes);

  if (absolute < 1) return 'دلوقتي';
  if (absolute < 60) return relativeFormatter.format(diffMinutes, 'minute');
  if (absolute < 60 * 24) return relativeFormatter.format(Math.round(diffMinutes / 60), 'hour');
  if (absolute < 60 * 24 * 30) return relativeFormatter.format(Math.round(diffMinutes / 1440), 'day');
  return formatDate(value);
}

export function formatNumber(value) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('ar-EG-u-nu-latn').format(value);
}
