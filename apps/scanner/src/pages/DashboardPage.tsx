import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownRight,
  ArrowRightLeft,
  ArrowUpRight,
  ChevronRight,
  QrCode,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useEffect } from 'react';
import { useScanner } from '../context/scannerStore';
import { getReconciliation, getScannerRecentActivity } from '../lib/api';
import { cleanTicketName } from '../lib/formatTicketName';
import { MODE_OPTIONS } from '../lib/modes';

const ACTIVITY_ACTION_LABEL: Record<string, string> = {
  GATE_IN: 'Gate masuk',
  GATE_OUT: 'Gate keluar',
  REDEEM: 'Penukaran e-tiket',
  OTS: 'Aktivasi tiket OTS',
  REPLACE: 'Penggantian tiket fisik',
};

const ACTIVITY_ACTION_ICON: Record<string, typeof ArrowDownRight> = {
  GATE_IN: ArrowDownRight,
  GATE_OUT: ArrowUpRight,
  REDEEM: QrCode,
  OTS: Ticket,
  REPLACE: ArrowRightLeft,
};

const ACTIVITY_ACTION_ICON_COLOR: Record<string, string> = {
  GATE_IN: 'text-status-success',
  GATE_OUT: 'text-status-warning',
  REDEEM: 'text-hectix-blue',
  OTS: 'text-hectix-blue',
  REPLACE: 'text-slate-500',
};

export function DashboardPage() {
  const {
    user,
    staffRole,
    activeEvent,
    activeSession,
    operationalMode,
    isOnline,
    openModeModal,
    openSessionModal,
    setActiveTab,
  } = useScanner();
  const queryClient = useQueryClient();

  const metricsQuery = useQuery({
    queryKey: ['scanner-reconciliation', activeEvent?.id],
    queryFn: () => getReconciliation(activeEvent!.id),
    enabled: Boolean(activeEvent?.id),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  });

  const activityQuery = useQuery({
    queryKey: ['scanner-recent-activity', activeEvent?.id],
    queryFn: () => getScannerRecentActivity(activeEvent!.id),
    enabled: Boolean(activeEvent?.id),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (!activeEvent?.id || !isOnline) return;

    const eventId = activeEvent.id;
    const source = new EventSource(
      `/api/scanner/dashboard/stream?eventId=${encodeURIComponent(eventId)}`
    );
    const refreshDashboard = () => {
      void queryClient.invalidateQueries({ queryKey: ['scanner-reconciliation', eventId] });
      void queryClient.invalidateQueries({ queryKey: ['scanner-recent-activity', eventId] });
    };

    source.onopen = refreshDashboard;
    source.addEventListener('dashboard.updated', refreshDashboard);
    return () => source.close();
  }, [activeEvent?.id, isOnline, queryClient]);

  const summary = metricsQuery.data;
  const activities = (activityQuery.data ?? []).slice(0, 5);
  const activeModeInfo =
    MODE_OPTIONS.find((m) => m.id === operationalMode) ?? MODE_OPTIONS[1];
  const ModeIcon = activeModeInfo.icon;

  return (
    <div className="space-y-4 p-4 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)] lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:gap-6 lg:space-y-0 lg:p-6">
      <div data-scanner-guide="dashboard-staff" className="flex items-center justify-between lg:col-span-2">
        <div>
          <p className="text-xs text-slate-500">Petugas Aktif</p>
          <p className="font-heading text-sm font-bold text-slate-900">
            {user?.name || user?.email || 'Kru Lapangan'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-700">
          <ShieldCheck className="h-3.5 w-3.5 text-hectix-navy" />
          {staffRole}
        </span>
      </div>

      <section data-scanner-guide="dashboard-actions" className="rounded-2xl border border-border-subtle bg-white p-4 shadow-xs lg:col-start-1 lg:row-start-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${activeModeInfo.badgeColor}`}
            >
              <ModeIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Mode Aktif
              </span>
              <h2 className="font-heading text-base font-bold text-slate-900">
                {activeModeInfo.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {activeSession
                  ? `${cleanTicketName(activeSession.name)} · ${activeSession.allowReentry ? 'Re-entry' : 'Sekali Masuk'}`
                  : 'Memuat sesi aktif...'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={!activeEvent}
            onClick={() => setActiveTab('scan')}
            className="flex min-h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-hectix-navy px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-hectix-navy/95 active:scale-[0.99] disabled:opacity-40"
          >
            <QrCode className="h-5 w-5" />
            Mulai Scan Sekarang
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={openModeModal}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Ganti Mode
            </button>
            <button
              type="button"
              disabled={!activeEvent}
              onClick={openSessionModal}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-40"
            >
              <Ticket className="h-3.5 w-3.5" />
              Ganti Sesi
            </button>
          </div>
        </div>
      </section>

      <section data-scanner-guide="dashboard-summary" className="lg:col-start-1 lg:row-start-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-500">
            Ringkasan Langsung
          </h3>
          <span className="text-[11px] font-medium tabular-nums text-slate-400">
            {summary
              ? `E-tiket terjual: ${summary.totalSold.toLocaleString('id-ID')}`
              : metricsQuery.isPending
                ? 'Memuat ringkasan...'
                : 'Ringkasan tidak tersedia'}
          </span>
        </div>

        {metricsQuery.isPending ? (
          <p role="status" aria-live="polite" className="rounded-xl border border-border-subtle bg-white p-4 text-xs text-slate-500">
            Memuat ringkasan tiket dan aktivitas gate...
          </p>
        ) : metricsQuery.isError ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <p>Ringkasan gagal dimuat. Periksa koneksi lalu coba lagi.</p>
            <button type="button" onClick={() => void metricsQuery.refetch()} className="mt-2 font-bold underline">
              Coba lagi
            </button>
          </div>
        ) : summary ? (
          <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-border-subtle bg-white p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Tiket di dalam venue</span>
                <Ticket className="h-3.5 w-3.5 text-status-success" />
              </div>
              <p className="font-heading mt-1 flex flex-wrap items-baseline gap-x-1 text-status-success">
                <span className="text-2xl font-bold tabular-nums">
                  {summary.currentlyInside.toLocaleString('id-ID')}
                </span>
                <span className="text-sm font-semibold tabular-nums text-slate-400">
                  / {summary.totalWristbandsGenerated.toLocaleString('id-ID')}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Di dalam / tiket fisik dibuat</p>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-white p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>E-tiket ditukar</span>
                <Ticket className="h-3.5 w-3.5 text-hectix-blue" />
              </div>
              <p className="font-heading mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {summary.totalRedeemed.toLocaleString('id-ID')}
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-slate-400">
                {summary.totalSold > 0
                  ? `${Math.round((summary.totalRedeemed / summary.totalSold) * 100)}% dari e-tiket terjual`
                  : '0% dari e-tiket terjual'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-2xl border border-border-subtle bg-white py-3 text-center">
            <div className="px-2">
              <p className="text-[11px] text-slate-500">Tap Masuk</p>
              <p className="font-heading mt-0.5 text-base font-bold tabular-nums text-slate-900">
                {summary.totalGateIn.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="px-2">
              <p className="text-[11px] text-slate-500">Tap Keluar</p>
              <p className="font-heading mt-0.5 text-base font-bold tabular-nums text-slate-900">
                {summary.totalGateOut.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="px-2">
              <p className="text-[11px] text-slate-500">Tiket Fisik Dibuat</p>
              <p className="font-heading mt-0.5 text-base font-bold tabular-nums text-hectix-navy">
                {summary.totalWristbandsGenerated.toLocaleString('id-ID')}
              </p>
            </div>
          </div>
          </div>
        ) : null}
      </section>

      <section
        data-scanner-guide="dashboard-activity"
        className="rounded-2xl border border-border-subtle bg-white p-4 lg:col-start-2 lg:row-span-2 lg:row-start-2"
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Aktivitas Terakhir
          </h3>
          <button
            type="button"
            onClick={() => setActiveTab('wristbands')}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-hectix-blue"
          >
            Daftar tiket
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {activityQuery.isError ? (
          <div role="alert" className="py-4 text-center text-xs text-red-700">
            <p>Aktivitas gagal dimuat.</p>
            <button
              type="button"
              onClick={() => void activityQuery.refetch()}
              className="mt-1 font-bold underline"
            >
              Coba lagi
            </button>
          </div>
        ) : activityQuery.isPending ? (
          <p role="status" aria-live="polite" className="py-4 text-center text-xs text-slate-400">
            Memuat aktivitas...
          </p>
        ) : activities.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            Belum ada aktivitas berhasil yang tercatat untuk acara ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((activity) => {
              const ActivityIcon = ACTIVITY_ACTION_ICON[activity.action] ?? QrCode;
              const activityDetail = activity.affectedCount
                ? `${activity.affectedCount} tiket ${activity.action === 'REDEEM' ? 'ditukar' : 'diaktifkan'}`
                : activity.oldTicketReference || activity.newTicketReference
                  ? `Tiket diganti: ${activity.oldTicketReference ?? 'tidak tersedia'} menjadi ${activity.newTicketReference ?? 'tidak tersedia'}`
                  : activity.ticketReference
                    ? `Kode tiket: ${activity.ticketReference}`
                    : null;
              return (
                <div
                  key={activity.id}
                  className="py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <ActivityIcon
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 ${ACTIVITY_ACTION_ICON_COLOR[activity.action] ?? 'text-slate-500'}`}
                    />
                    <p className="truncate text-sm font-semibold text-slate-900">{ACTIVITY_ACTION_LABEL[activity.action] ?? 'Aktivitas scanner'}</p>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {activity.actorName}{activity.sessionName ? ` / ${cleanTicketName(activity.sessionName)}` : ''} / {new Date(activity.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}
                  </p>
                  {activityDetail && <p className="mt-0.5 truncate text-xs font-medium text-slate-600">{activityDetail}</p>}
                  <p className="mt-0.5 truncate text-xs text-slate-600">{activity.message}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
