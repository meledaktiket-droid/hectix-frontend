const EVENT_DATE_FORMAT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

export function formatEventDateRange(
  startsAt: string,
  endsAt?: string | null
): string | null {
  const startDate = new Date(startsAt);
  if (Number.isNaN(startDate.getTime())) return null;

  const startLabel = EVENT_DATE_FORMAT.format(startDate);
  if (!endsAt) return startLabel;

  const endDate = new Date(endsAt);
  if (Number.isNaN(endDate.getTime())) return startLabel;

  const endLabel = EVENT_DATE_FORMAT.format(endDate);
  return startLabel === endLabel ? startLabel : `${startLabel} sampai ${endLabel}`;
}
