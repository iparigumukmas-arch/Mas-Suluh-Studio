import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { PenyuluhProfile, StudioModeId } from '../types';
import { slugifyFilename } from './storage';

interface ExportPdfParams {
  element: HTMLElement;
  title: string;
  mode: StudioModeId;
  profile: PenyuluhProfile;
  docHeading?: string;
}

interface CeramahTierStyle {
  fontSize: string;
  lineHeight: string;
  arabicSize: string;
  arabicLineHeight: string;
  arabicPad: string;
  pMargin: string;
  blockGap: string;
  kopMargin: string;
  titleSize: string;
  titleMargin: string;
  identitySize: string;
  identityMargin: string;
  sigMarginTop: string;
}

const CERAMAH_TIERS: CeramahTierStyle[] = [
  {
    fontSize: '12.6px',
    lineHeight: '1.58',
    arabicSize: '12pt',
    arabicLineHeight: '2',
    arabicPad: '4px 0',
    pMargin: '6px',
    blockGap: '7px',
    kopMargin: '14px',
    titleSize: '21px',
    titleMargin: '12px',
    identitySize: '12.2px',
    identityMargin: '12px',
    sigMarginTop: '20px',
  },
  {
    fontSize: '11.6px',
    lineHeight: '1.48',
    arabicSize: '12pt',
    arabicLineHeight: '1.92',
    arabicPad: '3px 0',
    pMargin: '5px',
    blockGap: '5px',
    kopMargin: '11px',
    titleSize: '19.5px',
    titleMargin: '10px',
    identitySize: '11.4px',
    identityMargin: '10px',
    sigMarginTop: '14px',
  },
  {
    fontSize: '10.6px',
    lineHeight: '1.38',
    arabicSize: '12pt',
    arabicLineHeight: '1.85',
    arabicPad: '2px 0',
    pMargin: '4px',
    blockGap: '4px',
    kopMargin: '9px',
    titleSize: '18px',
    titleMargin: '8px',
    identitySize: '10.6px',
    identityMargin: '8px',
    sigMarginTop: '10px',
  },
  {
    fontSize: '9.8px',
    lineHeight: '1.32',
    arabicSize: '12pt',
    arabicLineHeight: '1.78',
    arabicPad: '2px 0',
    pMargin: '3px',
    blockGap: '3px',
    kopMargin: '7px',
    titleSize: '16.8px',
    titleMargin: '6px',
    identitySize: '10px',
    identityMargin: '6px',
    sigMarginTop: '8px',
  },
  {
    fontSize: '9.1px',
    lineHeight: '1.26',
    arabicSize: '12pt',
    arabicLineHeight: '1.72',
    arabicPad: '2px 0',
    pMargin: '2px',
    blockGap: '2px',
    kopMargin: '6px',
    titleSize: '15.5px',
    titleMargin: '5px',
    identitySize: '9.4px',
    identityMargin: '5px',
    sigMarginTop: '6px',
  },
];

/**
 * Generates and downloads a crisp PDF by packing intact DOM blocks into discrete page containers
 * and rendering EACH page separately via html2canvas.
 *
 * Why this never slices text on Android or desktop:
 * - Zero pixel slicing (no single giant canvas cut with sy/sh).
 * - Disables Android Chrome font-boosting (-webkit-text-size-adjust: 100%).
 * - Each page canvas is small & safe for mobile GPU/memory limits.
 * - Arabic RTL blocks, images, tables, headings, and the entire signature block stay 100% intact.
 * - If a page still renders slightly taller than the page box on any device, it scales gently to fit
 *   inside the page margins so nothing at the bottom is ever clipped.
 */
export async function exportElementToPdf({
  element,
  title,
  mode,
  profile,
  docHeading,
}: ExportPdfParams): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const isCeramah = mode === 'ceramah';
  const pageWidthMm = isCeramah ? 215 : 210; // F4 (215x330) for Ceramah, A4 (210x297) for others
  const pageHeightMm = isCeramah ? 330 : 297;

  // Exact margins for Ceramah: atas 2cm, kiri 2.5cm, bawah 1.5cm, kanan 1.5cm
  const marginTopMm = isCeramah ? 20 : 14;
  const marginLeftMm = isCeramah ? 25 : 14;
  const marginBottomMm = isCeramah ? 15 : 16;
  const marginRightMm = isCeramah ? 15 : 14;

  const usableWidthMm = pageWidthMm - marginLeftMm - marginRightMm; // 175mm for F4 ceramah, 182mm others
  const usableHeightMm = pageHeightMm - marginTopMm - marginBottomMm; // 295mm for F4 ceramah, 267mm others
  const contentHeightMm = isCeramah ? usableHeightMm - 5 : usableHeightMm - 2;

  const cssWidth = Math.round((usableWidthMm / 25.4) * 96); // ~661px for 175mm
  const cssPageHeight = (contentHeightMm / usableWidthMm) * cssWidth;
  // Extra 6% safety buffer so Android font rendering variations never overflow the page container
  const safePackHeight = cssPageHeight * 0.94;

  const sandbox = document.createElement('div');
  sandbox.setAttribute('aria-hidden', 'true');
  sandbox.style.position = 'fixed';
  sandbox.style.left = '-10000px';
  sandbox.style.top = '0';
  sandbox.style.width = `${cssWidth}px`;
  sandbox.style.background = '#FFFFFF';
  sandbox.style.color = '#1F1C18';
  sandbox.style.fontFamily = '"Plus Jakarta Sans", system-ui, sans-serif';
  sandbox.style.setProperty('-webkit-text-size-adjust', '100%');
  sandbox.style.setProperty('text-size-adjust', '100%');
  sandbox.style.margin = '0';
  sandbox.style.padding = '0';
  sandbox.style.zIndex = '-1';
  document.body.appendChild(sandbox);

  const waitForImagesAndLayout = async (root: HTMLElement) => {
    const imgs = Array.from(root.querySelectorAll<HTMLImageElement>('img'));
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
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))
    );
  };

  const applyTierStyling = (node: HTMLElement, tier: CeramahTierStyle | null) => {
    node.style.setProperty('-webkit-text-size-adjust', '100%');
    node.style.setProperty('text-size-adjust', '100%');
    node.style.boxSizing = 'border-box';

    node.querySelectorAll('.no-print, button').forEach((el) => el.remove());
    node.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((el) => {
      el.style.overflow = 'visible';
    });
    node.querySelectorAll<HTMLElement>('table:not([data-ceramah-identity])').forEach((el) => {
      el.style.minWidth = '0';
      el.style.width = '100%';
      el.style.fontSize = '11px';
    });
    node.querySelectorAll<HTMLElement>('pre').forEach((el) => {
      el.style.whiteSpace = 'pre-wrap';
      el.style.wordBreak = 'break-word';
      el.style.fontSize = '10.5px';
    });
    node.querySelectorAll<HTMLElement>('p[dir="rtl"], li[dir="rtl"], p.font-arabic, li.font-arabic').forEach((el) => {
      // Amiri 12pt without background/highlight/border; ensure harakat never clip on Android
      el.style.overflow = 'visible';
      el.style.display = 'block';
      el.style.fontFamily = '"Amiri", "Traditional Arabic", serif';
      el.style.fontSize = '12pt';
      el.style.lineHeight = '2';
      el.style.backgroundColor = 'transparent';
      el.style.background = 'transparent';
      el.style.border = 'none';
      el.style.borderRadius = '0';
      el.style.boxShadow = 'none';
      el.style.padding = '3px 0';
      el.style.color = '#1F1C18';
      el.style.textAlign = 'right';
    });

    if (!tier) return;

    const isInsideProtected = (el: HTMLElement): boolean => {
      let cur = el.parentElement;
      while (cur && cur !== node) {
        if (
          cur.hasAttribute('data-ceramah-kop') ||
          cur.hasAttribute('data-signature-block') ||
          cur.hasAttribute('data-ceramah-identity')
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const styleOne = (el: HTMLElement) => {
      if (isInsideProtected(el)) return;

      const isArabic =
        el.tagName === 'P' || el.tagName === 'LI'
          ? el.getAttribute('dir') === 'rtl' || el.classList.contains('font-arabic')
          : false;

      if (el.hasAttribute('data-ceramah-kop')) {
        el.style.marginTop = '0';
        el.style.marginBottom = tier.kopMargin;
        el.style.padding = '9px 14px';
        el.style.backgroundColor = '#143A2F';
        el.style.color = '#FFFFFF';
        el.style.textAlign = 'center';
        el.querySelectorAll<HTMLElement>('p').forEach((kp) => {
          kp.style.margin = '0';
          kp.style.textAlign = 'center';
          kp.style.color = '#FFFFFF';
        });
      } else if (el.tagName === 'H1') {
        el.style.fontSize = tier.titleSize;
        el.style.lineHeight = '1.22';
        el.style.marginTop = '0';
        el.style.marginBottom = tier.titleMargin;
        el.style.textAlign = 'center';
      } else if (el.hasAttribute('data-ceramah-identity')) {
        el.style.fontSize = tier.identitySize;
        el.style.lineHeight = '1.48';
        el.style.marginTop = '0';
        el.style.marginBottom = tier.identityMargin;
      } else if (el.tagName === 'HR') {
        el.style.marginTop = '0';
        el.style.marginBottom = tier.blockGap;
      } else if (el.hasAttribute('data-signature-block')) {
        el.style.marginTop = tier.sigMarginTop;
        el.style.marginBottom = '4px';
        el.style.paddingTop = '4px';
        el.style.paddingBottom = '4px';
        el.style.fontSize = tier.fontSize;
      } else if (isArabic) {
        el.style.fontFamily = '"Amiri", "Traditional Arabic", serif';
        el.style.fontSize = tier.arabicSize;
        el.style.lineHeight = tier.arabicLineHeight;
        el.style.padding = tier.arabicPad;
        el.style.marginTop = tier.pMargin;
        el.style.marginBottom = tier.pMargin;
        el.style.backgroundColor = 'transparent';
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.borderRadius = '0';
        el.style.boxShadow = 'none';
        el.style.color = '#1F1C18';
        el.style.overflow = 'visible';
        el.style.textAlign = 'right';
      } else if (el.tagName === 'P' || el.tagName === 'LI') {
        el.style.fontSize = tier.fontSize;
        el.style.lineHeight = tier.lineHeight;
        el.style.marginTop = tier.pMargin;
        el.style.marginBottom = tier.pMargin;
        el.style.textAlign = 'justify';
      } else if (el.tagName === 'UL' || el.tagName === 'OL') {
        el.style.fontSize = tier.fontSize;
        el.style.lineHeight = tier.lineHeight;
        el.style.marginTop = tier.pMargin;
        el.style.marginBottom = tier.pMargin;
      } else if (el.tagName === 'BLOCKQUOTE') {
        el.style.fontSize = tier.fontSize;
        el.style.lineHeight = tier.lineHeight;
        el.style.marginTop = tier.pMargin;
        el.style.marginBottom = tier.pMargin;
        el.style.padding = '8px 12px';
      }
    };

    styleOne(node);
    node.querySelectorAll<HTMLElement>('*').forEach(styleOne);
  };

  /**
   * Flattens cloned document into discrete indivisible block elements so we can pack
   * whole blocks onto separate pages without ever splitting a single text line or image.
   */
  const extractFlowBlocks = (sourceEl: HTMLElement, tier: CeramahTierStyle | null): HTMLElement[] => {
    const clonedRoot = sourceEl.cloneNode(true) as HTMLElement;
    applyTierStyling(clonedRoot, tier);

    const blocks: HTMLElement[] = [];

    // Prepend official header for non-ceramah modes
    if (mode === 'penyuluh') {
      const headingText = escapeHtml(docHeading || 'NASKAH BIMBINGAN DAN PENYULUHAN');
      const header = document.createElement('div');
      header.style.backgroundColor = '#143A2F';
      header.style.color = '#FFFFFF';
      header.style.textAlign = 'center';
      header.style.padding = '10px 16px';
      header.style.marginBottom = '16px';
      header.innerHTML = `
        <div style="font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
          ${headingText}
        </div>
      `;
      blocks.push(header);
    } else if (!isCeramah) {
      const header = document.createElement('div');
      header.style.display = 'flex';
      header.style.justifyContent = 'space-between';
      header.style.alignItems = 'baseline';
      header.style.borderBottom = '1px solid #E4DFD5';
      header.style.paddingBottom = '10px';
      header.style.marginBottom = '16px';
      header.innerHTML = `
        <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:18px;font-weight:600;color:#143A2F;">
          IsDA' Prodio · ${escapeHtml(profile.brandName || 'Mas Suluh')}
        </div>
        <div style="font-size:10px;color:#94662A;font-family:'JetBrains Mono',monospace;">
          /${escapeHtml(mode)}
        </div>
      `;
      blocks.push(header);
    }

    const pushUnwrapped = (el: HTMLElement) => {
      if (
        el.hasAttribute('data-ceramah-document') ||
        el.classList.contains('ceramah-doc') ||
        el.classList.contains('ceramah-body') ||
        el.classList.contains('idaps-prose')
      ) {
        Array.from(el.children).forEach((child) => {
          if (child instanceof HTMLElement) pushUnwrapped(child);
        });
        return;
      }

      // Skip empty visual wrappers or print-only duplicate headers
      if (el.classList.contains('print-only') || el.classList.contains('no-print')) {
        return;
      }

      // Unwrap plain wrapper divs that contain a table or prose container
      if (
        el.tagName === 'DIV' &&
        !el.hasAttribute('data-signature-block') &&
        !el.hasAttribute('data-ceramah-kop') &&
        !el.classList.contains('bg-[#1C2421]') &&
        !el.querySelector('pre') &&
        el.children.length > 0 &&
        Array.from(el.children).some(
          (c) =>
            c instanceof HTMLElement &&
            (c.classList.contains('idaps-prose') ||
              c.hasAttribute('data-ceramah-document') ||
              c.hasAttribute('data-signature-block'))
        )
      ) {
        Array.from(el.children).forEach((child) => {
          if (child instanceof HTMLElement) pushUnwrapped(child);
        });
        return;
      }

      blocks.push(el);
    };

    pushUnwrapped(clonedRoot);

    // Group Ceramah opening (kop + title + identity table + hr) so it always stays together
    if (isCeramah && blocks.length > 0) {
      const opening = document.createElement('div');
      opening.setAttribute('data-ceramah-opening', 'true');
      let consumed = 0;
      for (let i = 0; i < Math.min(4, blocks.length); i++) {
        const b = blocks[i];
        if (
          b.hasAttribute('data-ceramah-kop') ||
          b.tagName === 'H1' ||
          b.hasAttribute('data-ceramah-identity') ||
          b.tagName === 'HR'
        ) {
          opening.appendChild(b);
          consumed++;
        } else {
          break;
        }
      }
      if (consumed > 0) {
        blocks.splice(0, consumed, opening);
      }
    }

    // Wrap each block to collapse margins reliably so measured offsetHeight === real stacked height
    return blocks.map((raw) => {
      const item = document.createElement('div');
      item.style.display = 'flow-root';
      item.style.width = '100%';
      item.style.margin = '0';
      item.style.padding = '0';
      item.style.boxSizing = 'border-box';
      item.style.overflow = 'visible';

      if (raw.tagName === 'H1' || raw.tagName === 'H2' || raw.tagName === 'H3') {
        item.dataset.isHeading = 'true';
      }
      if (raw.hasAttribute('data-signature-block')) {
        item.dataset.isSignature = 'true';
      }
      if (raw.getAttribute('dir') === 'rtl' || raw.classList.contains('font-arabic')) {
        item.dataset.isArabic = 'true';
      }
      if (raw.querySelector('table:not([data-ceramah-identity])')) {
        item.dataset.isTableWrap = 'true';
      }

      item.appendChild(raw);
      return item;
    });
  };

  /**
   * Splits a tall data table into row chunks keeping <thead> repeated on each page.
   */
  const splitOversizedTable = (tableWrap: HTMLElement): HTMLElement[] => {
    const table = tableWrap.querySelector('table');
    if (!table) return [tableWrap];
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');
    const rows = tbody ? Array.from(tbody.querySelectorAll('tr')) : [];
    if (rows.length <= 1) return [tableWrap];

    return rows.map((row, idx) => {
      const chunk = document.createElement('div');
      chunk.style.display = 'flow-root';
      chunk.style.width = '100%';
      chunk.style.margin = idx === 0 ? '4px 0 0 0' : '0';
      chunk.style.overflow = 'visible';

      const tbl = table.cloneNode(false) as HTMLTableElement;
      tbl.style.width = '100%';
      tbl.style.minWidth = '0';
      tbl.style.borderCollapse = 'collapse';
      if (idx === 0 && thead) {
        tbl.appendChild(thead.cloneNode(true));
      }
      const tb = document.createElement('tbody');
      tb.appendChild(row.cloneNode(true));
      tbl.appendChild(tb);

      chunk.appendChild(tbl);
      if (thead && idx > 0) {
        chunk.dataset.repeatTheadHtml = thead.outerHTML;
        chunk.dataset.tableClass = table.className;
      }
      return chunk;
    });
  };

  const makePageContainer = (): HTMLDivElement => {
    const page = document.createElement('div');
    page.style.width = `${cssWidth}px`;
    page.style.background = '#FFFFFF';
    page.style.color = '#1F1C18';
    page.style.fontFamily = '"Plus Jakarta Sans", system-ui, sans-serif';
    page.style.setProperty('-webkit-text-size-adjust', '100%');
    page.style.setProperty('text-size-adjust', '100%');
    page.style.padding = '2px 0 8px 0';
    page.style.margin = '0';
    page.style.boxSizing = 'border-box';
    page.style.overflow = 'visible';
    return page;
  };

  const packIntoPages = async (tier: CeramahTierStyle | null): Promise<HTMLDivElement[]> => {
    sandbox.innerHTML = '';
    const rawBlocks = extractFlowBlocks(element, tier);

    // Measure every block inside sandbox with identical width/font context
    const measureHost = document.createElement('div');
    measureHost.style.width = `${cssWidth}px`;
    measureHost.style.overflow = 'visible';
    rawBlocks.forEach((b) => measureHost.appendChild(b));
    sandbox.appendChild(measureHost);
    await waitForImagesAndLayout(measureHost);

    // Expand oversized multi-row tables into row units so they split cleanly between rows
    const queue: HTMLElement[] = [];
    for (const block of rawBlocks) {
      const h = block.getBoundingClientRect().height;
      if (h > safePackHeight && block.dataset.isTableWrap === 'true') {
        const parts = splitOversizedTable(block);
        parts.forEach((p) => {
          measureHost.appendChild(p);
          queue.push(p);
        });
      } else {
        queue.push(block);
      }
    }
    await waitForImagesAndLayout(measureHost);

    const heights = new Map<HTMLElement, number>();
    queue.forEach((el) => {
      heights.set(el, Math.ceil(el.getBoundingClientRect().height));
    });

    const pages: HTMLDivElement[] = [];
    let currentPage = makePageContainer();
    let currentHeight = 10; // top/bottom padding buffer

    const flushPage = () => {
      if (currentPage.children.length > 0) {
        pages.push(currentPage);
      }
      currentPage = makePageContainer();
      currentHeight = 10;
    };

    for (let i = 0; i < queue.length; i++) {
      const block = queue[i];
      const h = heights.get(block) ?? 0;

      // Keep heading glued to its immediately following block
      if (block.dataset.isHeading === 'true' && i + 1 < queue.length) {
        const nextH = heights.get(queue[i + 1]) ?? 0;
        if (currentPage.children.length > 0 && currentHeight + h + Math.min(nextH, 120) > safePackHeight) {
          flushPage();
        }
      }

      // If placing this block exceeds safe page budget, move the ENTIRE block to the next page!
      if (currentPage.children.length > 0 && currentHeight + h > safePackHeight) {
        // Keep short closing Arabic salam together with signature block so signature isn't orphaned
        if (block.dataset.isSignature === 'true' && currentPage.children.length > 1) {
          const lastEl = currentPage.lastElementChild as HTMLElement | null;
          if (lastEl && lastEl.dataset.isArabic === 'true') {
            currentPage.removeChild(lastEl);
            flushPage();
            currentPage.appendChild(lastEl);
            currentHeight += heights.get(lastEl) ?? 0;
          } else {
            flushPage();
          }
        } else {
          flushPage();
        }
      }

      // When starting a new page with a continuation table row, prepend repeated thead
      if (currentPage.children.length === 0 && block.dataset.repeatTheadHtml) {
        const headWrap = document.createElement('div');
        headWrap.style.width = '100%';
        const tbl = document.createElement('table');
        tbl.className = block.dataset.tableClass || 'w-full text-sm text-left border-collapse';
        tbl.style.width = '100%';
        tbl.style.minWidth = '0';
        tbl.innerHTML = block.dataset.repeatTheadHtml;
        headWrap.appendChild(tbl);
        currentPage.appendChild(headWrap);
        currentHeight += 30;
      }

      currentPage.appendChild(block);
      currentHeight += h;
    }

    if (currentPage.children.length > 0) {
      pages.push(currentPage);
    }

    sandbox.innerHTML = '';
    return pages;
  };

  try {
    // Pick the most readable density tier that fits cleanly in 2 discrete F4 pages for /ceramah
    let pages: HTMLDivElement[] = [];
    if (isCeramah) {
      for (const tier of CERAMAH_TIERS) {
        const candidate = await packIntoPages(tier);
        pages = candidate;
        if (candidate.length <= 2) {
          break;
        }
      }
    } else {
      pages = await packIntoPages(null);
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: isCeramah ? [pageWidthMm, pageHeightMm] : 'a4',
      compress: true,
    });

    const totalPages = pages.length;

    // Render EACH discrete page container separately — mathematically impossible to split text across pages!
    for (let idx = 0; idx < pages.length; idx++) {
      const pageEl = pages[idx];
      sandbox.innerHTML = '';
      sandbox.appendChild(pageEl);
      await waitForImagesAndLayout(pageEl);

      // Cap canvas scale safely for Android memory limits while staying super crisp
      const scale = 2;
      const pageCanvas = await html2canvas(pageEl, {
        scale,
        backgroundColor: '#FFFFFF',
        useCORS: true,
        logging: false,
        width: cssWidth,
        windowWidth: cssWidth,
        onclone: (clonedDoc) => {
          clonedDoc.documentElement.style.setProperty('-webkit-text-size-adjust', '100%');
          clonedDoc.documentElement.style.setProperty('text-size-adjust', '100%');
          clonedDoc.body.style.setProperty('-webkit-text-size-adjust', '100%');
          clonedDoc.body.style.setProperty('text-size-adjust', '100%');
          clonedDoc.body.style.margin = '0';
          clonedDoc.body.style.padding = '0';
          clonedDoc.body.style.background = '#FFFFFF';
        },
      });

      if (idx > 0) pdf.addPage();

      const imgData = pageCanvas.toDataURL('image/jpeg', 0.92);
      let drawWidthMm = usableWidthMm;
      let drawHeightMm = (pageCanvas.height / pageCanvas.width) * usableWidthMm;
      let offsetXMm = marginLeftMm;

      // Safety guard: if Android font metrics still pushed this page slightly past contentHeightMm,
      // gently scale down proportionally so the bottom line / signature is NEVER clipped!
      if (drawHeightMm > contentHeightMm) {
        const fitRatio = contentHeightMm / drawHeightMm;
        drawWidthMm = usableWidthMm * fitRatio;
        drawHeightMm = contentHeightMm;
        offsetXMm = marginLeftMm + (usableWidthMm - drawWidthMm) / 2;
      }

      pdf.addImage(imgData, 'JPEG', offsetXMm, marginTopMm, drawWidthMm, drawHeightMm);

      // Clean page numbering inside bottom margin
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
      pdf.text(`Halaman ${idx + 1} dari ${totalPages}`, pageWidthMm - marginRightMm, footerY, {
        align: 'right',
      });
    }

    const filename = `${mode}-${slugifyFilename(title)}.pdf`;
    pdf.save(filename);
  } finally {
    if (document.body.contains(sandbox)) {
      document.body.removeChild(sandbox);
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
