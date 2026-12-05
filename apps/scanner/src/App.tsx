import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { driver } from 'driver.js';
import { ArrowDown, RefreshCw } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { ModeSelectorModal } from './components/ModeSelectorModal';
import { OfflineBanner } from './components/OfflineBanner';
import { ScannerGuideChecklist } from './components/ScannerGuideChecklist';
import { SessionSelectorModal } from './components/SessionSelectorModal';
import { TopBar } from './components/TopBar';
import { ScannerProvider } from './context/ScannerContext';
import { useScanner } from './context/scannerStore';
import { unlockAudio } from './lib/feedback';
import { signOutScanner } from './lib/api';
import { usePullToRefresh } from './hooks/usePullToRefresh';
import { DashboardPage } from './pages/DashboardPage';
import { GateScanPage } from './pages/GateScanPage';
import { InviteAcceptPage } from './pages/InviteAcceptPage';
import { LoginPage } from './pages/LoginPage';
import { RedemptionPage } from './pages/RedemptionPage';
import { SettingsPage } from './pages/SettingsPage';
import { WristbandListPage } from './pages/WristbandListPage';

function ScannerShell() {
  const {
    user,
    isAuthLoading,
    isEventsLoading,
    isEventsError,
    activeEvent,
    activeTab,
    setActiveTab,
    operationalMode,
    isOnline,
    refetchEvents,
  } = useScanner();
  const [guideCameraPreview, setGuideCameraPreview] = useState(false);
  const cameraDemoNavigationRef = useRef(false);
  const guideOpenerRef = useRef<() => void>(() => {});
  const registerGuideOpener = useCallback((open: () => void) => {
    guideOpenerRef.current = open;
  }, []);
  const openGuides = useCallback(() => guideOpenerRef.current(), []);
  const openCameraDemo = useCallback(() => {
    cameraDemoNavigationRef.current = false;
    setGuideCameraPreview(true);
    setActiveTab('scan');
  }, [setActiveTab]);
  const closeCameraDemo = useCallback(() => {
    setGuideCameraPreview(false);
    setActiveTab('settings');
  }, [setActiveTab]);
  const handleTabNavigate = useCallback((tab: typeof activeTab) => {
    if (tab !== 'scan') {
      cameraDemoNavigationRef.current = true;
      setGuideCameraPreview(false);
    }
  }, []);
  useEffect(() => {
    if (!guideCameraPreview) return;

    const cameraGuide = driver({
      animate: false,
      allowPageInteraction: false,
      disableActiveInteraction: true,
      focus: 'popover',
      nextBtnText: 'Lanjut',
      prevBtnText: 'Kembali',
      doneBtnText: 'Selesai',
      closeBtnLabel: 'Tutup panduan',
      onDestroyed: () => {
        if (cameraDemoNavigationRef.current) {
          cameraDemoNavigationRef.current = false;
          return;
        }
        closeCameraDemo();
      },
      steps: [
        {
          element: '[data-scanner-guide="camera-frame"]',
          popover: {
            title: 'Area pemindaian QR',
            description:
              'Arahkan QR ke dalam bingkai saat bertugas. Dalam demo ini kamera hanya menampilkan pratinjau; QR tidak dibaca.',
          },
        },
        {
          element: '[data-scanner-guide="scan-mode"]',
          popover: {
            title: 'Periksa mode sebelum bertugas',
            description:
              'Mode di sini menentukan apakah scan mencatat Gate Masuk, Gate Keluar, atau penukaran e-tiket. Demo tidak mengirim data tiket.',
          },
        },
      ],
    });
    const frame = requestAnimationFrame(() => cameraGuide.drive());

    return () => {
      cancelAnimationFrame(frame);
      cameraGuide.destroy();
    };
  }, [closeCameraDemo, guideCameraPreview]);
  const queryClient = useQueryClient();
  const refreshActiveQueries = useCallback(async () => {
    await queryClient.refetchQueries({ type: 'active' }, { throwOnError: true });
  }, [queryClient]);
  const { containerRef, pullDistance, status } = usePullToRefresh({
    disabled:
      isAuthLoading ||
      !user ||
      (isEventsError && !activeEvent) ||
      (!isEventsLoading && !isEventsError && !activeEvent),
    isOnline,
    onRefresh: refreshActiveQueries,
  });

  const hasPullMessage = ['refreshing', 'refreshed', 'offline', 'error'].includes(status);
  const pullIndicatorHeight = hasPullMessage ? 44 : pullDistance;
  const pullMessage = {
    idle: '',
    pulling: 'Tarik untuk memperbarui',
    ready: 'Lepas untuk memperbarui',
    refreshing: 'Memperbarui data...',
    refreshed: 'Data diperbarui',
    offline: 'Offline. Data belum diperbarui.',
    error: 'Gagal memperbarui. Coba tarik lagi.',
  }[status];

  if (isAuthLoading) {
    return (
      <div className="mx-auto flex min-h-dvh w-full flex-col items-center justify-center bg-slate-50 p-6 md:max-w-lg md:border-x md:border-border-subtle lg:mx-0 lg:max-w-none lg:border-0">
        <img
          src="/logo-dark.png"
          alt="Hectix"
          className="h-12 w-12 animate-pulse rounded-xl object-contain lg:h-14 lg:w-14"
        />
        <p className="mt-3 text-xs font-medium text-slate-500 lg:text-sm">
          Memeriksa sesi petugas...
        </p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (isEventsError && !activeEvent) {
    return (
      <div className="mx-auto flex min-h-dvh w-full flex-col bg-slate-50 md:max-w-lg md:border-x md:border-border-subtle lg:mx-0 lg:max-w-none lg:border-0">
        <main className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <h1 className="font-heading text-lg font-bold text-slate-900">
            Acara Gagal Dimuat
          </h1>
          <p role="alert" className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
            Periksa koneksi internet, lalu coba muat acara kembali.
          </p>
          <button
            type="button"
            onClick={refetchEvents}
            className="mt-6 min-h-11 rounded-xl bg-hectix-navy px-5 text-xs font-semibold text-white"
          >
            Coba Lagi
          </button>
        </main>
      </div>
    );
  }

  if (!isEventsLoading && !isEventsError && !activeEvent) {
    return (
      <div className="mx-auto flex min-h-dvh w-full flex-col bg-slate-50 md:max-w-lg md:border-x md:border-border-subtle lg:mx-0 lg:max-w-none lg:border-0">
        <main className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <img
            src="/logo-dark.png"
            alt="Hectix"
            className="mb-4 h-12 w-12 rounded-xl object-contain"
          />
          <h1 className="font-heading text-lg font-bold text-slate-900">
            Akses Scanner Tidak Tersedia
          </h1>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
            Akun Anda (<strong>{user.email}</strong>) belum terdaftar sebagai petugas atau
            volunteer di acara mana pun. Silakan logout dan masuk dengan akun petugas, atau
            terima undangan dari email Anda.
          </p>
          <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
            <button
              type="button"
              onClick={signOutScanner}
              className="min-h-11 w-full rounded-xl bg-hectix-navy px-5 text-xs font-semibold text-white"
            >
              Logout / Ganti Akun
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-white px-5 text-xs font-semibold text-slate-700"
            >
              Muat Ulang
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex h-dvh w-full flex-col bg-slate-50 text-slate-900 md:max-w-lg md:border-x md:border-border-subtle lg:mx-0 lg:grid lg:max-w-none lg:grid-cols-[240px_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:border-0"
      onPointerDown={unlockAudio}
    >
      <TopBar />
      <div className="flex min-h-0 flex-1 flex-col lg:col-start-2 lg:row-start-2">
        <OfflineBanner />
        {user && <ScannerGuideChecklist userId={user.id} onReady={registerGuideOpener} />}

        <main
          ref={containerRef}
          className={`flex min-h-0 flex-1 flex-col overflow-y-auto ${activeTab === 'home' ? 'lg:overflow-hidden' : ''}`}
        >
          <div
            role="status"
            aria-live="polite"
            aria-hidden={pullIndicatorHeight === 0}
            className="flex shrink-0 items-center justify-center gap-2 overflow-hidden text-xs font-medium text-slate-500 transition-[height] duration-150 lg:hidden"
            style={{ height: pullIndicatorHeight }}
          >
            {status === 'refreshing' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : status === 'pulling' || status === 'ready' ? (
              <ArrowDown
                className={`h-3.5 w-3.5 transition-transform ${status === 'ready' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            ) : hasPullMessage ? (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : null}
            {pullMessage}
          </div>
          {activeTab === 'home' && <DashboardPage />}

          {guideCameraPreview && activeTab === 'scan' && (
            <div
              role="status"
              className="border-b border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-950"
            >
              Demo kamera aktif. Pemindaian dan input kode dinonaktifkan.
            </div>
          )}

          {activeTab === 'scan' && operationalMode === 'redemption' && (
            <RedemptionPage previewOnly={guideCameraPreview} />
          )}

          {activeTab === 'scan' && operationalMode !== 'redemption' && (
            <GateScanPage previewOnly={guideCameraPreview} />
          )}

          {activeTab === 'wristbands' && <WristbandListPage />}

          {activeTab === 'settings' && (
            <SettingsPage onOpenGuides={openGuides} onOpenCameraDemo={openCameraDemo} />
          )}
        </main>
      </div>

      <BottomNav onNavigate={handleTabNavigate} />
      <SessionSelectorModal />
      <ModeSelectorModal />
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (to: string) => {
    window.history.pushState({}, '', to);
    setPathname(new URL(to, window.location.origin).pathname);
  };

  if (pathname === '/invite/accept') {
    return <InviteAcceptPage onGoHome={() => navigate('/')} />;
  }

  if (pathname === '/login') {
    return <LoginPage />;
  }

  return (
    <ScannerProvider>
      <ScannerShell />
    </ScannerProvider>
  );
}
