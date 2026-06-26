import { useState, useEffect, useRef, useCallback } from 'react';
import { PageFlip } from 'page-flip';
import * as pdfjsLib from 'pdfjs-dist';

// Point pdfjs at its worker (bundled via Vite)
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

/* ── Newspaper flip viewer ─────────────────────────────────────────────────
   Shows a PDF as a realistic double-page newspaper that the reader can
   flip through. Built on StPageFlip + pdf.js.
   ─────────────────────────────────────────────────────────────────────── */

const RENDER_SCALE = 1.8; // higher = sharper pages, more memory

const CSS = `
.flipviewer-overlay {
  position: fixed; inset: 0; z-index: 200;
  background: radial-gradient(ellipse at center, #2a1f0e 0%, #0d0900 100%);
  display: flex; flex-direction: column; align-items: center;
  justify-content: space-between; padding: 0;
  animation: fv-fadein .25s ease;
}
@keyframes fv-fadein { from { opacity: 0 } to { opacity: 1 } }

/* ── top bar ── */
.fv-topbar {
  width: 100%; display: flex; align-items: center;
  justify-content: space-between; padding: 10px 24px;
  background: rgba(0,0,0,.55); backdrop-filter: blur(6px);
  border-bottom: 1px solid rgba(242,169,0,.25);
  flex-shrink: 0;
}
.fv-publication {
  font-family: 'Oswald', sans-serif; font-size: 15px;
  color: #F2A900; letter-spacing: 1.5px; text-transform: uppercase;
}
.fv-pagelabel {
  font-size: 12px; color: #a89a6f; font-variant-numeric: tabular-nums;
}
.fv-close {
  background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.2);
  color: #fff; width: 32px; height: 32px; border-radius: 50%;
  font-size: 16px; cursor: pointer; display: flex; align-items: center;
  justify-content: center; transition: background .15s;
}
.fv-close:hover { background: rgba(255,255,255,.25); }

/* ── book stage ── */
.fv-stage {
  flex: 1; display: flex; align-items: center; justify-content: center;
  width: 100%; overflow: hidden; position: relative;
  padding: 24px 0 0;
}

/* StPageFlip wraps the book container — we just style the host div */
.fv-book-host {
  filter: drop-shadow(0 24px 40px rgba(0,0,0,.8));
}

/* page-flip generates <div class="page"> elements inside the host */
.fv-book-host .page {
  background: #f5f0e6;
  overflow: hidden;
}
.fv-book-host .page img {
  width: 100%; height: 100%; object-fit: cover; display: block;
}

/* ── bottom controls ── */
.fv-controls {
  width: 100%; display: flex; align-items: center; justify-content: center;
  gap: 20px; padding: 12px 24px 20px;
  background: rgba(0,0,0,.55); backdrop-filter: blur(6px);
  border-top: 1px solid rgba(242,169,0,.2);
  flex-shrink: 0;
}
.fv-btn {
  background: rgba(242,169,0,.15); border: 1px solid rgba(242,169,0,.4);
  color: #F2A900; padding: 8px 22px; border-radius: 4px;
  font-family: 'Oswald', sans-serif; font-size: 13px; letter-spacing: .8px;
  text-transform: uppercase; cursor: pointer; transition: background .15s;
}
.fv-btn:hover { background: rgba(242,169,0,.3); }
.fv-btn:disabled { opacity: .35; cursor: default; }

/* ── loading / error states ── */
.fv-status {
  color: #a89a6f; font-size: 14px; display: flex;
  flex-direction: column; align-items: center; gap: 14px;
}
.fv-spinner {
  width: 40px; height: 40px; border: 3px solid rgba(242,169,0,.2);
  border-top-color: #F2A900; border-radius: 50%;
  animation: fv-spin .8s linear infinite;
}
@keyframes fv-spin { to { transform: rotate(360deg); } }
.fv-progress {
  width: 220px; height: 4px; background: rgba(255,255,255,.1);
  border-radius: 2px; overflow: hidden;
}
.fv-progress-bar {
  height: 100%; background: #F2A900;
  transition: width .3s ease; border-radius: 2px;
}
`;

export default function PdfFlipViewer({ pdfUrl, title, onClose }) {
  const bookHostRef = useRef(null);
  const flipRef     = useRef(null);

  const [pageImages, setPageImages] = useState([]);   // data-URL per page
  const [loadPct, setLoadPct]       = useState(0);    // 0-100
  const [error, setError]           = useState('');
  const [currentSpread, setCurrentSpread] = useState(0); // page-flip index

  const totalPages = pageImages.length;

  /* ── inject styles once ── */
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CSS;
    document.head.appendChild(el);
    return () => document.head.removeChild(el);
  }, []);

  /* ── render PDF to images ── */
  useEffect(() => {
    let cancelled = false;

    async function renderPdf() {
      try {
        const loadTask = pdfjsLib.getDocument(pdfUrl);
        const pdf = await loadTask.promise;
        const count = pdf.numPages;
        const imgs = [];

        for (let i = 1; i <= count; i++) {
          if (cancelled) return;
          const page     = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: RENDER_SCALE });

          const canvas  = document.createElement('canvas');
          canvas.width  = viewport.width;
          canvas.height = viewport.height;

          await page.render({
            canvasContext: canvas.getContext('2d'),
            viewport,
          }).promise;

          imgs.push(canvas.toDataURL('image/jpeg', 0.92));
          if (!cancelled) setLoadPct(Math.round((i / count) * 100));
        }

        if (!cancelled) setPageImages(imgs);
      } catch (err) {
        if (!cancelled) setError(`Could not load PDF: ${err.message}`);
      }
    }

    renderPdf();
    return () => { cancelled = true; };
  }, [pdfUrl]);

  /* ── initialise StPageFlip once pages are ready ── */
  useEffect(() => {
    if (pageImages.length === 0 || !bookHostRef.current) return;

    // Destroy any previous instance
    if (flipRef.current) { flipRef.current.destroy(); flipRef.current = null; }

    // Viewport-aware sizing — open book = two pages side by side
    const vw = window.innerWidth;
    const vh = window.innerHeight - 120; // subtract topbar + controls
    const pageW = Math.min(Math.floor((vw - 64) / 2), 560);
    const pageH = Math.min(Math.floor(pageW * 1.414), vh - 32);

    const pf = new PageFlip(bookHostRef.current, {
      width:              pageW,
      height:             pageH,
      size:               'fixed',
      showCover:          true,
      drawShadow:         true,
      maxShadowOpacity:   0.6,
      usePortrait:        false,     // always landscape (open book)
      mobileScrollSupport: false,
      clickEventForward:  true,
      startZIndex:        0,
      flippingTime:       700,
    });

    pf.loadFromImages(pageImages);

    pf.on('flip', e => setCurrentSpread(e.data));

    flipRef.current = pf;

    return () => { pf.destroy(); flipRef.current = null; };
  }, [pageImages]);

  /* ── navigation helpers ── */
  const goNext = useCallback(() => flipRef.current?.flipNext(), []);
  const goPrev = useCallback(() => flipRef.current?.flipPrev(), []);

  /* ── keyboard support ── */
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goNext();
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')  goPrev();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [goNext, goPrev, onClose]);

  /* ── spread → page labels ── */
  const leftPage  = currentSpread + 1;
  const rightPage = currentSpread + 2;
  const pageLabel = totalPages
    ? rightPage <= totalPages
      ? `Pages ${leftPage}–${rightPage} of ${totalPages}`
      : `Page ${leftPage} of ${totalPages}`
    : '';

  const loading = pageImages.length === 0 && !error;

  return (
    <div className="flipviewer-overlay" role="dialog" aria-modal="true" aria-label={`Reading: ${title}`}>

      {/* Top bar */}
      <div className="fv-topbar">
        <div className="fv-publication">📰 Green India Telugu Monthly</div>
        <div className="fv-pagelabel">{loading ? 'Loading…' : pageLabel}</div>
        <button className="fv-close" onClick={onClose} aria-label="Close viewer">✕</button>
      </div>

      {/* Book stage */}
      <div className="fv-stage">
        {loading && (
          <div className="fv-status">
            <div className="fv-spinner" />
            <div>Rendering newspaper…</div>
            <div className="fv-progress">
              <div className="fv-progress-bar" style={{ width: `${loadPct}%` }} />
            </div>
            <div style={{ fontSize: 12 }}>{loadPct}%</div>
          </div>
        )}

        {error && (
          <div className="fv-status" style={{ color: '#FF8B7A' }}>
            <span style={{ fontSize: 28 }}>⚠️</span>
            <div>{error}</div>
            <button className="fv-btn" onClick={onClose}>Close</button>
          </div>
        )}

        {/* StPageFlip mounts here */}
        <div
          ref={bookHostRef}
          className="fv-book-host"
          style={{ display: loading || error ? 'none' : 'block' }}
        />
      </div>

      {/* Bottom controls */}
      <div className="fv-controls">
        <button
          className="fv-btn"
          onClick={goPrev}
          disabled={currentSpread === 0}
          aria-label="Previous page"
        >← Prev</button>

        <span style={{ color: '#a89a6f', fontSize: 13, minWidth: 140, textAlign: 'center' }}>
          {title}
        </span>

        <button
          className="fv-btn"
          onClick={goNext}
          disabled={totalPages > 0 && rightPage >= totalPages}
          aria-label="Next page"
        >Next →</button>
      </div>
    </div>
  );
}
