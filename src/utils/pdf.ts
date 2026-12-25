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
    wrapper.style.padding = '0 0 8px 0';
    wrapper.style.margin = '0';
    wrapper.style.boxSizing = 'border-box';
    wrapper.style.zIndex = '-1';

    // Only prepend fallback header if NOT ceramah (ceramah already renders its own green block header)
    if (mode === 'penyuluh') {
      const header = document.createElement('div');
      header.setAttribute('data-pdf-atomic', 'true');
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
      header.setAttribute('data-pdf-atomic', 'true');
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

  const waitForImagesAndLayout = async (wrapper: HTMLElement) => {
    const imgs = Array.from(wrapper.querySelectorAll<HTMLImageElement>('img'));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          });
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => undefined);
        }
      })
    );
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
  };

  const computeSlices = (wrapper: HTMLElement, totalCssHeight: number) => {
    const wrapperRect = wrapper.getBoundingClientRect();

    // Elements that MUST stay intact on one page (never split internally)
    const atomicSelectors = [
      '[data-pdf-atomic]',
      '.break-inside-avoid',
      '[data-signature-block]',
      '[data-ceramah-kop]',
      '[data-ceramah-identity]',
      'img',
      'svg',
      'p[dir="rtl"]',
      'li[dir="rtl"]',
      '[dir="rtl"]',
      'tr',
      'thead',
      'h1',
      'h2',
      'h3',
      'blockquote',
      'pre',
      'hr',
      'figure',
    ].join(', ');

    interface Span {
      top: number;
      bottom: number;
      pad: number;
    }

    const atomicNodes = Array.from(wrapper.querySelectorAll<HTMLElement>(atomicSelectors));
    const atomicSet = new Set<HTMLElement>(atomicNodes);

    const isInsideAtomic = (el: HTMLElement): boolean => {
      let cur = el.parentElement;
      while (cur && cur !== wrapper) {
        if (atomicSet.has(cur)) return true;
        cur = cur.parentElement;
      }
      return false;
    };

    const topLevelAtomics = atomicNodes.filter((el) => !isInsideAtomic(el));

    // Only keep spans that can actually fit on a single page; oversized blocks gracefully fall back to line breaks
    const forbiddenSpans: Span[] = [];
    const safeRanges: Array<{ start: number; end: number }> = [];

    const registerAtomic = (el: HTMLElement, extraPad: number) => {
      const r = el.getBoundingClientRect();
      const top = r.top - wrapperRect.top;
      const bottom = r.bottom - wrapperRect.top;
      const height = bottom - top;
      if (height <= 0) return;

      if (height < cssPageHeight - 16) {
        forbiddenSpans.push({
          top: Math.max(0, top - extraPad),
          bottom: Math.min(totalCssHeight, bottom + extraPad),
          pad: extraPad,
        });
      }
    };

    topLevelAtomics.forEach((el) => {
      const isArabic =
        el.getAttribute('dir') === 'rtl' ||
        el.classList.contains('font-arabic') ||
        Boolean(el.querySelector('[dir="rtl"]'));
      const isSignature = el.hasAttribute('data-signature-block');
      // Add extra breathing pad for Arabic harakat/tashkeel and signature block
      const pad = isArabic ? 4 : isSignature ? 6 : 2;
      registerAtomic(el, pad);
    });

    // Also forbid slicing through individual lines of non-atomic paragraphs / list items
    const textContainers = Array.from(wrapper.querySelectorAll<HTMLElement>('p, li'));
    textContainers.forEach((container) => {
      if (atomicSet.has(container) || isInsideAtomic(container)) return;
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (!node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const rects = Array.from(range.getClientRects());
        rects.forEach((rect) => {
          if (rect.height < 4 || rect.width < 1) return;
          const top = rect.top - wrapperRect.top;
          const bottom = rect.bottom - wrapperRect.top;
          if (bottom - top < cssPageHeight - 20) {
            forbiddenSpans.push({
              top: Math.max(0, top - 1),
              bottom: Math.min(totalCssHeight, bottom + 1),
              pad: 1,
            });
          }
        });
      }
    });

    // Keep headings glued to the first element right after them (prevent orphan headings)
    const headings = Array.from(wrapper.querySelectorAll<HTMLElement>('h1, h2, h3'));
    headings.forEach((h) => {
      if (isInsideAtomic(h)) return;
      const next = h.nextElementSibling as HTMLElement | null;
      if (!next) return;
      const hRect = h.getBoundingClientRect();
      const nRect = next.getBoundingClientRect();
      const top = hRect.top - wrapperRect.top;
      const nextBottom = nRect.bottom - wrapperRect.top;
      // Glue heading to a short next element (or at least first 48px of a tall paragraph)
      const glueEnd =
        nextBottom - top < cssPageHeight * 0.65
          ? nextBottom
          : Math.min(nextBottom, nRect.top - wrapperRect.top + 48);
      if (glueEnd > top && glueEnd - top < cssPageHeight - 16) {
        forbiddenSpans.push({
          top: Math.max(0, top - 2),
          bottom: Math.min(totalCssHeight, glueEnd + 2),
          pad: 2,
        });
      }
    });

    // Merge overlapping forbidden spans so gaps between them are guaranteed 100% clean whitespace
    const sorted = forbiddenSpans.sort((a, b) => a.top - b.top);
    const merged: Array<{ top: number; bottom: number }> = [];
    for (const span of sorted) {
      const last = merged[merged.length - 1];
      if (!last || span.top > last.bottom + 0.5) {
        merged.push({ top: span.top, bottom: span.bottom });
      } else {
        last.bottom = Math.max(last.bottom, span.bottom);
      }
    }

    // Extract clean whitespace bands between atomic/line spans
    let prevBottom = 0;
    for (const span of merged) {
      if (span.top > prevBottom + 0.5) {
        safeRanges.push({ start: prevBottom, end: span.top });
      }
      prevBottom = Math.max(prevBottom, span.bottom);
    }
    if (totalCssHeight > prevBottom + 0.5) {
      safeRanges.push({ start: prevBottom, end: totalCssHeight });
    }

    // Prefer exact midpoints inside safe whitespace gaps (zero border slivers or clipped harakat)
    const candidateYs: number[] = [];
    for (const gap of safeRanges) {
      if (gap.end <= gap.start) continue;
      const mid = Math.round((gap.start + gap.end) / 2);
      if (mid > 0 && mid < totalCssHeight) {
        candidateYs.push(mid);
      }
      // For very tall whitespace gaps, also allow cutting near bottom edge of gap
      if (gap.end - gap.start > 16) {
        const lower = Math.floor(gap.end - 3);
        if (lower > mid) candidateYs.push(lower);
      }
    }
    candidateYs.sort((a, b) => a - b);

    const sliceRanges: Array<{ startCss: number; endCss: number }> = [];
    let cursorCss = 0;

    while (cursorCss < totalCssHeight - 2) {
      const maxEnd = cursorCss + cssPageHeight;
      if (maxEnd >= totalCssHeight) {
        sliceRanges.push({ startCss: cursorCss, endCss: totalCssHeight });
        break;
      }

      // First try a comfortable break in [55%, 100%] of the page height
      let chosen = -1;
      for (let i = candidateYs.length - 1; i >= 0; i--) {
        const y = candidateYs[i];
        if (y <= maxEnd && y >= cursorCss + cssPageHeight * 0.55) {
          chosen = y;
          break;
        }
      }

      // If an indivisible tall block (e.g. signature block or Arabic doa) crosses maxEnd,
      // step further back down to [20%, 55%] so the ENTIRE block moves cleanly to the next page!
      if (chosen <= cursorCss) {
        for (let i = candidateYs.length - 1; i >= 0; i--) {
          const y = candidateYs[i];
          if (y <= maxEnd && y >= cursorCss + cssPageHeight * 0.2) {
            chosen = y;
            break;
          }
        }
      }

      // Absolute last resort: any safe whitespace break strictly after cursorCss
      if (chosen <= cursorCss) {
        for (let i = candidateYs.length - 1; i >= 0; i--) {
          const y = candidateYs[i];
          if (y <= maxEnd && y > cursorCss + 8) {
            chosen = y;
            break;
          }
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
    // using actual slice count (not just raw scrollHeight) so signature & Arabic blocks never push onto page 3
    let chosenCompact = 0;
    if (isCeramah) {
      for (const tier of [0, 1, 2, 3]) {
        const testWrapper = buildWrapper(tier);
        await waitForImagesAndLayout(testWrapper);
        const estHeight = testWrapper.scrollHeight;
        const estSlices = computeSlices(testWrapper, estHeight);
        document.body.removeChild(testWrapper);
        chosenCompact = tier;
        if (estSlices.length <= 2) {
          break;
        }
      }
    }

    activeWrapper = buildWrapper(chosenCompact);
    await waitForImagesAndLayout(activeWrapper);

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

      const sy = Math.max(0, Math.round(slice.startCss * scale));
      const maxSh = canvas.height - sy;
      const sh = Math.max(1, Math.min(maxSh, Math.round((slice.endCss - slice.startCss) * scale)));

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
