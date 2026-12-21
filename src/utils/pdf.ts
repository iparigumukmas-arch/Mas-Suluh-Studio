import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { PenyuluhProfile, StudioModeId } from '../types';
import { slugifyFilename } from './storage';

interface ExportPdfParams {
  element: HTMLElement;
  title: string;
  mode: StudioModeId;
  profile: PenyuluhProfile;
}

/**
 * Generates and downloads a crisp A4 multi-page PDF from a rendered studio document element.
 * Uses html2canvas-pro so Tailwind v4 colors and RTL Arabic Amiri typography render accurately,
 * and slices pages cleanly between blocks to avoid cutting lines of text or table rows.
 */
export async function exportElementToPdf({
  element,
  title,
  mode,
  profile,
}: ExportPdfParams): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Create an isolated offscreen A4-width print wrapper so screen layout never shifts
  const wrapper = document.createElement('div');
  wrapper.setAttribute('aria-hidden', 'true');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = '688px'; // ~182mm at 96dpi (A4 210mm minus 14mm margins each side)
  wrapper.style.background = '#FFFFFF';
  wrapper.style.color = '#1F1C18';
  wrapper.style.fontFamily = '"Plus Jakarta Sans", system-ui, sans-serif';
  wrapper.style.padding = '0';
  wrapper.style.margin = '0';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.zIndex = '-1';

  const showLetterhead = mode === 'ceramah' || mode === 'penyuluh';
  if (showLetterhead) {
    const header = document.createElement('div');
    header.style.textAlign = 'center';
    header.style.borderBottom = '2px solid #143A2F';
    header.style.paddingBottom = '14px';
    header.style.marginBottom = '22px';
    header.innerHTML = `
      <div style="font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#635C52;margin-bottom:4px;">
        Kantor Urusan Agama Kecamatan Gumukmas
      </div>
      <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:700;color:#143A2F;line-height:1.2;">
        ${escapeHtml(profile.unitKerja || 'KUA Gumukmas')} — ${escapeHtml(profile.brandName || 'Mas Suluh')}
      </div>
      <div style="font-size:11px;font-style:italic;color:#635C52;margin-top:4px;">
        “${escapeHtml(profile.tagline || 'Melayani dengan Ramah, Membimbing dengan Hikmah')}”
      </div>
    `;
    wrapper.appendChild(header);
  } else {
    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'baseline';
    header.style.borderBottom = '1px solid #E4DFD5';
    header.style.paddingBottom = '10px';
    header.style.marginBottom = '18px';
    header.innerHTML = `
      <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:18px;font-weight:600;color:#143A2F;">
        IDAPS Studio · ${escapeHtml(profile.brandName || 'Mas Suluh')}
      </div>
      <div style="font-size:10px;color:#94662A;font-family:'JetBrains Mono',monospace;">
        /${escapeHtml(mode)}
      </div>
    `;
    wrapper.appendChild(header);
  }

  const clone = element.cloneNode(true) as HTMLElement;
  // Remove interactive/non-print UI elements inside clone
  clone.querySelectorAll('.no-print, button').forEach((el) => el.remove());
  // Ensure full table width and no horizontal scroll clipping in PDF
  clone.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((el) => {
    el.style.overflow = 'visible';
  });
  clone.querySelectorAll<HTMLElement>('table').forEach((el) => {
    el.style.minWidth = '0';
    el.style.width = '100%';
    el.style.fontSize = '11.5px';
  });
  clone.querySelectorAll<HTMLElement>('pre').forEach((el) => {
    el.style.whiteSpace = 'pre-wrap';
    el.style.wordBreak = 'break-word';
    el.style.fontSize = '10.5px';
  });
  clone.style.maxWidth = 'none';
  clone.style.width = '100%';
  wrapper.appendChild(clone);

  document.body.appendChild(wrapper);

  try {
    // Allow browser a frame to apply layout & webfont metrics
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const marginXMm = 14;
    const marginTopMm = 14;
    const marginBottomMm = 16;
    const usableWidthMm = pageWidthMm - marginXMm * 2; // 182mm
    const usableHeightMm = pageHeightMm - marginTopMm - marginBottomMm; // 267mm

    const wrapperRect = wrapper.getBoundingClientRect();
    const cssWidth = wrapperRect.width || 688;
    const cssPageHeight = (usableHeightMm / usableWidthMm) * cssWidth;

    // Collect candidate safe break points (bottom of blocks) so we avoid slicing text lines or signatures
    const safeBreakYs = new Set<number>([0]);
    const blocks = wrapper.querySelectorAll<HTMLElement>(
      'h1, h2, h3, p, li, tr, blockquote, pre, hr, [data-signature-block], .idaps-prose > *'
    );
    blocks.forEach((b) => {
      const r = b.getBoundingClientRect();
      const top = Math.round(r.top - wrapperRect.top);
      const bottom = Math.round(r.bottom - wrapperRect.top);
      if (top > 0) safeBreakYs.add(top);
      if (bottom > 0) safeBreakYs.add(bottom);
    });
    const sortedBreaks = Array.from(safeBreakYs).sort((a, b) => a - b);

    const scale = 2;
    const canvas = await html2canvas(wrapper, {
      scale,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false,
      width: cssWidth,
      windowWidth: cssWidth,
    });

    const totalCssHeight = canvas.height / scale;
    const sliceRanges: Array<{ startCss: number; endCss: number }> = [];
    let cursorCss = 0;

    while (cursorCss < totalCssHeight - 2) {
      const maxEnd = cursorCss + cssPageHeight;
      if (maxEnd >= totalCssHeight) {
        sliceRanges.push({ startCss: cursorCss, endCss: totalCssHeight });
        break;
      }

      // Find the lowest safe break between cursorCss + 55% page height and maxEnd
      const minAcceptable = cursorCss + cssPageHeight * 0.55;
      let chosen = -1;
      for (let i = sortedBreaks.length - 1; i >= 0; i--) {
        const y = sortedBreaks[i];
        if (y <= maxEnd && y >= minAcceptable) {
          chosen = y;
          break;
        }
      }

      const endCss = chosen > cursorCss ? chosen : maxEnd;
      sliceRanges.push({ startCss: cursorCss, endCss });
      cursorCss = endCss;
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const totalPages = sliceRanges.length;

    sliceRanges.forEach((slice, idx) => {
      if (idx > 0) pdf.addPage();

      const sy = Math.round(slice.startCss * scale);
      const sh = Math.max(1, Math.round((slice.endCss - slice.startCss) * scale));

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sh;
      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
      }

      const imgData = pageCanvas.toDataURL('image/jpeg', 0.92);
      const sliceHeightMm = ((slice.endCss - slice.startCss) / cssWidth) * usableWidthMm;

      pdf.addImage(imgData, 'JPEG', marginXMm, marginTopMm, usableWidthMm, sliceHeightMm);

      // Subtle archival footer
      pdf.setDrawColor(228, 223, 213);
      pdf.setLineWidth(0.2);
      pdf.line(marginXMm, pageHeightMm - 11.5, pageWidthMm - marginXMm, pageHeightMm - 11.5);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(120, 112, 100);
      pdf.text(
        `${profile.brandName || 'Mas Suluh'} · ${profile.unitKerja || 'KUA Gumukmas'}`,
        marginXMm,
        pageHeightMm - 7.5
      );
      pdf.text(
        `Halaman ${idx + 1} dari ${totalPages}`,
        pageWidthMm - marginXMm,
        pageHeightMm - 7.5,
        { align: 'right' }
      );
    });

    const filename = `${mode}-${slugifyFilename(title)}.pdf`;
    pdf.save(filename);
  } finally {
    document.body.removeChild(wrapper);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
