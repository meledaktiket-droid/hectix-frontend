import { CalendarDays, Check, Download, LogOut, Smartphone, Volume2 } from 'lucide-react';
import { useScanner } from '../context/scannerStore';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { signOutScanner } from '../lib/api';
import { playScanError, playScanSuccess } from '../lib/feedback';
import { MODE_OPTIONS } from '../lib/modes';

export function SettingsPage() {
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
    <div className="space-y-4 p-4">
      <h1 className="font-heading text-lg font-bold text-slate-900">Opsi</h1>

      <section className="rounded-2xl border border-border-subtle bg-white p-4">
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
            events.map((evt) => {
              const selected = evt.id === activeEvent?.id;
              return (
                <button
                  key={evt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveEventById(evt.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                    selected
                      ? 'border-hectix-blue bg-blue-50/70'
                      : 'border-border-subtle bg-white hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{evt.name}</p>
                    {evt.venueName && (
                      <p className="mt-0.5 text-xs text-slate-500">{evt.venueName}</p>
                    )}
                  </div>
                  {selected && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-hectix-blue text-white">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-white p-4">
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

      <section className="rounded-2xl border border-border-subtle bg-white p-4">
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

      <section className="rounded-2xl border border-border-subtle bg-white p-4">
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

      <section className="rounded-2xl border border-border-subtle bg-white p-4">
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

      <button
        type="button"
        onClick={signOutScanner}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-status-danger hover:bg-status-danger-bg"
      >
        <LogOut className="h-4 w-4" />
        Keluar Akun Petugas
      </button>
    </div>
  );
}
