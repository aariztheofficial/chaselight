/** Builds a one-page A4 PDF from a JPEG image. No libraries: a PDF is a small, simple file format. */
const enc = new TextEncoder();

function ascii(s: string): string {
  return s.replace(/[^\x20-\x7e]/g, '?').replace(/[()\\]/g, ' ');
}

function pdfDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

export function pdfFromJpeg(jpeg: Uint8Array, widthPx: number, heightPx: number, title: string, now: Date = new Date()): Uint8Array {
  const PW = 595.28;
  const PH = 841.89;
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (b: Uint8Array) => {
    chunks.push(b);
    length += b.length;
  };
  const text = (s: string) => push(enc.encode(s));
  const startObj = (n: number) => {
    offsets[n] = length;
    text(`${n} 0 obj\n`);
  };

  text('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // binary marker comment

  startObj(1);
  text('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2);
  text('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  startObj(3);
  text(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>\nendobj\n`,
  );
  startObj(4);
  text(
    `<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  text('\nendstream\nendobj\n');
  const content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  startObj(5);
  text(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
  startObj(6);
  text(`<< /Title (${ascii(title)}) /Producer (ChaseLight) /Creator (ChaseLight) /CreationDate (${pdfDate(now)}) >>\nendobj\n`);

  const xrefStart = length;
  text('xref\n0 7\n0000000000 65535 f \n');
  for (let i = 1; i <= 6; i++) text(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  text(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export function safeFileName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/\.{2,}/g, '.').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80) || 'invoice';
}
