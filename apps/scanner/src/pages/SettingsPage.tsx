import { useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  Download,
  LogOut,
  MapPin,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { useScanner } from '../context/scannerStore';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { signOutScanner } from '../lib/api';
import { formatEventDateRange } from '../lib/formatEventDateRange';
import { playScanError, playScanSuccess } from '../lib/feedback';
import { MODE_OPTIONS } from '../lib/modes';

interface SettingsPageProps {
  onOpenGuides: () => void;
  onOpenCameraDemo: () => void;
}

export function SettingsPage({ onOpenGuides, onOpenCameraDemo }: SettingsPageProps) {
  const [showOtherEvents, setShowOtherEvents] = useState(false);
  const {
    user,
    isEventsLoading,
    isEventsError,
    events,
    activeEvent,
    operationalMode,
    setActiveEventById,
    refetchEvents,
    openModeModal,
  } = useScanner();
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const currentMode = MODE_OPTIONS.find((mode) => mode.id === operationalMode);

  return (
    <div className="space-y-4 p-4 lg:space-y-0 lg:p-6">
      <h1 className="font-heading text-lg font-bold text-slate-900 lg:text-2xl">Opsi</h1>

      <div className="flex flex-col gap-4 lg:mt-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5">
      <div className="contents lg:flex lg:flex-col lg:gap-5">
      <section className="order-1 rounded-2xl border border-border-subtle bg-white p-4">
        <h2 className="text-xs font-medium text-slate-500">Akun Petugas</h2>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <p className="font-heading text-base font-bold text-slate-900">
              {user?.name ?? 'Kru Scanner'}
            </p>
            <p className="text-xs text-slate-500">{user?.email ?? 'staff@hectix.id'}</p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold uppercase text-hectix-navy">
            {user?.role ?? 'scanner'}
          </span>
        </div>
      </section>

      <section
        data-scanner-guide="assigned-events"
        className="order-2 rounded-2xl border border-border-subtle bg-white p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-hectix-navy" />
          <h2 className="font-heading text-sm font-bold text-slate-900">
            Acara Ditugaskan
          </h2>
        </div>

        <div className="space-y-2">
          {isEventsError && (
            <div className="rounded-xl bg-status-danger-bg p-3" role="alert">
              <p className="text-xs text-status-danger">
                Acara gagal diperbarui. Daftar yang tersedia tetap bisa digunakan.
              </p>
              <button
                type="button"
                onClick={refetchEvents}
                className="mt-2 min-h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-status-danger"
              >
                Coba Muat Lagi
              </button>
            </div>
          )}
          {isEventsLoading ? (
            <p role="status" aria-live="polite" className="text-xs text-slate-500">
              Memuat acara yang ditugaskan...
            </p>
          ) : isEventsError && events.length === 0 ? (
            <p className="text-xs text-slate-500">Daftar acara belum tersedia.</p>
          ) : events.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada acara yang ditugaskan.</p>
          ) : (
            <>
              {activeEvent && (
                <div className="rounded-xl bg-hectix-navy p-4 text-white">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                    Acara yang dipilih
                  </p>
                  <p className="mt-1 font-heading text-base font-bold">{activeEvent.name}</p>
                  <div className="mt-3 space-y-1.5 text-xs text-white/90">
                    <p className="flex items-start gap-2">
                      <CalendarDays aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {formatEventDateRange(activeEvent.startsAt, activeEvent.endsAt) ??
                          'Tanggal acara belum tersedia'}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {[activeEvent.venueName, activeEvent.city]
                          .filter((value) => value?.trim())
                          .join(' · ') || 'Lokasi belum dicantumkan'}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {events.length > 1 && (
                <div>
                  <button
                    type="button"
                    aria-expanded={showOtherEvents}
                    onClick={() => setShowOtherEvents((shown) => !shown)}
                    className="flex min-h-11 w-full items-center justify-between rounded-xl border border-border-subtle px-3 text-xs font-semibold text-hectix-navy hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
                  >
                    <span>{showOtherEvents ? 'Tutup daftar acara' : 'Ganti acara'}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform ${showOtherEvents ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {showOtherEvents && (
                    <div className="mt-2 space-y-2">
                      {events
                        .filter((evt) => evt.id !== activeEvent?.id)
                        .map((evt) => (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={() => {
                              setActiveEventById(evt.id);
                              setShowOtherEvents(false);
                            }}
                            className="w-full rounded-xl border border-border-subtle bg-white p-3 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
                          >
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {evt.name}
                            </span>
                            <span className="mt-1 block text-xs text-slate-600">
                              {formatEventDateRange(evt.startsAt, evt.endsAt) ??
                                'Tanggal acara belum tersedia'}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-slate-500">
                              {[evt.venueName, evt.city]
                                .filter((value) => value?.trim())
                                .join(' · ') || 'Lokasi belum dicantumkan'}
                            </span>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <section
        data-scanner-guide="operation-mode"
        className="order-3 rounded-2xl border border-border-subtle bg-white p-4"
      >
        <h2 className="font-heading mb-3 text-sm font-bold text-slate-900">
          Mode Operasional
        </h2>
        <button
          type="button"
          onClick={openModeModal}
          className="flex min-h-11 w-full items-center justify-between rounded-xl border border-border-subtle px-3.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <span>{currentMode?.title ?? 'Pilih mode operasional'}</span>
          <span className="text-hectix-blue">Ubah</span>
        </button>
      </section>

      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-5">
      <section data-scanner-guide="settings-feedback" className="order-4 rounded-2xl border border-border-subtle bg-white p-4">
        <h2 className="font-heading mb-1 text-sm font-bold text-slate-900">
          Uji Suara dan Getar
        </h2>
        <p className="mb-3 text-xs text-slate-500">
          Pastikan bunyi dan getar perangkat terdengar sebelum mulai memindai.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={playScanSuccess}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-status-success-bg px-3 text-xs font-semibold text-status-success"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Uji Berhasil
          </button>
          <button
            type="button"
            onClick={playScanError}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-status-danger-bg px-3 text-xs font-semibold text-status-danger"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Uji Ditolak
          </button>
        </div>
      </section>

      <section className="order-5 rounded-2xl border border-border-subtle bg-white p-4">
        <h2 className="font-heading text-sm font-bold text-slate-900">Panduan Scanner</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Pelajari acara dan mode, ringkasan Beranda, daftar tiket, dan alur scan.
        </p>
        <button
          type="button"
          onClick={onOpenGuides}
          className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl bg-hectix-navy px-4 text-xs font-semibold text-white transition hover:bg-hectix-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
        >
          Pilih panduan
        </button>
        <div className="mt-3 border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={onOpenCameraDemo}
            className="min-h-11 text-xs font-semibold text-hectix-navy underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
          >
            Coba demo kamera
          </button>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Memerlukan izin kamera. QR tidak dipindai dan tiket tidak diproses.
          </p>
        </div>
      </section>

      <section data-scanner-guide="settings-install" className="order-6 rounded-2xl border border-border-subtle bg-white p-4">
        <div className="flex items-start gap-2.5">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-hectix-navy" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xs font-bold text-slate-900">Pasang Aplikasi Scanner</h2>
            {isInstalled ? (
              <p className="mt-0.5 text-xs font-medium text-status-success">
                Aplikasi sudah terpasang di perangkat ini.
              </p>
            ) : canPromptInstall ? (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={promptInstall}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-hectix-navy px-3.5 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Pasang ke Layar Utama
                </button>
              </div>
            ) : isIos ? (
              <p className="mt-0.5 text-xs text-slate-500">
                Di Safari, ketuk <strong>Bagikan</strong>, lalu pilih{' '}
                <strong>Tambahkan ke Layar Utama</strong>.
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-slate-500">
                Buka menu browser, lalu pilih <strong>Pasang aplikasi</strong> atau{' '}
                <strong>Tambahkan ke Layar Utama</strong> jika tersedia.
              </p>
            )}
          </div>
        </div>
      </section>

      </div>
      </div>
      <button
        type="button"
        onClick={signOutScanner}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-status-danger hover:bg-status-danger-bg lg:mt-5"
      >
        <LogOut className="h-4 w-4" />
        Keluar Akun Petugas
      </button>
    </div>
  );
}
