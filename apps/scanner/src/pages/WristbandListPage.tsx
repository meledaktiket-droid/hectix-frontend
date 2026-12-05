import { useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Clock, Search, Ticket, TicketX, User, X } from 'lucide-react';
import { WristbandDetailSheet } from '../components/WristbandDetailSheet';
import { useScanner } from '../context/scannerStore';
import { getPhysicalTicketList, getRedeemedEtickets, redeemTickets } from '../lib/api';
import { cleanTicketName } from '../lib/formatTicketName';
import { WRISTBAND_STATUS_STYLE } from '../lib/wristbandBadge';
import type { PhysicalWristband, RedeemedEticketItem, WristbandStatus } from '../types/scanner';

const FILTER_TABS: { id: WristbandStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'inside', label: 'Di Dalam' },
  { id: 'active', label: 'Aktif' },
  { id: 'outside', label: 'Keluar' },
  { id: 'void', label: 'Void' },
];

type EticketFilter = 'all' | 'unredeemed' | 'redeemed';

const ETICKET_FILTER_TABS: { id: EticketFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'unredeemed', label: 'Belum Ditukar' },
  { id: 'redeemed', label: 'Sudah Ditukar' },
];

export function WristbandListPage() {
  const { activeEvent, ticketListTab: listTab, setTicketListTab: setListTab } = useScanner();
  const queryClient = useQueryClient();
  const [eticketFilter, setEticketFilter] = useState<EticketFilter>('all');
  const [statusFilter, setStatusFilter] = useState<WristbandStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWristband, setSelectedWristband] =
    useState<PhysicalWristband | null>(null);
  const [selectedEticket, setSelectedEticket] =
    useState<RedeemedEticketItem | null>(null);
  const [redeemingEticket, setRedeemingEticket] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const eticketQuery = useInfiniteQuery({
    queryKey: ['scanner-etickets', activeEvent?.id, eticketFilter, searchQuery],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getRedeemedEtickets({
        eventId: activeEvent!.id,
        status: eticketFilter,
        query: searchQuery,
        offset: pageParam,
      }),
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    enabled: Boolean(activeEvent?.id) && listTab === 'eticket',
  });

  const listQuery = useInfiniteQuery({
    queryKey: ['scanner-wristbands', activeEvent?.id, statusFilter, searchQuery],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getPhysicalTicketList({
        eventId: activeEvent!.id,
        status: statusFilter,
        query: searchQuery,
        offset: pageParam,
      }),
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    enabled: Boolean(activeEvent?.id) && listTab === 'physical',
  });

  const eticketPages = eticketQuery.data?.pages ?? [];
  const etickets = eticketPages.flatMap((page) => page.etickets);
  const eticketStats = eticketPages[0]?.stats;
  const physicalPages = listQuery.data?.pages ?? [];
  const wristbands = physicalPages.flatMap((page) => page.tickets);
  const physicalStats = physicalPages[0]?.stats;

  return (
    <div data-scanner-guide="ticket-list" className="flex flex-1 flex-col bg-slate-50">
      {/* Header + Tabs + Search */}
      <div className="space-y-3 border-b border-border-subtle bg-white p-4 lg:px-6 lg:py-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-slate-900">
              Daftar Tiket
            </h2>
            {listTab === 'eticket' && eticketStats && (
              <p className="text-xs font-medium text-slate-500">
                Ditukar: <span className="font-bold text-hectix-navy">{eticketStats.totalRedeemed} / {eticketStats.totalSold}</span> dari tiket terjual
              </p>
            )}
            {listTab === 'physical' && physicalStats && (
              <p className="text-xs font-medium text-slate-500">
                Di dalam: <span className="font-bold text-hectix-navy">{physicalStats.inside}</span>
                {' · '}Sudah keluar: <span className="font-bold text-hectix-navy">{physicalStats.exited}</span>
                {' · '}Tiket fisik dibuat: <span className="font-bold text-hectix-navy">{physicalStats.totalTickets}</span>
              </p>
            )}
          </div>
        </div>

        {/* E-Ticket vs Tiket Fisik Tabs */}
        <div
          data-scanner-guide="ticket-list-tabs"
          className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => setListTab('eticket')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              listTab === 'eticket'
                ? 'bg-white text-hectix-navy shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            E-tiket
          </button>
          <button
            type="button"
            data-scanner-guide="ticket-physical-tab"
            onClick={() => setListTab('physical')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              listTab === 'physical'
                ? 'bg-white text-hectix-navy shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tiket Fisik
          </button>
        </div>

        <div data-scanner-guide="ticket-search" className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="scanner-ticket-search"
            type="search"
            aria-label="Cari tiket"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              listTab === 'eticket'
                ? 'Cari invoice, barcode, nama pembeli, atau tipe tiket...'
                : 'Cari kode tiket, nama, atau invoice...'
            }
            className="w-full rounded-xl border border-border-subtle bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-hectix-blue focus:bg-white"
          />
        </div>

        {/* Filter Pills */}
        {listTab === 'eticket' ? (
          <div data-scanner-guide="ticket-filters" className="flex gap-1.5 overflow-x-auto pb-0.5">
            {ETICKET_FILTER_TABS.map((tab) => {
              const active = eticketFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEticketFilter(tab.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-hectix-navy text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div data-scanner-guide="ticket-filters" className="flex gap-1.5 overflow-x-auto pb-0.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-hectix-navy text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 space-y-2.5 p-4 lg:p-6">
        {listTab === 'eticket' ? (
          eticketQuery.isPending ? (
            <div role="status" aria-live="polite" aria-busy="true" className="rounded-2xl border border-border-subtle bg-white p-6 text-center text-sm text-slate-500">
              Memuat daftar e-tiket...
            </div>
          ) : eticketQuery.isError ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
              <p>Daftar e-tiket gagal dimuat. Periksa koneksi lalu coba lagi.</p>
              <button type="button" onClick={() => void eticketQuery.refetch()} className="mt-2 font-bold underline">
                Coba lagi
              </button>
            </div>
          ) : etickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <TicketX className="h-10 w-10 text-slate-300" />
              <p className="font-heading mt-3 text-sm font-bold text-slate-700">
                {searchQuery || eticketFilter !== 'all' ? 'Tidak ada e-tiket yang cocok' : 'Belum ada e-tiket'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {searchQuery || eticketFilter !== 'all'
                  ? 'Ubah kata kunci atau filter untuk melihat hasil lain.'
                  : 'E-tiket yang sudah dibayar untuk acara ini akan muncul di sini.'}
              </p>
            </div>
          ) : (
            <>
            {etickets.map((et) => (
              <button
                key={et.orderItemId}
                type="button"
                onClick={() => {
                  setRedeemError(null);
                  setSelectedEticket(et);
                }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-white p-3.5 text-left transition hover:bg-slate-50 active:scale-[0.99] xl:hidden"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-hectix-navy">
                      {et.orderRef}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        et.redeemedQty === 0
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {et.redeemedQty === 0
                        ? `Belum Ditukar (0/${et.boughtQty})`
                        : `${et.redeemedQty}/${et.boughtQty} Ditukar`}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                    {et.customerName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {cleanTicketName(et.ticketTypeName)}
                  </p>
                  {et.redeemedQty > 0 && (
                    <p className="mt-0.5 truncate text-[11px] font-medium text-hectix-blue">
                      Scanner: {et.scannerName || '-'}
                    </p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))}
            <div className="hidden overflow-x-auto rounded-xl border border-border-subtle bg-white xl:block">
              <table className="w-full min-w-[960px] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-[18%]" />
                  <col className="w-[16%]" />
                  <col className="w-[22%]" />
                  <col className="w-[16%]" />
                  <col className="w-[20%]" />
                  <col className="w-[8%]" />
                </colgroup>
                <thead className="bg-slate-100 text-xs font-semibold text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3">Kode tiket</th>
                    <th scope="col" className="px-4 py-3">Pemegang</th>
                    <th scope="col" className="px-4 py-3">Jenis / invoice</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Scanner</th>
                    <th scope="col" className="px-2 py-3 text-center">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {etickets.map((et) => (
                    <tr key={et.orderItemId} className="hover:bg-slate-50">
                      <td className="truncate px-4 py-3 font-mono font-semibold text-hectix-navy">{et.barcode || et.orderRef}</td>
                      <td className="truncate px-4 py-3">{et.customerName}</td>
                      <td className="truncate px-4 py-3 text-slate-600">{cleanTicketName(et.ticketTypeName)} · {et.orderRef}</td>
                      <td className="truncate px-4 py-3">{et.redeemedQty === 0 ? `Belum ditukar (0/${et.boughtQty})` : `${et.redeemedQty}/${et.boughtQty} ditukar`}</td>
                        <td className="truncate px-4 py-3 text-slate-600">{et.scannerName || '-'}</td>
                      <td className="px-2 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setRedeemError(null);
                            setSelectedEticket(et);
                          }}
                          className="font-semibold text-hectix-blue hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
                        >
                          Buka
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )
        ) : listQuery.isPending ? (
          <div role="status" aria-live="polite" aria-busy="true" className="rounded-2xl border border-border-subtle bg-white p-6 text-center text-sm text-slate-500">
            Memuat daftar tiket fisik...
          </div>
        ) : listQuery.isError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
            <p>Daftar tiket fisik gagal dimuat. Periksa koneksi lalu coba lagi.</p>
            <button type="button" onClick={() => void listQuery.refetch()} className="mt-2 font-bold underline">
              Coba lagi
            </button>
          </div>
        ) : wristbands.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <TicketX className="h-10 w-10 text-slate-300" />
            <p className="font-heading mt-3 text-sm font-bold text-slate-700">
              {searchQuery || statusFilter !== 'all' ? 'Tidak ada tiket yang cocok' : 'Belum ada tiket fisik'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {searchQuery || statusFilter !== 'all'
                ? 'Ubah kata kunci atau filter untuk melihat hasil lain.'
                : 'Tiket fisik yang dibuat untuk acara ini akan muncul di sini.'}
            </p>
          </div>
        ) : (
          <>
          {wristbands.map((wb) => {
            const badge = WRISTBAND_STATUS_STYLE[wb.status];
            return (
              <button
                key={wb.id}
                type="button"
                onClick={() => setSelectedWristband(wb)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-white p-3.5 text-left transition hover:bg-slate-50 active:scale-[0.99] xl:hidden"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-hectix-navy">
                      {wb.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                    {wb.holderName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {wb.tierName} &middot; {wb.orderRef}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-hectix-blue">
                    Scanner: {wb.scannerName || '-'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            );
          })}
          <div className="hidden overflow-x-auto rounded-xl border border-border-subtle bg-white xl:block">
            <table className="w-full min-w-[960px] table-fixed text-left text-sm">
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[16%]" />
                <col className="w-[22%]" />
                <col className="w-[16%]" />
                <col className="w-[20%]" />
                <col className="w-[8%]" />
              </colgroup>
              <thead className="bg-slate-100 text-xs font-semibold text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Kode tiket</th>
                  <th scope="col" className="px-4 py-3">Pemegang</th>
                  <th scope="col" className="px-4 py-3">Jenis / invoice</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Scanner</th>
                  <th scope="col" className="px-2 py-3 text-center">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wristbands.map((wb) => (
                  <tr key={wb.id} className="hover:bg-slate-50">
                    <td className="truncate px-4 py-3 font-mono font-semibold text-hectix-navy">{wb.code}</td>
                    <td className="truncate px-4 py-3">{wb.holderName}</td>
                    <td className="truncate px-4 py-3 text-slate-600">{wb.tierName} · {wb.orderRef}</td>
                    <td className="truncate px-4 py-3">{WRISTBAND_STATUS_STYLE[wb.status].label}</td>
                    <td className="truncate px-4 py-3 text-slate-600">{wb.scannerName || '-'}</td>
                    <td className="px-2 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedWristband(wb)}
                        className="font-semibold text-hectix-blue hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hectix-blue"
                      >
                        Buka
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
        {listTab === 'eticket' && eticketQuery.hasNextPage && (
          <button
            type="button"
            disabled={eticketQuery.isFetchingNextPage}
            onClick={() => void eticketQuery.fetchNextPage()}
            className="w-full rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm font-semibold text-hectix-navy disabled:opacity-50"
          >
            {eticketQuery.isFetchingNextPage ? 'Memuat...' : 'Muat lebih banyak e-tiket'}
          </button>
        )}
        {listTab === 'physical' && listQuery.hasNextPage && (
          <button
            type="button"
            disabled={listQuery.isFetchingNextPage}
            onClick={() => void listQuery.fetchNextPage()}
            className="w-full rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm font-semibold text-hectix-navy disabled:opacity-50"
          >
            {listQuery.isFetchingNextPage ? 'Memuat...' : 'Muat lebih banyak tiket'}
          </button>
        )}
        {eticketQuery.isFetchNextPageError && (
          <div role="alert" className="text-center text-xs text-red-700">
            <p>Gagal memuat halaman berikutnya.</p>
            <button type="button" onClick={() => void eticketQuery.fetchNextPage()} className="mt-1 font-bold underline">Coba lagi</button>
          </div>
        )}
        {listQuery.isFetchNextPageError && (
          <div role="alert" className="text-center text-xs text-red-700">
            <p>Gagal memuat halaman berikutnya.</p>
            <button type="button" onClick={() => void listQuery.fetchNextPage()} className="mt-1 font-bold underline">Coba lagi</button>
          </div>
        )}
      </div>

      {/* E-Ticket Detail Sheet */}
      {selectedEticket && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[1px] lg:items-center"
          onClick={() => setSelectedEticket(null)}
        >
          <div
            className="w-full rounded-t-3xl bg-white p-5 pb-8 shadow-xl md:max-w-lg lg:max-w-2xl lg:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-bold text-hectix-navy">
                    {selectedEticket.orderRef}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {selectedEticket.redeemedQty}/{selectedEticket.boughtQty} Ditukar
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {cleanTicketName(selectedEticket.ticketTypeName)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEticket(null)}
                aria-label="Tutup detail e-tiket"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3.5 text-xs">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400">Pembeli</p>
                  <p className="truncate font-semibold text-slate-900">
                    {selectedEticket.customerName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400">Sisa Belum Ditukar</p>
                  <p className="truncate font-semibold text-slate-900">
                    {selectedEticket.remainingQty} tiket
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-slate-200/70 pt-2">
                <User className="h-4 w-4 shrink-0 text-hectix-blue" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400">Petugas Scanner</p>
                  <p className="truncate font-semibold text-slate-900">
                    {selectedEticket.scannerName || '-'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-slate-200/70 pt-2">
                <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400">
                    {selectedEticket.redeemedQty > 0 ? 'Waktu Tukar' : 'Waktu Order'}
                  </p>
                  <p className="truncate font-semibold text-slate-900">
                    {new Date(selectedEticket.redeemedAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Asia/Jakarta',
                    }).replace('.', ':') + ' WIB'}
                  </p>
                </div>
              </div>
            </div>

            {redeemError && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {redeemError}
              </p>
            )}

            {selectedEticket.remainingQty > 0 && activeEvent && (
              <button
                type="button"
                disabled={redeemingEticket}
                onClick={async () => {
                  setRedeemingEticket(true);
                  setRedeemError(null);
                  try {
                    await redeemTickets({
                      eventId: activeEvent.id,
                      orderId: selectedEticket.orderId,
                      mode: 'UNLINKED',
                      wristbands: [],
                      buyerName: selectedEticket.customerName,
                      totalRemainingBefore: selectedEticket.remainingQty,
                      items: [
                        {
                          orderItemId: selectedEticket.orderItemId,
                          quantity: selectedEticket.remainingQty,
                        },
                      ],
                    });
                    setSelectedEticket(null);
                    await queryClient.invalidateQueries({ queryKey: ['scanner-etickets'] });
                  } catch (err) {
                    setRedeemError(
                      err instanceof Error ? err.message : 'Gagal menukar e-tiket'
                    );
                  } finally {
                    setRedeemingEticket(false);
                  }
                }}
                className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-status-success px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                {redeemingEticket
                  ? 'Memproses Penukaran...'
                  : `Tukar Tiket / Akses (${selectedEticket.remainingQty})`}
              </button>
            )}
          </div>
        </div>
      )}

      <WristbandDetailSheet
        eventId={activeEvent?.id ?? ''}
        wristband={selectedWristband}
        onClose={() => setSelectedWristband(null)}
      />
    </div>
  );
}

