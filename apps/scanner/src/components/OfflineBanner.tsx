import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useScanner } from '../context/scannerStore';
import { gateScan } from '../lib/api';
import {
  clearOfflineScanResults,
  flushOfflineQueue,
  listOfflineScans,
  subscribeQueueChange,
} from '../lib/offlineQueue';

export function OfflineBanner() {
  const { isOnline } = useScanner();
  const queryClient = useQueryClient();
  const [showResults, setShowResults] = useState(false);
  const [clearFailed, setClearFailed] = useState(false);

  const queueQuery = useQuery({
    queryKey: ['offline-queue-count'],
    queryFn: listOfflineScans,
  });

  const syncMutation = useMutation({
    mutationFn: () =>
      flushOfflineQueue((item) =>
        gateScan({
          action: item.action,
          code: item.code,
          eventId: item.eventId,
          sessionId: item.sessionId,
          requestId: item.id,
        })
      ),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['offline-queue-count'] });
    },
  });
  const {
    mutate: syncQueue,
    data: syncResult,
    isPending: isSyncing,
    isError: syncFailed,
  } = syncMutation;

  useEffect(() => {
    return subscribeQueueChange(() => {
      queryClient.invalidateQueries({ queryKey: ['offline-queue-count'] });
    });
  }, [queryClient]);

  const scans = queueQuery.data ?? [];
  const pendingCount = scans.filter(
    (scan) => scan.status !== 'accepted' && scan.status !== 'rejected'
  ).length;
  const accepted = scans.filter((scan) => scan.status === 'accepted');
  const rejected = scans.filter((scan) => scan.status === 'rejected');
  const results = [...accepted, ...rejected];
  useEffect(() => {
    if (
      isOnline &&
      pendingCount > 0 &&
      !isSyncing &&
      !syncResult?.blocked &&
      !syncFailed
    ) {
      syncQueue();
    }
  }, [isOnline, pendingCount, isSyncing, syncResult?.blocked, syncFailed, syncQueue]);

  const handleClearResults = async () => {
    try {
      await clearOfflineScanResults();
      setShowResults(false);
      setClearFailed(false);
    } catch {
      setClearFailed(true);
    }
  };

  if (isOnline && pendingCount === 0 && results.length === 0 && !isSyncing) {
    return null;
  }

  const syncStopped = syncResult?.blocked || syncFailed;
  const bannerText = !isOnline
    ? `Mode offline: ${pendingCount} scan menunggu sinkron`
    : isSyncing
      ? `Menyinkronkan ${pendingCount} scan...`
      : syncStopped
        ? `${syncMutation.data?.blockedMessage ?? 'Sinkronisasi terhenti.'} ${pendingCount} scan masih antre.`
        : `${accepted.length} berhasil, ${rejected.length} ditolak${pendingCount > 0 ? `, ${pendingCount} menunggu` : ''}`;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs font-semibold ${
        !isOnline ? 'bg-amber-500 text-slate-950' : 'bg-hectix-blue text-white'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {!isOnline ? (
          <WifiOff className="h-4 w-4 shrink-0" />
        ) : (
          <RefreshCw
            className={`h-4 w-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
          />
        )}
        <span role="status" aria-live="polite">{bannerText}</span>
      </div>

      {isOnline && pendingCount > 0 && !isSyncing && (
        <button
          type="button"
          onClick={() => syncQueue()}
          className="rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold hover:bg-white/30"
        >
          {syncStopped ? 'Coba Lagi' : 'Sinkronkan'}
        </button>
      )}

      {results.length > 0 && (
        <button
          type="button"
          aria-expanded={showResults}
          aria-controls="offline-scan-results"
          onClick={() => setShowResults((open) => !open)}
          className="rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold hover:bg-white/30"
        >
          {showResults ? 'Tutup hasil' : 'Lihat hasil'}
        </button>
      )}

      {showResults && results.length > 0 && (
        <section id="offline-scan-results" className="basis-full border-t border-white/20 px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold">Hasil sinkronisasi</h2>
            <button
              type="button"
              onClick={() => void handleClearResults()}
              className="rounded-lg bg-white/20 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/30"
            >
              Bersihkan hasil
            </button>
          </div>
          {clearFailed && (
            <p role="alert" className="mb-2 text-xs">
              Hasil belum dapat dibersihkan. Coba lagi.
            </p>
          )}
          <ul className="space-y-2">
            {results.map((scan) => (
              <li key={scan.id} className="rounded-lg bg-black/10 p-2.5 text-xs">
                <p className="font-semibold">
                  {scan.status === 'accepted' ? 'Berhasil' : 'Ditolak'}
                  {' · '}{scan.action === 'in' ? 'Gate masuk' : 'Gate keluar'}
                  {scan.displayCode ? ` · ${scan.displayCode}` : ''}
                </p>
                <p className="mt-0.5 opacity-90">
                  {new Date(scan.queuedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                  {scan.result ? ` · ${scan.result.message}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
