import type { PhysicalWristband, WristbandStatus } from '../types/scanner.ts';

export interface RawPhysicalTicket {
  id: string;
  code: string;
  validityStatus: string;
  usageState: string;
  orderRef: string | null;
  customerName: string | null;
  batchName: string | null;
  activatedAt: string | null;
  activatedByName?: string | null;
  lastActorName?: string | null;
}

export function mapPhysicalTicketRow(t: RawPhysicalTicket): PhysicalWristband {
  let status: WristbandStatus = 'active';
  if (t.validityStatus === 'VOID' || t.validityStatus === 'REVOKED') status = 'void';
  else if (t.validityStatus === 'STOCK') status = 'stock';
  else if (t.usageState === 'INSIDE') status = 'inside';
  else if (t.usageState === 'EXITED') status = 'outside';

  const scannerName =
    (t.lastActorName && t.lastActorName !== '-' ? t.lastActorName : '') || '-';

  return {
    id: t.id,
    code: t.code,
    status,
    holderName: t.customerName || 'Pemegang Tiket',
    scannerName,
    orderRef: t.orderRef || '-',
    tierName: t.batchName || 'Tiket Fisik',
    redeemedAt: t.activatedAt ?? '-',
  };
}
