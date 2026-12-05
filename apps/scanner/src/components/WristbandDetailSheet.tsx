import { useEffect, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Clock, Ticket, User, X } from 'lucide-react';
import { getPhysicalTicketActivity } from '../lib/api';
import { WRISTBAND_STATUS_STYLE } from '../lib/wristbandBadge';
import type { PhysicalWristband } from '../types/scanner';

interface WristbandDetailSheetProps {
  eventId: string;
  wristband: PhysicalWristband | null;
  onClose: () => void;
}

function formatScanDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return `${date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).replace('.', ':')} WIB`;
}

export function WristbandDetailSheet({
  eventId,
  wristband,
  onClose,
}: WristbandDetailSheetProps) {
  const wristbandId = wristband?.id;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const activityQuery = useInfiniteQuery({
    queryKey: ['scanner-physical-ticket-activity', eventId, wristband?.id],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      getPhysicalTicketActivity({
        eventId,
        ticketId: wristband!.id,
        cursor: pageParam,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(wristband && eventId),
  });

  useEffect(() => {
    if (!wristbandId) return;

    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previousFocus?.focus();
    };
  }, [wristbandId, onClose]);

  if (!wristband) return null;

  const badge = WRISTBAND_STATUS_STYLE[wristband.status];
  const pages = activityQuery.data?.pages ?? [];
  const summary = pages[0];
  const activities = pages.flatMap((page) => page.activities);
  const latestActivity = activities[0];

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[1px] lg:items-center"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="physical-ticket-detail-title"
        tabIndex={-1}
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-xl md:max-w-lg lg:max-w-2xl lg:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 id="physical-ticket-detail-title" className="truncate font-mono text-base font-bold text-hectix-navy">
                Tiket fisik: {wristband.code}
              </h2>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              Order {wristband.orderRef} &middot; {wristband.tierName}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup detail tiket fisik"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3.5 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <User className="h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400">Pemegang</p>
              <p className="truncate font-semibold text-slate-900">
                {wristband.holderName}
              </p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <Ticket className="h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400">Tap Terakhir</p>
              <p className="truncate font-semibold text-slate-900">
                {latestActivity
                  ? `${latestActivity.action === 'GATE_IN' ? 'Check-in' : 'Check-out'} · ${formatScanDateTime(latestActivity.createdAt)}`
                  : activityQuery.isError || activityQuery.isPending
                    ? '-'
                    : 'Belum ada scan gate'}
              </p>
            </div>
          </div>
          <div className="col-span-2 flex items-center gap-2 border-t border-slate-200/70 pt-2">
            <User className="h-4 w-4 shrink-0 text-hectix-blue" />
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400">Petugas pada tap terakhir</p>
              <p className="truncate font-semibold text-slate-900">
                {latestActivity?.actorName ?? '-'}
              </p>
            </div>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 divide-x divide-slate-200 rounded-xl border border-border-subtle bg-white text-center">
          <div className="p-3">
            <p className="font-heading text-xl font-bold tabular-nums text-hectix-navy">
              {summary?.checkInCount ?? (activityQuery.isError ? '-' : '…')}
            </p>
            <p className="text-[11px] text-slate-500">Check-in berhasil</p>
          </div>
          <div className="p-3">
            <p className="font-heading text-xl font-bold tabular-nums text-hectix-navy">
              {summary?.checkOutCount ?? (activityQuery.isError ? '-' : '…')}
            </p>
            <p className="text-[11px] text-slate-500">Check-out berhasil</p>
          </div>
        </div>

        <div>
          <h3 className="font-heading mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Riwayat Check-in / Check-out
          </h3>

          {activityQuery.isPending ? (
            <p role="status" aria-live="polite" className="rounded-xl border border-border-subtle bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
              Memuat riwayat scan tiket...
            </p>
          ) : activityQuery.isError && !activityQuery.data ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-4 text-center text-xs text-red-800">
              <p>Riwayat scan tiket gagal dimuat.</p>
              <button type="button" onClick={() => void activityQuery.refetch()} className="mt-1 font-bold underline">
                Coba lagi
              </button>
            </div>
          ) : activities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-4 text-center text-xs text-slate-500">
              Belum ada check-in atau check-out berhasil untuk tiket ini.
            </p>
          ) : (
            <ol aria-label="Riwayat scan berhasil" className="max-h-[40vh] space-y-2.5 overflow-y-auto pr-1">
              {activities.map((activity) => (
                <li
                  key={activity.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-slate-900">
                      {activity.action === 'GATE_IN' ? 'Check-in berhasil' : 'Check-out berhasil'}
                    </p>
                    <time dateTime={activity.createdAt} className="shrink-0 text-right text-[10px] font-medium text-slate-500">
                      {formatScanDateTime(activity.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Oleh {activity.actorName}
                    {activity.sessionName ? ` · ${activity.sessionName}` : ''}
                    {activity.gateLabel ? ` · ${activity.gateLabel}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          )}

          {activityQuery.hasNextPage && (
            <button
              type="button"
              disabled={activityQuery.isFetchingNextPage}
              onClick={() => void activityQuery.fetchNextPage()}
              className="mt-2.5 w-full rounded-xl border border-border-subtle bg-white px-4 py-2.5 text-xs font-semibold text-hectix-navy disabled:opacity-50"
            >
              {activityQuery.isFetchingNextPage ? 'Memuat...' : 'Muat riwayat lebih lama'}
            </button>
          )}
          {activityQuery.isFetchNextPageError && (
            <div role="alert" className="mt-2 text-center text-xs text-red-700">
              <p>Gagal memuat riwayat berikutnya.</p>
              <button type="button" onClick={() => void activityQuery.fetchNextPage()} className="mt-1 font-bold underline">
                Coba lagi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
