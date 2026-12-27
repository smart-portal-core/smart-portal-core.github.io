/**
 * Mousumi Computer ERP - Centralized Vector PDF Preview Engine (Official Edition)
 * Path: modules/core/vector_pdf_engine.js
 * Tech: Typst.ts 0.7.0 WebAssembly + Tiro Bangla (English + Bengali)
 * Behavior: Opens inline in a New Browser Tab using Native PDF Viewer (No Auto-Download)
 */
(function () {
    'use strict';

    const TYPST_BUNDLE = 'https://cdn.jsdelivr.net/npm/@myriaddreamin/typst.ts@0.7.0/dist/esm/contrib/all-in-one-lite.bundle.js';
    const TYPST_WASM   = 'https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm';
    const FONT_URLS = [
        'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/tirobangla/TiroBangla-Regular.ttf',
        'https://cdn.jsdelivr.net/gh/notofonts/noto-fonts@main/hinted/ttf/NotoSansBengali/NotoSansBengali-Bold.ttf',
        'https://cdn.jsdelivr.net/gh/notofonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Bold.ttf',
        'https://cdn.jsdelivr.net/gh/notofonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Regular.ttf'
    ];

    let typstInstancePromise = null;

    async function getTypstCompiler() {
        if (typstInstancePromise) return typstInstancePromise;
        typstInstancePromise = (async () => {
            const mod = await import(TYPST_BUNDLE);
            const typst = mod.$typst;
            const loadFontsFn = mod.loadFonts || mod.preloadRemoteFonts;

            const initOpts = { getModule: () => TYPST_WASM };
            if (typeof loadFontsFn === 'function') {
                initOpts.beforeBuild = [loadFontsFn(FONT_URLS)];
            }
            typst.setCompilerInitOptions(initOpts);
            return typst;
        })().catch(err => {
            typstInstancePromise = null;
            throw err;
        });
        return typstInstancePromise;
    }

    function escStr(val) {
        return String(val == null ? '' : val)
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"');
    }

    function openLoadingPreviewTab(docTitle) {
        const win = window.open('about:blank', '_blank');
        if (win) {
            try {
                win.document.write(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta charset="UTF-8">
                        <title>${String(docTitle || 'Generating PDF...').replace(/</g, '&lt;')}</title>
                        <style>
                            body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center;
                                   font-family:'Segoe UI',Arial,sans-serif; background:#f8fafc; color:#0f172a; }
                            .box { text-align:center; background:#fff; padding:32px 40px; border-radius:16px;
                                   border:1px solid #e2e8f0; box-shadow:0 10px 30px rgba(15,23,42,0.06); }
                            .spin { width:38px; height:38px; border:4px solid #d1fae5; border-top-color:#059669;
                                    border-radius:50%; animation:sp 0.8s linear infinite; margin:0 auto 14px auto; }
                            @keyframes sp { to { transform:rotate(360deg); } }
                            h3 { margin:0 0 6px 0; font-size:1.05rem; color:#047857; }
                            p { margin:0; font-size:0.86rem; color:#64748b; }
                        </style>
                    </head>
                    <body>
                        <div class="box">
                            <div class="spin"></div>
                            <h3>Generating Official Vector PDF...</h3>
                            <p>Loading Tiro Bangla vector font.</p>
                        </div>
                    </body>
                    </html>
                `);
                win.document.close();
            } catch (e) {}
        }
        return win;
    }

    async function openRawTypst(typstCode, docTitle) {
        const previewTab = openLoadingPreviewTab(docTitle || 'PDF Preview');
        try {
            if (typeof window.showLoader === 'function') window.showLoader('Preparing Vector PDF...');
            const typst = await getTypstCompiler();
            const pdfBytes = await typst.pdf({ mainContent: typstCode });
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const blobUrl = URL.createObjectURL(blob);

            if (typeof window.hideLoader === 'function') window.hideLoader();

            if (previewTab && !previewTab.closed) {
                previewTab.location.replace(blobUrl);
            } else {
                const fallback = window.open(blobUrl, '_blank');
                if (!fallback && typeof window.showToast === 'function') {
                    window.showToast('Please allow popups for PDF preview.', 'warning');
                }
            }
            setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (e) {} }, 300000);
            return blobUrl;
        } catch (err) {
            if (typeof window.hideLoader === 'function') window.hideLoader();
            console.error('Vector PDF Error:', err);
            if (previewTab && !previewTab.closed) {
                try {
                    previewTab.document.body.innerHTML = `<div style="font-family:sans-serif;padding:40px;text-align:center;color:#dc2626;"><h3>PDF Generation Failed</h3><p>${String(err.message || err)}</p></div>`;
                } catch (e) {}
            }
            if (typeof window.showToast === 'function') window.showToast('PDF Error: ' + err.message, 'error');
            throw err;
        }
    }

    async function openTableReport(opts) {
        const cfg = opts || {};
        const companyName = cfg.companyName || 'MOUSUMI COMPUTER & PHOTOCOPY';
        const subTitle    = cfg.subTitle || '';
        const title       = cfg.title || 'Report Statement';
        const periodText  = cfg.periodText || '';
        const metaRight   = cfg.metaRight || '';
        const flipped     = cfg.orientation === 'landscape' ? 'true' : 'false';
        const columns     = Array.isArray(cfg.columns) ? cfg.columns : [];
        const rows        = Array.isArray(cfg.rows) ? cfg.rows : [];
        const totalsRow   = Array.isArray(cfg.totalsRow) ? cfg.totalsRow : null;
        const signatures  = Array.isArray(cfg.signatures) ? cfg.signatures : ['Prepared By', 'Authorized Signature'];
        const genTime     = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

        // Compact official header stack (zero giant paragraph gap)
        const headerItems = [
            `text(size: 15pt, weight: "bold", fill: rgb("#047857"), "${escStr(companyName)}")`,
            `text(size: 11pt, weight: "bold", fill: rgb("#0f172a"), "${escStr(title)}")`
        ];
        if (subTitle) {
            headerItems.push(`text(size: 8.8pt, fill: rgb("#475569"), "${escStr(subTitle)}")`);
        }

        // Optional summary boxes (OFF by default for official format)
        let summaryTypst = '';
        if (cfg.showSummaryBoxes === true && Array.isArray(cfg.summaryBoxes) && cfg.summaryBoxes.length > 0) {
            const boxCols = cfg.summaryBoxes.map(() => '1fr').join(', ');
            const boxCells = cfg.summaryBoxes.map(b =>
                `rect(width: 100%, radius: 3pt, stroke: 0.6pt + rgb("#000000"), fill: rgb("#ecfdf5"), inset: 6pt)[
                    #set align(center)
                    #text(size: 7.5pt, weight: "bold", fill: rgb("#0f172a"), "${escStr(b.label)}")
                    #v(2pt, weak: true)
                    #text(size: 10.5pt, weight: "bold", fill: rgb("${b.color || '#047857'}"), "${escStr(b.value)}")
                ]`
            ).join(',\n    ');
            summaryTypst = `#grid(columns: (${boxCols}), gutter: 8pt,\n    ${boxCells}\n)\n#v(6pt, weak: true)`;
        }

        const colWidths = columns.map(c => c.width || 'auto').join(', ');
        const colAligns = columns.map(c => c.align || 'left').join(', ');

        const headerCells = columns.map(c =>
            `table.cell(fill: rgb("#ecfdf5"), align: center + horizon, inset: (x: 5pt, y: 6pt))[#text(size: 8.6pt, weight: "bold", fill: rgb("#065f46"), "${escStr(c.header)}")]`
        ).join(',\n        ');

        const bodyRows = rows.map((r, rIdx) => {
            const rowBg = (rIdx % 2 === 1) ? 'fill: rgb("#f8fafc"), ' : '';
            return r.map((cell, cIdx) => {
                const colCfg = columns[cIdx] || {};
                const cellSize = colCfg.fontSize || '8.6pt';
                const cellVal = escStr(cell);
                const finalContent = colCfg.noWrap
                    ? `[#box[#text(size: ${cellSize}, "${cellVal}")]]`
                    : `[#text(size: ${cellSize}, "${cellVal}")]`;
                return `table.cell(${rowBg}align: ${colCfg.align || 'left'} + horizon, inset: (x: 5pt, y: 5pt))${finalContent}`;
            }).join(', ');
        }).join(',\n    ');

        let footerRowTypst = '';
        if (totalsRow && totalsRow.length > 0) {
            const tCells = totalsRow.map((cell, cIdx) => {
                const al = (columns[cIdx] && columns[cIdx].align) || 'left';
                return `table.cell(fill: rgb("#d1fae5"), align: ${al} + horizon, inset: (x: 5pt, y: 6pt))[#text(size: 8.8pt, weight: "bold", fill: rgb("#065f46"), "${escStr(cell)}")]`;
            }).join(', ');
            footerRowTypst = `,\n    table.footer(${tCells})`;
        }

        let sigTypst = '';
        if (signatures.length > 0) {
            const sCols = signatures.map(() => '1fr').join(', ');
            const sCells = signatures.map(s =>
                `box(width: 145pt)[#line(length: 100%, stroke: 0.7pt + rgb("#000000")) #v(3pt, weak: true) #align(center)[#text(size: 8.5pt, weight: "bold", "${escStr(s)}")]]`
            ).join(', ');
            sigTypst = `#v(36pt, weak: true)\n#grid(columns: (${sCols}), align: center, ${sCells})`;
        }

        const typstMarkup = `
#set page(
  paper: "a4",
  flipped: ${flipped},
  margin: (top: 14mm, bottom: 15mm, left: 12mm, right: 12mm),
  footer: context [
    #set text(size: 7.5pt, fill: rgb("#334155"), font: ("Tiro Bangla", "Noto Sans Bengali", "Noto Sans"))
    #set par(leading: 0.3em, spacing: 0.2em)
    #line(length: 100%, stroke: 0.5pt + rgb("#000000"))
    #v(4.5pt, weak: true)
    #grid(
      columns: (1fr, 1fr),
      align(left)[#text("Printed: ${escStr(genTime)}")],
      align(right)[#text("Page ") #counter(page).display("1 / 1", both: true)]
    )
  ]
)
#set text(font: ("Tiro Bangla", "Noto Sans Bengali", "Noto Sans"), size: 8.5pt, fill: rgb("#0f172a"))
#set par(leading: 0.55em, spacing: 0.45em)

#align(center)[#stack(dir: ttb, spacing: 6pt, ${headerItems.join(', ')})]
#v(8pt, weak: true)
#line(length: 100%, stroke: 1.2pt + rgb("#059669"))
#v(8pt, weak: true)
#grid(
  columns: (1fr, 1fr),
  align(left)[#text(size: 8.8pt, weight: "bold", "${escStr(periodText)}")],
  align(right)[#text(size: 8.8pt, weight: "bold", "${escStr(metaRight)}")]
)
#v(10pt, weak: true)

${summaryTypst}

#table(
  columns: (${colWidths}),
  align: (${colAligns}),
  stroke: 0.6pt + rgb("#000000"),
  table.header(
    ${headerCells}
  ),
  ${bodyRows}${footerRowTypst}
)

${sigTypst}
`;

        return openRawTypst(typstMarkup, title);
    }

    window.ERP_PDF = {
        openRawTypst,
        openTableReport
    };
})();