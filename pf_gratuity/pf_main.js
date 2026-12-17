// ============================================================
//  PF & GRATUITY MODULE — pf_main.js
//  Purpose : Master controller — initialisation, sub-menu
//            routing, view switcher, and shared CSS injection.
//            Loaded LAST so all peer modules are already defined.
//  Namespace: PFMain
//  Depends  : PFSettings, PFCalcEngine, PFExcelManager,
//             PFLedgerView, PFPrintManager
// ============================================================

'use strict';

const PFMain = (() => {

    // ── View registry ─────────────────────────────────────────
    //  Maps sub-menu key → { title, renderer }
    const VIEWS = {
        'pf-upload'  : { title : 'Upload & Sync — PF Data',        renderer: () => PFExcelManager.renderUploadView()  },
        'pf-ledger'  : { title : 'Employee PF & Gratuity Ledger',   renderer: () => PFLedgerView.renderLedgerView()   },
        'pf-settings': { title : 'PF & Gratuity — Settings',        renderer: () => PFSettings.renderSettingsView()   },
    };

    let _activeView = null;

    // ── Shared CSS injector ───────────────────────────────────

    function _injectStyles() {
        if (document.getElementById('pf-module-styles')) return; // already injected
        const style = document.createElement('style');
        style.id    = 'pf-module-styles';
        style.textContent = `
            /* ── PF Module shared form styles ── */
            .pf-label {
                display: block;
                font-size: .82rem;
                font-weight: 700;
                color: #475569;
                margin-bottom: 6px;
                letter-spacing: .02em;
            }
            .pf-input {
                width: 100%;
                padding: 10px 14px;
                border: 1.5px solid #e2e8f0;
                border-radius: 10px;
                font-size: .9rem;
                font-family: inherit;
                color: #1e293b;
                background: #f8fafc;
                outline: none;
                transition: border-color .15s;
            }
            .pf-input:focus { border-color: #4f46e5; background: #fff; }
            .pf-field-group { display: flex; flex-direction: column; gap: 4px; }

            /* ── Placeholder view card ── */
            #pf-view-container {
                animation: pfFadeIn .25s ease-out;
            }
            @keyframes pfFadeIn {
                from { opacity: 0; transform: translateY(8px); }
                to   { opacity: 1; transform: translateY(0);   }
            }

            @media (max-width: 960px) {
                .pf-ledger-grid {
                    grid-template-columns: 1fr !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // ── Shared container ensurer ──────────────────────────────

    /**
     * Ensure a #pf-gratuity-view view-panel exists in the DOM.
     * This is the outer panel registered with switchMainTab().
     */
    function _ensureViewPanel() {
        if (document.getElementById('pf-gratuity-view')) return;

        const panel = document.createElement('div');
        panel.className = 'view-panel';
        panel.id        = 'pf-gratuity-view';
        panel.innerHTML = `
            <!-- Inner container for sub-view rendering -->
            <div id="pf-view-container" style="padding:0;"></div>`;

        // Append alongside existing view-panels inside main-wrapper
        const wrapper = document.querySelector('.main-wrapper');
        if (wrapper) wrapper.appendChild(panel);
    }

    // ── Sub-view switcher (called by sidebar sub-menu clicks) ──

    /**
     * Activate a named PF sub-view.
     * @param {string} viewKey — one of 'pf-upload' | 'pf-ledger' | 'pf-settings'
     */
    function switchView(viewKey) {
        const viewDef = VIEWS[viewKey];
        if (!viewDef) {
            console.warn('[PFMain] Unknown view key:', viewKey);
            return;
        }

        // 1. Bring the outer panel into focus (using the existing global router)
        if (typeof switchMainTab === 'function') {
            switchMainTab('pf-gratuity');
        }

        // 2. Update sidebar submenu active state
        document.querySelectorAll('.submenu-item').forEach(el => el.classList.remove('active'));
        const activeItem = document.getElementById('sub-pf-' + viewKey.replace('pf-', ''));
        if (activeItem) activeItem.classList.add('active');

        // 3. Update top navbar title
        const titleEl = document.getElementById('top-title');
        if (titleEl) titleEl.innerText = viewDef.title;

        // 4. Render the sub-view into #pf-view-container
        _activeView = viewKey;
        viewDef.renderer();
    }

    // ── Initialisation ────────────────────────────────────────

    function init() {
        _injectStyles();
        _ensureViewPanel();
        console.info('[PFMain] PF & Gratuity module initialised. Views:', Object.keys(VIEWS));
    }

    // ── Auto-init after DOM ready ──────────────────────────────

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ── Public API ────────────────────────────────────────────
    return {
        switchView,
        init,
        VIEWS,
    };

})();

window.PFMain = PFMain;
console.log('[PFMain] Main controller loaded.');
