import { Home, QrCode, ListChecks, LogOut, SlidersHorizontal } from 'lucide-react';
import { useScanner } from '../context/scannerStore';
import { signOutScanner } from '../lib/api';
import type { AppTab } from '../types/scanner';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'scan', label: 'Scan', icon: QrCode },
  { id: 'wristbands', label: 'Daftar Tiket', icon: ListChecks },
  { id: 'settings', label: 'Opsi', icon: SlidersHorizontal },
];

export function BottomNav({ onNavigate }: { onNavigate?: (tab: AppTab) => void }) {
  const { activeTab, setActiveTab, user, staffRole } = useScanner();

  return (
    <nav
      aria-label="Navigasi Utama Scanner"
      className="sticky bottom-0 z-30 border-t border-border-subtle bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:sticky lg:top-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:border-r lg:border-t-0 lg:border-slate-200 lg:bg-white lg:pb-0 lg:backdrop-blur-none"
    >
      <div>
        <div className="hidden items-center gap-3 border-b border-slate-200 px-5 py-5 lg:flex">
          <img src="/logo-dark.png" alt="Hectix" className="h-9 w-9 object-contain" />
          <div>
            <p className="font-heading text-sm font-bold text-hectix-navy">Hectix</p>
            <p className="text-[10px] font-semibold tracking-wide text-slate-500">SCANNER</p>
          </div>
        </div>
        <div className="grid grid-cols-4 lg:flex lg:flex-col lg:gap-1 lg:p-4">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                data-scanner-guide={`tab-${id}`}
                onClick={() => {
                  setActiveTab(id);
                  onNavigate?.(id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-2 lg:text-left lg:text-sm lg:focus-visible:outline-2 lg:focus-visible:outline-offset-2 lg:focus-visible:outline-hectix-blue ${
                  isActive
                    ? 'font-semibold text-hectix-navy lg:bg-blue-50'
                    : 'text-slate-500 hover:text-slate-800 lg:text-slate-600 lg:hover:bg-slate-50'
                }`}
              >
                <div
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition lg:h-8 lg:w-8 lg:rounded-lg ${
                    isActive ? 'bg-blue-50 text-hectix-blue lg:bg-transparent' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="hidden border-t border-slate-200 px-5 py-4 lg:block">
        <p className="truncate text-sm font-semibold text-slate-900">{user?.name ?? 'Petugas'}</p>
        <p className="mt-0.5 text-xs text-slate-500">{staffRole}</p>
        <button
          type="button"
          onClick={signOutScanner}
          className="mt-3 flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-sm font-semibold text-status-danger transition hover:bg-status-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
          Keluar akun
        </button>
      </div>
    </nav>
  );
}
