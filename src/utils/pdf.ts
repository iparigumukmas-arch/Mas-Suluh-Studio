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
 * Generates and downloads a crisp PDF from a rendered studio document element.
 * For /ceramah mode: uses F4 (215mm x 330mm) with exact margins (top 2cm, left 2.5cm, bottom 1.5cm, right 1.5cm),
 * preserves the green block header "NASKAH BIMBINGAN DAN PENYULUHAN", colon-aligned identity table,
 * RTL Arabic Amiri typography, and auto-calibrates density to fit cleanly in 2 F4 pages.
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

  const isCeramah = mode === 'ceramah';
  const pageWidthMm = isCeramah ? 215 : 210;
  const pageHeightMm = isCeramah ? 330 : 297;

  // Exact requested margins for Ceramah: atas 2cm, kiri 2.5cm, bawah 1.5cm, kanan 1.5cm
  const marginTopMm = isCeramah ? 20 : 14;
  const marginLeftMm = isCeramah ? 25 : 14;
  const marginBottomMm = isCeramah ? 15 : 16;
  const marginRightMm = isCeramah ? 15 : 14;

  const usableWidthMm = pageWidthMm - marginLeftMm - marginRightMm; // 175mm for F4 ceramah, 182mm for A4 others
  const usableHeightMm = pageHeightMm - marginTopMm - marginBottomMm; // 295mm for F4 ceramah, 267mm for A4 others
  const contentHeightMm = isCeramah ? usableHeightMm - 4 : usableHeightMm;

  const cssWidth = Math.round((usableWidthMm / 25.4) * 96); // ~643px for 170mm, ~688px for 182mm
  const cssPageHeight = (contentHeightMm / usableWidthMm) * cssWidth;

  const buildWrapper = (compactLevel: number) => {
    const wrapper = document.createElement('div');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-10000px';
    wrapper.style.top = '0';
    wrapper.style.width = `${cssWidth}px`;
    wrapper.style.background = '#FFFFFF';
    wrapper.style.color = '#1F1C18';
    wrapper.style.fontFamily = '"Plus Jakarta Sans", system-ui, sans-serif';
    wrapper.style.padding = '0';
    wrapper.style.margin = '0';
    wrapper.style.boxSizing = 'border-box';
    wrapper.style.zIndex = '-1';

    // Only prepend fallback header if NOT ceramah (ceramah already renders its own green block header)
    if (mode === 'penyuluh') {
      const header = document.createElement('div');
      header.style.backgroundColor = '#143A2F';
      header.style.color = '#FFFFFF';
      header.style.textAlign = 'center';
      header.style.padding = '10px 16px';
      header.style.marginBottom = '18px';
      header.innerHTML = `
        <div style="font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
          NASKAH BIMBINGAN DAN PENYULUHAN
        </div>
      `;
      wrapper.appendChild(header);
    } else if (!isCeramah) {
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
    clone.querySelectorAll('.no-print, button').forEach((el) => el.remove());
    clone.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((el) => {
      el.style.overflow = 'visible';
    });
    clone.querySelectorAll<HTMLElement>('table:not([data-ceramah-identity])').forEach((el) => {
      el.style.minWidth = '0';
      el.style.width = '100%';
      el.style.fontSize = '11px';
    });
    clone.querySelectorAll<HTMLElement>('pre').forEach((el) => {
      el.style.whiteSpace = 'pre-wrap';
      el.style.wordBreak = 'break-word';
      el.style.fontSize = '10.5px';
    });

    // Apply balanced typography tiers for /ceramah so ~4500 chars fit cleanly in 2 F4 pages
    if (isCeramah) {
      const fontSize =
        compactLevel === 0
          ? '12.8px'
          : compactLevel === 1
            ? '11.6px'
            : compactLevel === 2
              ? '10.6px'
              : '9.8px';
      const lineHeight =
        compactLevel === 0
          ? '1.58'
          : compactLevel === 1
            ? '1.46'
            : compactLevel === 2
              ? '1.36'
              : '1.28';
      const arabicSize =
        compactLevel === 0
          ? '20px'
          : compactLevel === 1
            ? '18px'
            : compactLevel === 2
              ? '16.5px'
              : '15px';

      clone.querySelectorAll<HTMLElement>('.idaps-prose, .idaps-prose p, .idaps-prose li').forEach((el) => {
        el.style.fontSize = fontSize;
        el.style.lineHeight = lineHeight;
      });
      clone.querySelectorAll<HTMLElement>('.idaps-prose p').forEach((el) => {
        el.style.marginTop = compactLevel === 0 ? '7px' : compactLevel === 1 ? '5px' : '3px';
        el.style.marginBottom = compactLevel === 0 ? '7px' : compactLevel === 1 ? '5px' : '3px';
      });
      clone.querySelectorAll<HTMLElement>('p[dir="rtl"]').forEach((el) => {
        el.style.fontSize = arabicSize;
        el.style.lineHeight = compactLevel >= 2 ? '1.72' : '1.88';
        el.style.padding = compactLevel === 0 ? '9px 12px' : compactLevel === 1 ? '6px 10px' : '4px 8px';
        el.style.marginTop = compactLevel >= 2 ? '4px' : '6px';
        el.style.marginBottom = compactLevel >= 2 ? '4px' : '6px';
      });
      clone.querySelectorAll<HTMLElement>('[data-ceramah-kop]').forEach((el) => {
        el.style.marginBottom = compactLevel >= 2 ? '10px' : '16px';
      });
      clone.querySelectorAll<HTMLElement>('h1').forEach((el) => {
        el.style.marginBottom = compactLevel >= 2 ? '10px' : '16px';
      });
      clone.querySelectorAll<HTMLElement>('[data-ceramah-identity]').forEach((el) => {
        el.style.fontSize = compactLevel === 0 ? '12.5px' : compactLevel === 1 ? '11.5px' : '10.6px';
        el.style.marginBottom = compactLevel >= 2 ? '8px' : '14px';
      });
      clone.querySelectorAll<HTMLElement>('[data-signature-block]').forEach((el) => {
        el.style.marginTop = compactLevel === 0 ? '24px' : compactLevel === 1 ? '16px' : '10px';
      });
    }

    clone.style.maxWidth = 'none';
    clone.style.width = '100%';
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);
    return wrapper;
  };

  const computeSlices = (wrapper: HTMLElement, totalCssHeight: number) => {
    const wrapperRect = wrapper.getBoundingClientRect();
    const safeBreakYs = new Set<number>([0]);
    const blocks = wrapper.querySelectorAll<HTMLElement>(
      'h1, h2, h3, p, li, tr, blockquote, pre, hr, [data-signature-block], [data-ceramah-kop], [data-ceramah-identity], .idaps-prose > *'
    );
    blocks.forEach((b) => {
      const r = b.getBoundingClientRect();
      const top = Math.round(r.top - wrapperRect.top);
      const bottom = Math.round(r.bottom - wrapperRect.top);
      if (top > 0) safeBreakYs.add(top);
      if (bottom > 0) safeBreakYs.add(bottom);
    });
    const sortedBreaks = Array.from(safeBreakYs).sort((a, b) => a - b);

    const sliceRanges: Array<{ startCss: number; endCss: number }> = [];
    let cursorCss = 0;

    while (cursorCss < totalCssHeight - 2) {
      const maxEnd = cursorCss + cssPageHeight;
      if (maxEnd >= totalCssHeight) {
        sliceRanges.push({ startCss: cursorCss, endCss: totalCssHeight });
        break;
      }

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

    return sliceRanges;
  };

  let activeWrapper: HTMLElement | null = null;
  try {
    // Pick the cleanest density tier so /ceramah fits cleanly within 2 F4 pages
    let chosenCompact = 0;
    if (isCeramah) {
      for (const tier of [0, 1, 2, 3]) {
        const testWrapper = buildWrapper(tier);
        await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
        const estHeight = testWrapper.scrollHeight;
        document.body.removeChild(testWrapper);
        chosenCompact = tier;
        if (estHeight <= cssPageHeight * 2 - 4) {
          break;
        }
      }
    }

    activeWrapper = buildWrapper(chosenCompact);
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

    const scale = 2;
    const canvas = await html2canvas(activeWrapper, {
      scale,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false,
      width: cssWidth,
      windowWidth: cssWidth,
    });

    const totalCssHeight = canvas.height / scale;
    const sliceRanges = computeSlices(activeWrapper, totalCssHeight);

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: isCeramah ? [pageWidthMm, pageHeightMm] : 'a4',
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

      pdf.addImage(imgData, 'JPEG', marginLeftMm, marginTopMm, usableWidthMm, sliceHeightMm);

      // Subtle page numbering centered/aligned inside bottom margin
      const footerY = pageHeightMm - (isCeramah ? 7 : 7.5);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(120, 112, 100);
      if (!isCeramah) {
        pdf.setDrawColor(228, 223, 213);
        pdf.setLineWidth(0.2);
        pdf.line(marginLeftMm, pageHeightMm - 11.5, pageWidthMm - marginRightMm, pageHeightMm - 11.5);
        pdf.text(
          `${profile.brandName || 'Mas Suluh'} · ${profile.unitKerja || 'KUA Gumukmas'}`,
          marginLeftMm,
          footerY
        );
      }
      pdf.text(
        `Halaman ${idx + 1} dari ${totalPages}`,
        pageWidthMm - marginRightMm,
        footerY,
        { align: 'right' }
      );
    });

    const filename = `${mode}-${slugifyFilename(title)}.pdf`;
    pdf.save(filename);
  } finally {
    if (activeWrapper && document.body.contains(activeWrapper)) {
      document.body.removeChild(activeWrapper);
    }
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
