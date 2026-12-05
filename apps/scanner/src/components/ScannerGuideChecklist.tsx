import { useEffect } from 'react';
import { checklist, type ChecklistItem } from 'driver.js/checklist';
import type { Config, DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import 'driver.js/dist/checklist.css';
import './ScannerGuideChecklist.css';
import { parseCompletedScannerGuides } from '../lib/scannerGuideProgress';

const GUIDE_ID = 'scanner-onboarding-v1';

function scannerTour(steps: DriveStep[]): Config {
  return {
    animate: false,
    allowPageInteraction: false,
    disableActiveInteraction: true,
    focus: 'popover',
    showProgress: false,
    nextBtnText: 'Lanjut',
    prevBtnText: 'Kembali',
    doneBtnText: 'Selesai',
    closeBtnLabel: 'Tutup panduan',
    steps,
  };
}

const SCANNER_GUIDES: ChecklistItem[] = [
  {
    id: 'event-mode',
    title: 'Pahami acara dan mode',
    description: 'Penjelasan tentang acara aktif dan tujuan tiap mode scanner.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="assigned-events"]',
        popover: {
          title: 'Acara yang aktif',
          description:
            'Acara aktif menentukan data tiket dan operasional yang ditampilkan. Pastikan acara sesuai penugasan sebelum mulai bertugas.',
        },
      },
      {
        element: '[data-scanner-guide="operation-mode"]',
        popover: {
          title: 'Mode operasional',
          description:
            'Gate Masuk mencatat check-in, Gate Keluar mencatat keluar, dan Tukar E-tiket memproses penukaran. Panduan ini hanya menjelaskan; untuk mengubah mode, tutup panduan lalu gunakan tombol Ubah.',
        },
      },
    ]),
  },
  {
    id: 'options-tools',
    title: 'Kenali opsi perangkat',
    description: 'Pelajari fungsi uji suara dan pemasangan aplikasi.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="settings-feedback"]',
        popover: {
          title: 'Uji suara dan getar',
          description:
            'Gunakan tombol ini untuk memastikan umpan balik perangkat terdengar dan terasa sebelum mulai bertugas. Tes ini tidak memindai atau mengubah tiket.',
        },
      },
      {
        element: '[data-scanner-guide="settings-install"]',
        popover: {
          title: 'Pasang aplikasi scanner',
          description:
            'Pemasangan menambahkan pintasan scanner ke layar utama agar lebih mudah dibuka. Ketersediaan tombol mengikuti browser dan perangkat.',
        },
      },
    ]),
  },
  {
    id: 'dashboard-overview',
    title: 'Baca dashboard',
    description: 'Ikuti langkah untuk melihat ringkasan dan aktivitas terbaru.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="tab-home"]',
        advanceOn: { event: 'click', strict: true },
        disableActiveInteraction: false,
        focus: 'element',
        popover: {
          title: 'Buka dashboard',
          description: 'Dashboard menampilkan ringkasan kondisi acara yang dipilih.',
          instruction: 'Ketuk Beranda untuk melihat dashboard.',
        },
      },
      {
        element: '[data-scanner-guide="dashboard-staff"]',
        popover: {
          title: 'Petugas yang sedang masuk',
          description:
            'Nama dan peran ini menunjukkan akun petugas yang sedang digunakan pada perangkat.',
        },
      },
      {
        element: '[data-scanner-guide="dashboard-actions"]',
        popover: {
          title: 'Mode, sesi, dan mulai scan',
          description:
            'Periksa mode dan sesi sebelum bertugas. Mulai Scan membuka pemindaian sesuai mode aktif; Ganti Mode dan Ganti Sesi digunakan bila penugasan operasional mengharuskannya.',
        },
      },
      {
        element: '[data-scanner-guide="dashboard-summary"]',
        waitForElement: 1500,
        popover: {
          title: 'Ringkasan operasional',
          description:
            'Tiket di dalam venue dibandingkan dengan tiket fisik yang dibuat. E-tiket ditukar dibandingkan dengan e-tiket terjual. Tap Masuk/Keluar adalah catatan akses; gunakan angka di dalam venue untuk melihat jumlah saat ini. Data diperbarui otomatis saat online dan mungkin tertinggal saat offline.',
        },
      },
      {
        element: '[data-scanner-guide="dashboard-activity"]',
        popover: {
          title: 'Aktivitas terakhir',
          description:
            'Bagian ini menampilkan hingga lima aktivitas scanner terbaru yang berhasil tercatat untuk acara aktif. Pilih Daftar tiket untuk meninjau data tiket lebih lanjut.',
        },
      },
    ]),
  },
  {
    id: 'ticket-list-v2',
    title: 'Cari tiket',
    description: 'Buka tab Tiket Fisik, lalu lihat pencarian dan filter.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="tab-wristbands"]',
        advanceOn: { event: 'click', strict: true },
        disableActiveInteraction: false,
        focus: 'element',
        popover: {
          title: 'Buka daftar tiket',
          description: 'Di sini Anda dapat meninjau e-tiket dan tiket fisik.',
          instruction: 'Ketuk Daftar Tiket untuk melanjutkan.',
        },
      },
      {
        element: '[data-scanner-guide="ticket-list-tabs"]',
        waitForElement: 1500,
        popover: {
          title: 'Pilih jenis tiket',
          description:
            'E-tiket dan tiket fisik ditampilkan di tab terpisah karena status dan detailnya berbeda.',
        },
      },
      {
        element: '[data-scanner-guide="ticket-physical-tab"]',
        advanceOn: { event: 'click', strict: true },
        disableActiveInteraction: false,
        focus: 'element',
        popover: {
          title: 'Lihat tiket fisik',
          description: 'Tab ini menampilkan tiket fisik yang dibuat untuk acara aktif.',
          instruction: 'Ketuk Tiket Fisik untuk melihat daftarnya.',
        },
      },
      {
        element: '[data-scanner-guide="ticket-search"]',
        waitForElement: 1500,
        popover: {
          title: 'Cari tiket',
          description:
            'Cari tiket fisik menggunakan kode tiket, nama pemegang, atau invoice. Panduan tidak mengisi atau mengirim pencarian.',
        },
      },
      {
        element: '[data-scanner-guide="ticket-filters"]',
        popover: {
          title: 'Saring berdasarkan status',
          description:
            'Filter seperti Di Dalam, Aktif, Keluar, dan Void membantu mempersempit daftar. Mengubah filter hanya membaca daftar tiket.',
        },
      },
    ]),
  },
  {
    id: 'scan-gate',
    title: 'Pahami pemindaian gate',
    description: 'Kenali mode, kamera, dan input kode manual tanpa scan tiket.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="tab-scan"]',
        advanceOn: { event: 'click', strict: true },
        disableActiveInteraction: false,
        focus: 'element',
        popover: {
          title: 'Buka menu Scan',
          description:
            'Menu ini digunakan untuk memeriksa tiket sesuai mode operasional yang dipilih. Panduan tidak memindai atau mengirim kode.',
          instruction: 'Ketuk Scan untuk melanjutkan.',
        },
      },
      {
        element: '[data-scanner-guide="scan-mode"]',
        waitForElement: 1500,
        popover: {
          title: 'Periksa mode gate',
          description:
            'Label ini menunjukkan mode aktif: Gate Masuk, Gate Keluar, atau Tukar E-tiket. Pastikan mode sesuai tugas sebelum mulai scan.',
        },
      },
      {
        element: '[data-scanner-guide="camera-frame"]',
        popover: {
          title: 'Arahkan QR ke bingkai',
          description:
            'Saat bertugas, posisikan QR tiket di dalam bingkai kamera. Untuk mencoba kamera tanpa membaca QR, gunakan Coba demo kamera dari menu Opsi.',
        },
      },
      {
        element: '[data-scanner-guide="manual-code"]',
        popover: {
          title: 'Input kode manual',
          description:
            'Gunakan pilihan ini bila QR tidak dapat dipindai. Kode baru diperiksa setelah Anda memasukkannya dan mengirim formulir.',
        },
      },
    ]),
  },
  {
    id: 'scan-eticket',
    title: 'Pahami penukaran e-tiket',
    description: 'Penjelasan alur penukaran tanpa memindai tiket sungguhan.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="tab-scan"]',
        advanceOn: { event: 'click', strict: true },
        disableActiveInteraction: false,
        focus: 'element',
        popover: {
          title: 'Menu penukaran e-tiket',
          description:
            'Pilih mode Tukar E-tiket untuk mencari pesanan dan memproses penukaran. Panduan ini menjelaskan alurnya tanpa membuka kamera atau memindai kode.',
          instruction: 'Ketuk Scan untuk melihat menu operasional.',
        },
      },
      {
        popover: {
          title: 'Periksa detail sebelum menukar',
          description:
            'Setelah kode pesanan ditemukan, periksa detail pembeli, sisa tiket, dan jumlah yang dipilih sebelum melanjutkan proses penukaran.',
        },
      },
    ]),
  },
  {
    id: 'offline-scan-results',
    title: 'Pahami scan offline',
    description: 'Penjelasan tentang antrean dan hasil setelah koneksi pulih.',
    tour: scannerTour([
      {
        element: '[data-scanner-guide="tab-scan"]',
        advanceOn: { event: 'click', strict: true },
        disableActiveInteraction: false,
        focus: 'element',
        popover: {
          title: 'Scan offline masuk antrean',
          description:
            'Saat koneksi terputus, hasil scan tersimpan di perangkat dan berstatus belum tervalidasi. Pesan antrean menunjukkan jumlah scan yang menunggu.',
        },
      },
      {
        popover: {
          title: 'Periksa hasil setelah online',
          description:
            'Setelah koneksi pulih, hasil sinkronisasi menunjukkan scan yang berhasil atau ditolak. Periksa hasil pada banner sebelum mengulangi scan.',
        },
      },
    ]),
  },
];

interface ScannerGuideChecklistProps {
  userId: string;
  onReady: (open: () => void) => void;
}

export function ScannerGuideChecklist({
  userId,
  onReady,
}: ScannerGuideChecklistProps) {
  useEffect(() => {
    if (!userId) return;

    const storageKey = `hectix_scanner_guides:${userId}:${GUIDE_ID}`;
    let savedProgress: string[] = [];
    try {
      savedProgress = parseCompletedScannerGuides(
        localStorage.getItem(storageKey),
      );
    } catch {
      // Keep the guide usable when browser storage is unavailable.
    }

    const guideChecklist = checklist({
      id: GUIDE_ID,
      title: 'Panduan Scanner',
      description:
        'Progres tersimpan di browser ini. Centang berarti panduan selesai, bukan penilaian kemampuan.',
      progressText: '{{done}} dari {{total}} selesai',
      launcher: false,
      position: 'bottom-right',
      offset: { y: 72 },
      className: 'hectix-scanner-guides',
      completed: savedProgress,
      items: SCANNER_GUIDES,
      onProgress: ({ completed }) => {
        try {
          localStorage.setItem(storageKey, JSON.stringify(completed));
        } catch {
          // Guide completion is non-critical if browser storage is unavailable.
        }
      },
    });

    onReady(() => {
      if (!guideChecklist.isVisible()) guideChecklist.show();
      guideChecklist.open();
      requestAnimationFrame(() => {
        const panel = document.getElementById(`driver-checklist-${GUIDE_ID}`);
        panel
          ?.querySelector<HTMLButtonElement>('.driver-checklist-close-btn')
          ?.setAttribute('aria-label', 'Tutup panduan');
        panel
          ?.querySelector<HTMLElement>('.driver-checklist-item-trigger')
          ?.focus();
      });
    });

    return () => {
      guideChecklist.hide();
      onReady(() => {});
    };
  }, [onReady, userId]);

  return null;
}
