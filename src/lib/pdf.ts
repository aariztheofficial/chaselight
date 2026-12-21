import { outstandingCents, paymentStatus, daysPastDue } from './aging';
import { formatCents, formatDate, formatMoney } from './format';
import { bytesToBase64, pdfFromJpeg, safeFileName } from './pdfWriter';
import type { InvoiceOverview, Payment } from '../types';

export interface PdfBusiness {
  name: string;
  address?: string;
  email?: string;
  phone?: string;
}

export interface InvoicePdfInput {
  inv: InvoiceOverview;
  payments: Payment[];
  business: PdfBusiness;
  today: string;
}

const W = 1240;
const H = 1754;
const M = 92;
const FONT = '"Manrope Variable", "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif';
const ORANGE = '#FF6A00';
const INK = '#16171B';
const MUTE = '#6B6F7B';
const LINE = '#E4E5EA';

type Ctx = CanvasRenderingContext2D;

function setFont(ctx: Ctx, size: number, weight = 500) {
  ctx.font = `${weight} ${size}px ${FONT}`;
}

function wrap(ctx: Ctx, text: string, maxWidth: number, maxLines = 99): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      // Break very long words (for example URLs) so they never run off the page.
      let w = word;
      while (ctx.measureText(w).width > maxWidth) {
        let cut = w.length - 1;
        while (cut > 1 && ctx.measureText(w.slice(0, cut)).width > maxWidth) cut--;
        if (line) { out.push(line); line = ''; }
        out.push(w.slice(0, cut));
        w = w.slice(cut);
      }
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/\s+\S*$/, '')}…`;
    return kept;
  }
  return out;
}

function draw(ctx: Ctx, str: string, x: number, y: number, o: { size: number; weight?: number; color?: string; align?: CanvasTextAlign }) {
  setFont(ctx, o.size, o.weight ?? 500);
  ctx.fillStyle = o.color ?? INK;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function statusLabel(inv: InvoiceOverview, today: string): { text: string; color: string; bg: string } {
  const s = paymentStatus(inv);
  if (s === 'paid') return { text: 'PAID', color: '#17744A', bg: '#E3F4EB' };
  if (daysPastDue(inv, today) > 0) return { text: 'OVERDUE', color: '#C3281C', bg: '#FDEBE9' };
  if (s === 'partial') return { text: 'PART PAID', color: '#A85200', bg: '#FFF0DE' };
  return { text: 'UNPAID', color: '#3F4350', bg: '#EEF0F3' };
}

/** Draws the invoice onto a canvas. Because the browser draws the text, every language and script prints correctly. */
export function drawInvoice(ctx: Ctx, input: InvoicePdfInput): void {
  const { inv, payments, business, today } = input;
  const owed = outstandingCents(inv);
  const status = paymentStatus(inv);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  const bar = ctx.createLinearGradient(0, 0, W, 0);
  bar.addColorStop(0, '#FF9448');
  bar.addColorStop(0.55, ORANGE);
  bar.addColorStop(1, 'rgba(255,106,0,0.15)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, 16);

  // Header: business on the left, invoice title on the right
  let y = 120;
  setFont(ctx, 44, 800);
  for (const line of wrap(ctx, business.name || 'Invoice', 600, 2)) {
    draw(ctx, line, M, y, { size: 44, weight: 800 });
    y += 52;
  }
  const details = [business.address, business.email, business.phone].filter(Boolean) as string[];
  setFont(ctx, 23, 500);
  for (const d of details) {
    for (const line of wrap(ctx, d, 600, 3)) {
      draw(ctx, line, M, y, { size: 23, color: MUTE });
      y += 32;
    }
  }
  const leftBottom = y;

  draw(ctx, 'INVOICE', W - M, 128, { size: 60, weight: 800, color: ORANGE, align: 'right' });
  draw(ctx, `No. ${inv.invoice_number}`, W - M, 176, { size: 28, weight: 600, align: 'right' });
  const st = statusLabel(inv, today);
  setFont(ctx, 22, 800);
  const pw = ctx.measureText(st.text).width + 44;
  ctx.fillStyle = st.bg;
  ctx.beginPath();
  ctx.roundRect(W - M - pw, 198, pw, 44, 22);
  ctx.fill();
  draw(ctx, st.text, W - M - pw / 2, 228, { size: 22, weight: 800, color: st.color, align: 'center' });

  y = Math.max(leftBottom, 270) + 40;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();

  // Bill to and dates
  y += 56;
  draw(ctx, 'BILL TO', M, y, { size: 20, weight: 700, color: MUTE });
  draw(ctx, 'DETAILS', W - M - 330, y, { size: 20, weight: 700, color: MUTE });
  let ly = y + 46;
  setFont(ctx, 34, 700);
  for (const line of wrap(ctx, inv.client_name, 520, 2)) {
    draw(ctx, line, M, ly, { size: 34, weight: 700 });
    ly += 42;
  }
  for (const c of [inv.client_email, inv.client_phone].filter(Boolean) as string[]) {
    draw(ctx, c, M, ly, { size: 24, color: MUTE });
    ly += 34;
  }
  const rows: [string, string][] = [
    ['Invoice date', formatDate(inv.invoice_date)],
    ['Due date', formatDate(inv.due_date)],
    ['Currency', inv.currency],
  ];
  let ry = y + 46;
  for (const [k, v] of rows) {
    draw(ctx, k, W - M - 330, ry, { size: 24, color: MUTE });
    draw(ctx, v, W - M, ry, { size: 24, weight: 700, align: 'right' });
    ry += 42;
  }
  y = Math.max(ly, ry) + 44;

  // Items table
  ctx.fillStyle = '#F4F5F7';
  ctx.beginPath(); ctx.roundRect(M, y, W - 2 * M, 62, 12); ctx.fill();
  draw(ctx, 'DESCRIPTION', M + 24, y + 40, { size: 20, weight: 700, color: MUTE });
  draw(ctx, 'AMOUNT', W - M - 24, y + 40, { size: 20, weight: 700, color: MUTE, align: 'right' });
  y += 62 + 48;
  const desc = inv.description?.trim() || `Invoice ${inv.invoice_number}`;
  setFont(ctx, 28, 500);
  for (const line of wrap(ctx, desc, 700, 6)) {
    draw(ctx, line, M + 24, y, { size: 28 });
    y += 38;
  }
  draw(ctx, formatMoney(inv.amount, inv.currency), W - M - 24, y - 38, { size: 28, weight: 700, align: 'right' });
  y += 14;
  ctx.strokeStyle = LINE;
  ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();

  // Totals
  y += 56;
  const tx = W - M - 460;
  draw(ctx, 'Total', tx, y, { size: 26, color: MUTE });
  draw(ctx, formatMoney(inv.amount, inv.currency), W - M - 24, y, { size: 26, weight: 600, align: 'right' });
  y += 48;
  draw(ctx, 'Paid to date', tx, y, { size: 26, color: MUTE });
  draw(ctx, formatMoney(inv.paid_amount, inv.currency), W - M - 24, y, { size: 26, weight: 600, align: 'right' });
  y += 30;
  ctx.fillStyle = status === 'paid' ? '#E3F4EB' : '#FFF0DE';
  ctx.beginPath(); ctx.roundRect(tx - 24, y, 460 + 24 + 0, 96, 16); ctx.fill();
  draw(ctx, status === 'paid' ? 'Paid in full' : 'Balance due', tx, y + 58, { size: 28, weight: 800, color: status === 'paid' ? '#17744A' : '#A85200' });
  draw(ctx, formatCents(owed, inv.currency), W - M - 24, y + 62, { size: 40, weight: 800, color: status === 'paid' ? '#17744A' : ORANGE, align: 'right' });
  y += 96 + 60;

  // Payment history
  if (payments.length > 0) {
    draw(ctx, 'PAYMENTS RECEIVED', M, y, { size: 20, weight: 700, color: MUTE });
    y += 12;
    const shown = payments.slice(0, 6);
    for (const p of shown) {
      y += 42;
      draw(ctx, formatDate(p.paid_on), M, y, { size: 24 });
      if (p.note) draw(ctx, p.note.slice(0, 40), M + 260, y, { size: 24, color: MUTE });
      draw(ctx, formatMoney(p.amount, inv.currency), W - M, y, { size: 24, weight: 600, align: 'right' });
    }
    if (payments.length > shown.length) {
      y += 40;
      draw(ctx, `+ ${payments.length - shown.length} more payments`, M, y, { size: 22, color: MUTE });
    }
    y += 56;
  }

  if (inv.payment_link) {
    draw(ctx, 'PAY ONLINE', M, y, { size: 20, weight: 700, color: MUTE });
    setFont(ctx, 24, 600);
    for (const line of wrap(ctx, inv.payment_link, W - 2 * M, 3)) {
      y += 38;
      draw(ctx, line, M, y, { size: 24, weight: 600, color: ORANGE });
    }
    y += 52;
  }

  if (inv.notes) {
    draw(ctx, 'NOTES', M, y, { size: 20, weight: 700, color: MUTE });
    setFont(ctx, 24, 500);
    for (const line of wrap(ctx, inv.notes, W - 2 * M, 6)) {
      y += 36;
      draw(ctx, line, M, y, { size: 24, color: '#3F4350' });
    }
  }

  // Footer
  ctx.strokeStyle = LINE;
  ctx.beginPath(); ctx.moveTo(M, H - 120); ctx.lineTo(W - M, H - 120); ctx.stroke();
  draw(ctx, 'Thank you for your business.', M, H - 70, { size: 24, weight: 600 });
  draw(ctx, 'Created with ChaseLight', W - M, H - 70, { size: 22, color: MUTE, align: 'right' });
}

export async function buildInvoicePdf(input: InvoicePdfInput): Promise<{ bytes: Uint8Array; fileName: string }> {
  try {
    await document.fonts?.load(`700 30px ${FONT}`);
  } catch {
    // The fallback font is used. The PDF still works.
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create the PDF. Try Chrome.');
  drawInvoice(ctx, input);

  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('Your browser could not create the PDF. Try Chrome.');
  const jpeg = new Uint8Array(await blob.arrayBuffer());
  const bytes = pdfFromJpeg(jpeg, W, H, `Invoice ${input.inv.invoice_number}`);
  return { bytes, fileName: `${safeFileName(`Invoice-${input.inv.invoice_number}-${input.inv.client_name}`)}.pdf` };
}

export function downloadPdf(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export { bytesToBase64 };
