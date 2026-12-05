/* Personal-copy watermark for the PDF ebooks.
   Adds a small grey line at the bottom of every page with the buyer's
   email and the order reference, and the same data in the PDF metadata.
   Generated at download time: the file in the "books" store stays clean. */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const LABEL = {
  it: (who, ref) => `Copia personale di ${who} · ordine ${ref} · navaeditore.com`,
  en: (who, ref) => `Personal copy for ${who} · order ${ref} · navaeditore.com`,
};

/** Helvetica (WinAnsi) can't encode every character: replace the rest. */
function winAnsi(text) {
  return text.replace(/[^\x20-\x7E -ÿ·]/g, '?');
}

/**
 * @param {ArrayBuffer} pdfBytes
 * @param {{ email?: string, ref: string, lang?: string }} who
 * @returns {Promise<Uint8Array>}
 */
export async function watermarkPdf(pdfBytes, { email, ref, lang }) {
  const doc = await PDFDocument.load(pdfBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const label = LABEL[lang] ?? LABEL.en;
  // Orders written before the watermark existed have no email.
  const text = winAnsi(email ? label(email, ref) : label('—', ref));
  const size = 6.5;
  const width = font.widthOfTextAtSize(text, size);

  for (const page of doc.getPages()) {
    const { width: w } = page.getSize();
    page.drawText(text, {
      x: Math.max(12, (w - width) / 2),
      y: 9,
      size,
      font,
      color: rgb(0.55, 0.55, 0.55),
    });
  }

  doc.setSubject(text);
  doc.setKeywords(['Nava Editore', ref]);
  return doc.save();
}
