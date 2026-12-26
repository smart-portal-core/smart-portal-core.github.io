/**
 * Mousumi Computer - Quick Transaction Module (Bulletproof Firebase Integration)
 * Refactored: Compact Elegant UI matching ai_studio_code.html design
 * - Segmented tabs in header, 2-row grid, inline date pills, auto-width save button
 * - All styles strictly scoped to #cust-quick-tx-section and .qt-* classes
 */

(function () {
    // 1. Kalpurush WebFont Injection
    if (!document.getElementById('kalpurush-font-link')) {
        const fontLink = document.createElement('link');
        fontLink.id = 'kalpurush-font-link';
        fontLink.rel = 'stylesheet';
        fontLink.href = 'https://fonts.maateen.me/kalpurush/font.css';
        document.head.appendChild(fontLink);
    }

    // 2. Reliable Firebase Connection Engine (Zero Failure Bridge)
    let fbDb = null, fbRef = null, fbSet = null;

    async function ensureFirebaseBridge() {
        if (fbDb && fbRef && fbSet) return true;

        // ১. সেন্ট্রাল অথেনটিকেটেড অ্যাডমিন চাবি অগ্রাধিকার পাবে
        if (window.fbDb && window.fbRef && window.fbSet) {
            fbDb  = window.fbDb;
            fbRef = window.fbRef;
            fbSet = window.fbSet;
            console.log("✅ Quick Transaction: সেন্ট্রাল অথেনটিকেটেড অ্যাডমিন ব্রিজ দিয়ে সংযুক্ত হয়েছে!");
            return true;
        }

        try {
            const fbAppModule = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
            const fbDbModule = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js");
            
            let app;
            const apps = fbAppModule.getApps ? fbAppModule.getApps() : [];
            if (apps.length > 0) {
                app = apps[0];
            } else {
                app = fbAppModule.getApp();
            }
            
            fbDb = fbDbModule.getDatabase(app);
            fbRef = fbDbModule.ref;
            fbSet = fbDbModule.set;
            console.log("✅ Quick Transaction Firebase Bridge Connected Successfully!");
            return true;
        } catch (e) {
            console.warn("⚠️ Firebase Bridge retry scheduled:", e.message);
            return false;
        }
    }
    
    // Page load and timer-based connection assurance
    ensureFirebaseBridge();
    setTimeout(ensureFirebaseBridge, 1000);
    setTimeout(ensureFirebaseBridge, 3000);

    // 3. CSS Styles - Compact Elegant Design System (SCOPED to #cust-quick-tx-section)
    const cleanStyles = `
    /* Font Scope */
    #cust-quick-tx-section,
    #cust-quick-tx-section *:not(i),
    .qt-clean-card,
    .qt-clean-card *:not(i),
    .qt-search-results,
    .qt-search-results *:not(i),
    .qt-popup-modal,
    .qt-popup-modal *:not(i),
    .qt-toast,
    .qt-toast *:not(i) {
        font-family: 'Kalpurush', 'Times New Roman', Times, serif !important;
    }

    /* Wrapper */
    .qt-clean-wrapper {
        display: none;
        animation: qtSimpleFade 0.2s ease-in-out;
    }
    .qt-clean-wrapper.active { display: block; }

    /* Card */
    .qt-clean-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 16px;
        max-width: 100%;
        margin-bottom: 12px;
    }
    .qt-clean-header {
        font-size: 1rem;
        font-weight: 800;
        color: #0f172a;
        padding-bottom: 8px;
        margin-bottom: 12px;
        border-bottom: 1px solid #f1f5f9;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
    }
    .qt-clean-header i { color: #10b981; }
    .qt-header-left { display: flex; align-items: center; gap: 8px; }

    /* Grid System - 12-column grid matching ai_studio_code.html */
    .qt-form-grid {
        display: grid;
        grid-template-columns: repeat(12, 1fr);
        gap: 10px;
    }
    @media (max-width: 768px) {
        .qt-form-grid { grid-template-columns: 1fr; }
        .qt-form-grid > * { grid-column: 1 / -1 !important; }
    }

    /* Form Group */
    .qt-group-item { display: flex; flex-direction: column; gap: 4px; position: relative; }
    .qt-group-item label { font-size: 0.7rem; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.02em; }

    /* Pill Input Base - Compact */
    .qt-pill-input {
        width: 100%;
        height: 36px;
        padding: 0 12px;
        border: 1.5px solid #cbd5e1;
        border-radius: 9999px;
        font-size: 0.875rem;
        color: #0f172a;
        outline: none;
        background: #ffffff;
        box-sizing: border-box;
        transition: border-color 0.15s, box-shadow 0.15s;
        -webkit-appearance: none;
    }
    .qt-pill-input:focus,
    .qt-pill-input:focus-visible {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
    }
    .qt-pill-input::placeholder { color: #94a3b8; font-size: 0.875rem; }
    .qt-pill-input[readonly] { background: #f8fafc; color: #64748b; }

    /* Select styling */
    .qt-pill-select {
        appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 10px center;
        padding-right: 36px;
    }

    /* Search Input Wrapper */
    .qt-search-wrapper { position: relative; }
    .qt-search-wrapper .qt-pill-input { padding-right: 40px; }
    .qt-search-clear-btn {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: 28px;
        height: 28px;
        border-radius: 9999px;
        border: none;
        background: #f1f5f9;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 700;
        opacity: 0;
        visibility: hidden;
        transition: all 0.15s;
        z-index: 2;
    }
    .qt-search-wrapper.has-value .qt-search-clear-btn { opacity: 1; visibility: visible; }
    .qt-search-clear-btn:hover { background: #e2e8f0; color: #dc2626; }
    .qt-search-clear-btn:active { transform: translateY(-50%) scale(0.95); }

    /* Search Results Dropdown */
    .qt-search-results {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        right: 0;
        background: #ffffff;
        border: 1.5px solid #cbd5e1;
        border-radius: 10px;
        max-height: 240px;
        overflow-y: auto;
        z-index: 10000;
        box-shadow: 0 12px 24px rgba(0,0,0,0.1);
        display: none;
        padding: 3px;
    }
    .qt-search-results.active { display: block; }
    .qt-search-item {
        padding: 10px 12px;
        cursor: pointer;
        font-size: 0.9rem;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        transition: background 0.1s;
    }
    .qt-search-item:hover,
    .qt-search-item:active { background: #ecfdf5; color: #059669; }
    .qt-search-item-name { font-weight: 700; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .qt-search-item-phone { font-size: 0.75rem; color: #64748b; white-space: nowrap; }

    /* Live Customer Info Bar */
    .qt-cust-live-info {
        display: none;
        align-items: center;
        justify-content: space-between;
        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        border-radius: 9999px;
        padding: 6px 12px;
        margin-top: 6px;
        font-size: 0.8rem;
        flex-wrap: wrap;
        gap: 6px;
    }
    .qt-cust-live-info.active { display: flex; }
    .qt-due-label { color: #166534; font-weight: 600; }
    .qt-due-value { font-weight: 800; font-size: 0.95rem; }
    .qt-due-value.due-positive { color: #dc2626; }
    .qt-due-value.due-negative { color: #16a34a; }
    .qt-due-value.due-zero { color: #0f172a; }
    .qt-btn-view-summary {
        background: #eef2ff;
        color: #4f46e5;
        border: 1px solid #c7d2fe;
        padding: 6px 12px;
        border-radius: 9999px;
        font-weight: 700;
        cursor: pointer;
        font-size: 0.75rem;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        transition: all 0.15s;
        white-space: nowrap;
    }
    .qt-btn-view-summary:hover { background: #4f46e5; color: #ffffff; border-color: #4f46e5; }
    .qt-btn-view-summary:active { transform: scale(0.98); }

    /* Segmented Control - Transaction Type Tabs (Top-Right in Header) */
    .qt-segmented-control {
        display: inline-flex;
        background: #f1f5f9;
        border-radius: 9999px;
        padding: 3px;
        gap: 2px;
        border: 1px solid #e2e8f0;
    }
    .qt-segment-btn {
        border: none;
        background: transparent;
        padding: 6px 12px;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 700;
        color: #64748b;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
        display: flex;
        align-items: center;
        gap: 4px;
        min-height: 32px;
    }
    .qt-segment-btn.active {
        box-shadow: 0 2px 6px rgba(0,0,0,0.1);
        font-weight: 800;
    }
    .qt-segment-btn:not(.active):hover { color: #334155; background: rgba(255,255,255,0.5); }
    .qt-segment-btn:active { transform: scale(0.98); }
    /* Colors */
    .qt-segment-btn[data-type="Received"].active { background: #10b981; color: #fff; }
    .qt-segment-btn[data-type="Given"].active { background: #f59e0b; color: #fff; }
    .qt-segment-btn[data-type="Expense"].active { background: #f43f5e; color: #fff; }
    .qt-segment-btn[data-type="Received"] { border-left: 2px solid transparent; }
    .qt-segment-btn[data-type="Given"] { border-left: 2px solid transparent; }
    .qt-segment-btn[data-type="Expense"] { border-left: 2px solid transparent; }

    /* Expense Category Pills */
    .qt-expense-categories {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 6px;
    }
    .qt-expense-pill {
        border: 1.5px solid #e2e8f0;
        background: #fff;
        padding: 8px 12px;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 700;
        color: #475569;
        cursor: pointer;
        transition: all 0.15s;
        min-height: 36px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
    .qt-expense-pill:hover { border-color: #f43f5e; color: #f43f5e; background: #fef2f2; }
    .qt-expense-pill.active { background: #f43f5e; color: #fff; border-color: #f43f5e; box-shadow: 0 2px 6px rgba(244,63,94,0.25); }

    /* Date Input + Quick Pick Pills Inline */
    .qt-date-input-group {
        display: flex;
        gap: 6px;
        align-items: center;
        flex-wrap: wrap;
    }
    .qt-date-input-group .qt-pill-input {
        flex: 1;
        min-width: 140px;
    }
    .qt-date-quick-picks {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }
    .qt-date-pick {
        border: 1.5px solid #e2e8f0;
        background: #fff;
        padding: 4px 10px;
        border-radius: 9999px;
        font-size: 0.7rem;
        font-weight: 700;
        color: #475569;
        cursor: pointer;
        transition: all 0.15s;
        min-height: 30px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
    .qt-date-pick:hover { border-color: #10b981; color: #10b981; background: #ecfdf5; }
    .qt-date-pick:active { transform: scale(0.97); }
    .qt-date-pick.today-active {
        background: #ecfdf5;
        border-color: #10b981;
        color: #10b981;
        font-weight: 800;
    }

    /* Checkbox Row */
    .qt-checkbox-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 2px 0;
    }
    .qt-checkbox-row input[type="checkbox"] {
        width: 18px;
        height: 18px;
        min-width: 18px;
        accent-color: #10b981;
        cursor: pointer;
        border: 1.5px solid #cbd5e1;
        border-radius: 4px;
    }
    .qt-checkbox-label {
        font-size: 0.75rem;
        font-weight: 600;
        color: #374151;
        line-height: 1.4;
        cursor: pointer;
    }

    /* Submit Button - Auto Width, Right Aligned */
    .qt-submit-btn {
        width: auto;
        padding: 8px 16px;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        border: none;
        border-radius: 9999px;
        font-size: 0.8rem;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: all 0.15s;
        min-height: 36px;
        box-shadow: 0 3px 10px rgba(16, 185, 129, 0.3);
        white-space: nowrap;
    }
    .qt-submit-btn:hover { box-shadow: 0 5px 16px rgba(16, 185, 129, 0.4); transform: translateY(-1px); }
    .qt-submit-btn:active { transform: translateY(0) scale(0.99); box-shadow: 0 2px 6px rgba(16, 185, 129, 0.3); }
    .qt-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

    /* Form Footer - Flex container for checkbox left, button right */
    .qt-form-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding-top: 10px;
        margin-top: 4px;
        border-top: 1px solid #f1f5f9;
    }

    /* Recent Transactions Table Section */
    .qt-history-section {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 16px;
        margin-top: 12px;
        animation: qtSlideDown 0.25s ease-out;
    }
    @keyframes qtSlideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
    .qt-history-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 12px;
        padding-bottom: 10px;
        border-bottom: 1px solid #f1f5f9;
    }
    .qt-history-title { font-size: 0.9rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 6px; }
    .qt-history-title i { color: #6366f1; }
    .qt-history-toggle {
        background: #f1f5f9;
        border: 1px solid #e2e8f0;
        padding: 6px 12px;
        border-radius: 9999px;
        font-size: 0.7rem;
        font-weight: 700;
        color: #475569;
        cursor: pointer;
        transition: all 0.15s;
        min-height: 32px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
    .qt-history-toggle:hover { background: #e2e8f0; }
    .qt-history-toggle:active { transform: scale(0.97); }

    .qt-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .qt-table { width: 100%; border-collapse: collapse; min-width: 560px; }
    .qt-table thead th {
        background: #f8fafc;
        color: #475569;
        font-size: 0.7rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 8px 10px;
        text-align: left;
        border-bottom: 1px solid #e2e8f0;
        white-space: nowrap;
        position: sticky;
        top: 0;
        z-index: 1;
    }
    .qt-table tbody td {
        padding: 10px;
        font-size: 0.8rem;
        color: #1e293b;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
    }
    .qt-table tbody tr:hover td { background: #fafafa; }
    .qt-table tbody tr:last-child td { border-bottom: none; }
    .qt-table .col-date { width: 110px; color: #64748b; font-variant-numeric: tabular-nums; }
    .qt-table .col-party { font-weight: 600; color: #0f172a; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qt-table .col-type { width: 110px; text-align: center; }
    .qt-table .col-method { width: 100px; color: #475569; font-size: 0.75rem; }
    .qt-table .col-amount { width: 110px; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }

    /* Type Badges */
    .qt-type-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 3px 8px;
        border-radius: 9999px;
        font-size: 0.65rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        white-space: nowrap;
    }
    .qt-type-badge.received { background: #dcfce7; color: #166534; }
    .qt-type-badge.given { background: #fef3c7; color: #92400e; }
    .qt-type-badge.expense { background: #ffe4e6; color: #9f1239; }

    /* Pagination */
    .qt-pagination {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid #f1f5f9;
        flex-wrap: wrap;
    }
    .qt-page-btn {
        min-width: 36px;
        height: 36px;
        border: 1.5px solid #e2e8f0;
        background: #fff;
        border-radius: 9999px;
        font-size: 0.8rem;
        font-weight: 700;
        color: #475569;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
    }
    .qt-page-btn:hover:not(:disabled) { border-color: #10b981; color: #10b981; background: #ecfdf5; }
    .qt-page-btn:active:not(:disabled) { transform: scale(0.97); }
    .qt-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .qt-page-btn.active { background: #10b981; border-color: #10b981; color: #fff; }
    .qt-page-info { font-size: 0.75rem; color: #64748b; font-weight: 600; padding: 0 6px; }

    /* Toast Notification */
    .qt-toast-container {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        gap: 6px;
        pointer-events: none;
    }
    @media (max-width: 480px) {
        .qt-toast-container { bottom: 12px; left: 12px; right: 12px; align-items: stretch; }
    }
    .qt-toast {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        background: #0f172a;
        color: #fff;
        border-radius: 9999px;
        font-size: 0.85rem;
        font-weight: 700;
        box-shadow: 0 8px 24px rgba(0,0,0,0.2);
        animation: qtToastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0;
        transform: translateY(16px);
    }
    .qt-toast.show { opacity: 1; transform: translateY(0); }
    .qt-toast.hide { animation: qtToastOut 0.25s ease-in forwards; }
    @keyframes qtToastIn { from { opacity: 0; transform: translateY(16px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes qtToastOut { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-8px) scale(0.95); } }
    .qt-toast.success { background: #059669; }
    .qt-toast.error { background: #dc2626; }
    .qt-toast.warning { background: #d97706; }
    .qt-toast.info { background: #2563eb; }
    .qt-toast i { font-size: 1rem; flex-shrink: 0; }

    /* Popup Modal */
    .qt-popup-overlay {
        position: fixed;
        top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(15, 23, 42, 0.65);
        backdrop-filter: blur(4px);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 999999;
        padding: 12px;
    }
    .qt-popup-overlay.active { display: flex; animation: qtSimpleFade 0.2s ease-out; }
    .qt-popup-modal {
        background: #ffffff;
        border-radius: 16px;
        width: 100%;
        max-width: 680px;
        max-height: 85vh;
        display: flex;
        flex-direction: column;
        box-shadow: 0 20px 40px rgba(0,0,0,0.25);
        overflow: hidden;
    }
    .qt-popup-header {
        padding: 14px 18px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .qt-popup-header h3 { font-size: 1.05rem; font-weight: 700; color: #1e293b; margin: 0; }
    .qt-popup-close {
        background: #e2e8f0; border: none;
        width: 32px; height: 32px;
        border-radius: 50%;
        cursor: pointer;
        font-weight: bold;
        color: #475569;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .qt-popup-close:hover { background: #cbd5e1; }
    .qt-popup-body { padding: 18px; overflow-y: auto; }

    @keyframes qtSimpleFade { from { opacity: 0; } to { opacity: 1; } }
    `;

    const styleEl = document.createElement('style');
    styleEl.innerHTML = cleanStyles;
    document.head.appendChild(styleEl);

    // 4. Toast Notification System (Self-contained)
    function ensureToastContainer() {
        let container = document.getElementById('qtToastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'qtToastContainer';
            container.className = 'qt-toast-container';
            document.body.appendChild(container);
        }
        return container;
    }

    window.qtShowToast = function (message, type = 'success', duration = 2500) {
        const container = ensureToastContainer();
        const toast = document.createElement('div');
        toast.className = `qt-toast ${type}`;
        const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
        toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.success}"></i><span>${message}</span>`;
        container.appendChild(toast);
        requestAnimationFrame(() => { toast.classList.add('show'); });
        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hide');
            toast.addEventListener('animationend', () => toast.remove());
        }, duration);
    };

    // 6. State Management for UI
    let qtState = {
        txType: 'Received',       // 'Received' | 'Given' | 'Expense'
        expenseCategory: 'SHOP',  // 'SHOP' | 'PERSONAL'
        historyPage: 1,
        historyPageSize: 10,
        historyVisible: true
    };

    // 7. HTML Structure Generator - Compact Layout matching ai_studio_code.html
    function getCleanQuickTxHTML() {
        const todayStr = new Date().toISOString().split('T')[0];
        return `
        <div id="cust-quick-tx-section" class="cust-sub-section qt-clean-wrapper" style="display:none;">
            <div class="qt-clean-card">
                <div class="qt-clean-header">
                    <div class="qt-header-left">
                        <i class="fa-solid fa-money-bill-transfer"></i>
                        <span>Quick Transaction</span>
                    </div>
                    <div class="qt-header-right">
                        <div class="qt-segmented-control" role="tablist" aria-label="Transaction type" id="qtTypeTabs">
                            <button type="button" role="tab" class="qt-segment-btn active" data-type="Received" onclick="window.setQuickTxType('Received')" aria-selected="true">
                                <i class="fa-solid fa-arrow-down"></i> Received
                            </button>
                            <button type="button" role="tab" class="qt-segment-btn" data-type="Given" onclick="window.setQuickTxType('Given')" aria-selected="false">
                                <i class="fa-solid fa-arrow-up"></i> Given
                            </button>
                            <button type="button" role="tab" class="qt-segment-btn" data-type="Expense" onclick="window.setQuickTxType('Expense')" aria-selected="false">
                                <i class="fa-solid fa-circle-xmark"></i> Expense
                            </button>
                        </div>
                        <button type="button" class="qt-settings-btn" onclick="if(window.openExpenseLedger)window.openExpenseLedger();" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0;" title="Open Expense Ledger"><i class="fa-solid fa-book-open"></i> <span>Expense Ledger</span></button> <button type="button" class="qt-settings-btn" onclick="window.openQtSettingsModal()" title="Manage Methods & Expense Categories">
                            <i class="fa-solid fa-gear"></i> <span>Settings</span>
                        </button>
                    </div>
                </div>

                <form id="qtCleanForm" onsubmit="window.saveCleanQuickTransaction(event)">
                    <input type="hidden" id="qtCleanType" value="Received">
                    <div class="qt-form-grid">
                        <!-- Customer Search (Hidden when Expense selected) - 6 cols -->
                        <div class="qt-group-item qt-customer-wrapper" id="qtCustomerWrapper" style="grid-column: span 6;">
                            <label>Customer (Search Name / Mobile)</label>
                            <div class="qt-search-wrapper" id="qtSearchWrapper">
                                <input type="text" 
                                    id="qtCustSearchInput" 
                                    class="qt-pill-input" 
                                    placeholder="Type name or phone..." 
                                    autocomplete="off" 
                                    oninput="window.filterQuickCustomers(this.value)" 
                                    onfocus="window.filterQuickCustomers(this.value); this.select()"
                                    spellcheck="false">
                                <input type="hidden" id="qtSelectedCustId" value="" required>
                                <button type="button" class="qt-search-clear-btn" id="qtSearchClearBtn" onclick="window.clearQuickCustomer()" aria-label="Clear customer">✕</button>
                                <div id="qtCustSearchResults" class="qt-search-results"></div>
                            </div>
                            <div class="qt-cust-live-info" id="qtCustLiveInfo">
                                <span class="qt-due-label">Current Due:</span>
                                <strong id="qtLiveDueVal" class="qt-due-value due-zero">৳ 0.00</strong>
                                <button type="button" class="qt-btn-view-summary" onclick="window.openCustomerSummaryPopup()">
                                    <i class="fa-solid fa-list-check"></i> <span>View History</span>
                                </button>
                            </div>
                        </div>

                        <!-- Expense Category (Shown only for Expense type) - 6 cols -->
                        <div class="qt-group-item qt-expense-wrapper" id="qtExpenseWrapper" style="grid-column: span 6; display: none;">
                            <label>Expense Category</label>
                            <select id="qtExpenseCategory" class="qt-pill-input qt-pill-select" onchange="window.setExpenseCategory(this.value)">
                                <option value="SHOP" selected>Shop Expense</option>
                                <option value="HOME">Home Expense</option>
                                <option value="PERSONAL">Personal Expense</option>
                            </select>
                            <div class="qt-cust-live-info" style="visibility:hidden; pointer-events:none;" aria-hidden="true">
                                <span class="qt-due-label">Spacer</span>
                            </div>
                        </div>

                        <!-- Amount - 3 cols -->
                        <div class="qt-group-item" style="grid-column: span 3;">
                            <label>Amount (৳)</label>
                            <input type="number" 
                                step="any" 
                                min="0.01" 
                                inputmode="decimal" 
                                id="qtCleanAmount" 
                                class="qt-pill-input" 
                                placeholder="0.00" 
                                required 
                                style="font-weight: 700; font-variant-numeric: tabular-nums;">
                        </div>

                        <!-- Payment Method - 3 cols -->
                        <div class="qt-group-item" style="grid-column: span 3;">
                            <label>Method</label>
                            <select id="qtCleanPaymentMethod" class="qt-pill-input qt-pill-select">
                                <option value="Cash" selected>Cash</option>
                                <option value="bKash">bKash</option>
                                <option value="Nagad">Nagad</option>
                                <option value="Rocket">Rocket</option>
                                <option value="Upay">Upay</option>
                                <option value="Bank">Bank Account</option>
                            </select>
                        </div>

                        <!-- Date + Quick Date Pills Inline - 6 cols -->
                        <div class="qt-group-item" style="grid-column: span 6;">
                            <label>Date</label>
                            <div class="qt-date-input-group">
                                <input type="date" 
                                    id="qtCleanDate" 
                                    class="qt-pill-input qt-pill-select" 
                                    value="${todayStr}" 
                                    required 
                                    style="cursor: pointer;">
                                <div class="qt-date-quick-picks" role="group" aria-label="Quick date picks">
                                    <button type="button" class="qt-date-pick" onclick="window.setQuickDate(-1)" aria-label="Yesterday">Yesterday</button>
                                    <button type="button" class="qt-date-pick today-active" onclick="window.setQuickDate(0)" aria-label="Today">Today</button>
                                    <button type="button" class="qt-date-pick" onclick="window.setQuickDate(1)" aria-label="Tomorrow">Tomorrow</button>
                                </div>
                            </div>
                        </div>

                        <!-- Note / Particulars - 6 cols -->
                        <div class="qt-group-item" style="grid-column: span 6;">
                            <label>Note / Particulars (Optional)</label>
                            <input type="text" 
                                id="qtCleanDesc" 
                                class="qt-pill-input" 
                                placeholder="Receipt info or notes...">
                        </div>
                    </div>

                    <!-- Form Footer: Ledger Only checkbox left, Save button right -->
                    <div class="qt-form-footer">
                        <label class="qt-checkbox-row" style="margin: 0;">
                            <input type="checkbox" id="qtCleanIsBackdated">
                            <span class="qt-checkbox-label">
                                Ledger Only (Do not affect daily cash drawer)
                            </span>
                        </label>
                        <button type="submit" class="qt-submit-btn" id="qtCleanSubmitBtn">
                            <i class="fa-solid fa-circle-check"></i> Save Entry
                        </button>
                    </div>
                </form>
            </div>

            <!-- Inline Recent Transactions History Table -->
            <div class="qt-history-section" id="qtHistorySection">
                <div class="qt-history-header">
                    <h3 class="qt-history-title"><i class="fa-solid fa-clock-rotate-left"></i> Recent Transactions</h3>
                    <button type="button" class="qt-history-toggle" id="qtHistoryToggleBtn" onclick="window.toggleQuickHistory()">
                        <i class="fa-solid fa-chevron-up" id="qtHistoryToggleIcon"></i> Hide Table
                    </button>
                </div>
                <div class="qt-table-wrap" id="qtHistoryTableWrap">
                    <table class="qt-table" id="qtHistoryTable">
                        <thead>
                            <tr>
                                <th class="col-date">Date</th>
                                <th class="col-party">Party / Particulars</th>
                                <th class="col-type">Type</th>
                                <th class="col-method">Method</th>
                                <th class="col-amount">Amount</th><th style="width:64px;text-align:center;">Action</th>
                            </tr>
                        </thead>
                        <tbody id="qtHistoryTbody"></tbody>
                    </table>
                </div>
                <div class="qt-pagination" id="qtHistoryPagination"></div>
            </div>
        </div>

        <!-- Customer Summary Popup Modal (Preserved) -->
        <div class="qt-popup-overlay" id="qtSummaryPopupOverlay">
            <div class="qt-popup-modal">
                <div class="qt-popup-header">
                    <h3 id="qtPopCustName">Customer Transaction History</h3>
                    <button class="qt-popup-close" onclick="window.closeCustomerSummaryPopup()"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="qt-popup-body" id="qtPopBody"></div>
            </div>
        </div>
        `;
    }

    // 8. Transaction Type Selector
    window.setQuickTxType = function (type) {
        qtState.txType = type;
        document.getElementById('qtCleanType').value = type;
        
        document.querySelectorAll('.qt-segment-btn').forEach(btn => {
            const isActive = btn.dataset.type === type;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive);
        });

        const custWrapper = document.getElementById('qtCustomerWrapper');
        const expenseWrapper = document.getElementById('qtExpenseWrapper');
        const custIdInput = document.getElementById('qtSelectedCustId');
        
        if (type === 'Expense') {
            custWrapper.style.display = 'none';
            expenseWrapper.style.display = 'block';
            custIdInput.removeAttribute('required');
            window.clearQuickCustomer(true);
        } else {
            custWrapper.style.display = 'block';
            expenseWrapper.style.display = 'none';
            custIdInput.setAttribute('required', '');
        }
        window.renderQuickHistory();
    };

    // 9. Expense Category Selector
    window.setExpenseCategory = function (cat) {
        qtState.expenseCategory = cat;
        const sel = document.getElementById('qtExpenseCategory');
        if (sel && sel.value !== cat) sel.value = cat;
    };

    // 10. Quick Date Setter
    window.setQuickDate = function (offset) {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        const iso = d.toISOString().split('T')[0];
        document.getElementById('qtCleanDate').value = iso;
        // Update active state on date pills
        document.querySelectorAll('.qt-date-pick').forEach(btn => {
            btn.classList.toggle('today-active', offset === 0);
        });
    };

    // 11. Customer Search & Selection
    window.filterQuickCustomers = function (keyword) {
        const resultsBox = document.getElementById('qtCustSearchResults');
        const wrapper = document.getElementById('qtSearchWrapper');
        if (!resultsBox || !wrapper) return;

        const custs = window.customers || (window.getERPStore ? window.getERPStore().customers : []);
        const term = (keyword || '').trim().toLowerCase();

        wrapper.classList.toggle('has-value', term.length > 0);

        if (term.length === 0) {
            resultsBox.innerHTML = '';
            resultsBox.classList.remove('active');
            return;
        }

        const filtered = custs.filter(c => 
            (c.name || '').toLowerCase().includes(term) || 
            (c.phone || '').toLowerCase().includes(term)
        );

        if (filtered.length === 0) {
            resultsBox.innerHTML = '<div class="qt-search-item" style="justify-content:center; color:#9ca3af; cursor:default;">No customers found</div>';
            resultsBox.classList.add('active');
            return;
        }

        let html = '';
        filtered.slice(0, 15).forEach(c => {
            const safeName = c.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safePhone = (c.phone || '').replace(/'/g, "\\'");
            html += `<div class="qt-search-item" onclick="window.selectQuickCustomer('${c.id}', '${safeName}', '${safePhone}')">
                <span class="qt-search-item-name">${c.name}</span>
                ${c.phone ? `<span class="qt-search-item-phone">(${c.phone})</span>` : ''}
            </div>`;
        });

        resultsBox.innerHTML = html;
        resultsBox.classList.add('active');
    };

    window.selectQuickCustomer = function (id, name, phone) {
        document.getElementById('qtSelectedCustId').value = id;
        document.getElementById('qtCustSearchInput').value = name;
        document.getElementById('qtCustSearchResults').classList.remove('active');
        document.getElementById('qtSearchWrapper').classList.add('has-value');

        let due = 0;
        if (typeof window.calculateCustomerCurrentDue === 'function') {
            due = window.calculateCustomerCurrentDue(id);
        } else {
            const cust = (window.customers || []).find(c => c.id === id);
            due = parseFloat(cust ? cust.openingBalance : 0) || 0;
            (window.customerTransactions || []).filter(t => t.customerId === id).forEach(t => {
                due += (parseFloat(t.debit) || 0) - (parseFloat(t.credit) || 0);
            });
        }

        const infoBar = document.getElementById('qtCustLiveInfo');
        const dueVal = document.getElementById('qtLiveDueVal');
        if (infoBar && dueVal) {
            dueVal.innerText = '৳ ' + due.toLocaleString('en-US', { minimumFractionDigits: 2 });
            dueVal.className = 'qt-due-value ' + (due > 0 ? 'due-positive' : (due < 0 ? 'due-negative' : 'due-zero'));
            infoBar.classList.add('active');
        }
    };

    // 12. Clear Customer Selection (1-click ✖)
    window.clearQuickCustomer = function (silent = false) {
        document.getElementById('qtSelectedCustId').value = '';
        const inp = document.getElementById('qtCustSearchInput');
        inp.value = '';
        document.getElementById('qtCustSearchResults').classList.remove('active');
        document.getElementById('qtSearchWrapper').classList.remove('has-value');
        document.getElementById('qtCustLiveInfo').classList.remove('active');
        if (!silent) { inp.focus(); inp.select(); }
    };

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
        const box = document.getElementById('qtCustSearchResults');
        const inp = document.getElementById('qtCustSearchInput');
        const clearBtn = document.getElementById('qtSearchClearBtn');
        if (box && e.target !== box && e.target !== inp && e.target !== clearBtn && !box.contains(e.target)) {
            box.classList.remove('active');
        }
    });

    // 13. Customer Summary Popup (Preserved with styling updates)
    window.openCustomerSummaryPopup = function () {
        const custId = document.getElementById('qtSelectedCustId').value;
        if (!custId) return;

        const cust = (window.customers || []).find(c => c.id === custId);
        if (!cust) return;

        const txs = (window.customerTransactions || []).filter(t => t.customerId === custId);
        txs.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).reverse();

        document.getElementById('qtPopCustName').innerText = `${cust.name} - Transaction History`;

        let rowsHtml = '';
        txs.forEach(t => {
            const typeLabel = t.type === 'Credit' ? 'Received' : (t.type === 'Debit' ? 'Given' : 'Expense');
            const badgeClass = typeLabel === 'Received' ? 'received' : (typeLabel === 'Given' ? 'given' : 'expense');
            const amount = t.type === 'Credit' ? t.credit : t.debit;
            const amountColor = t.type === 'Credit' ? '#16a34a' : '#dc2626';
            rowsHtml += `
                <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 10px 12px; font-size: 0.9rem; color: #64748b;">${t.date}</td>
                    <td style="padding: 10px 12px; font-size: 0.9rem; font-weight: 600; color: #1e293b;">${t.description || '-'}</td>
                    <td style="padding: 10px 12px; text-align: center;">
                        <span class="qt-type-badge ${badgeClass}">${typeLabel}</span>
                    </td>
                    <td style="padding: 10px 12px; font-size: 0.85rem; color: #475569;">${t.method}</td>
                    <td style="padding: 10px 12px; font-size: 1rem; font-weight: 700; color: ${amountColor}; text-align: right;">৳ ${Number(amount).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>
            `;
        });

        document.getElementById('qtPopBody').innerHTML = `
            <div class="qt-table-wrap" style="max-height: 400px;">
                <table class="qt-table" style="min-width: 500px;">
                    <thead>
                        <tr>
                            <th class="col-date">Date</th>
                            <th class="col-party">Particulars</th>
                            <th class="col-type">Type</th>
                            <th class="col-method">Method</th>
                            <th class="col-amount">Amount</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml || '<tr><td colspan="5" style="text-align:center; padding:25px; color:#9ca3af; font-size:1rem;">No transaction records found</td></tr>'}</tbody>
                </table>
            </div>
        `;

        document.getElementById('qtSummaryPopupOverlay').classList.add('active');
    };

    window.closeCustomerSummaryPopup = function () {
        document.getElementById('qtSummaryPopupOverlay').classList.remove('active');
    };

    // 14. Inline Recent Transactions History Table (With Delete Button & All Expense Categories)
    window.renderQuickHistory = function () {
        const tbody = document.getElementById('qtHistoryTbody');
        const pagination = document.getElementById('qtHistoryPagination');
        if (!tbody || !pagination) return;

        let txs = (window.customerTransactions || []).slice();

        if (qtState.txType !== 'All') {
            const typeMap = { Received: 'Credit', Given: 'Debit', Expense: 'Expense' };
            txs = txs.filter(t => {
                const isExpTx = t.type === 'Expense' || (t.customerId && String(t.customerId).startsWith('EXPENSE_'));
                if (qtState.txType === 'Expense') return isExpTx;
                return t.type === typeMap[qtState.txType] && !isExpTx;
            });
        }

        txs.sort((a, b) => ((b.date || '') + (b.time || '')).localeCompare((a.date || '') + (a.time || '')) || ((b.timestamp || 0) - (a.timestamp || 0)));

        const total = txs.length;
        const totalPages = Math.max(1, Math.ceil(total / qtState.historyPageSize));
        if (qtState.historyPage > totalPages) qtState.historyPage = totalPages;

        const start = (qtState.historyPage - 1) * qtState.historyPageSize;
        const pageTxs = txs.slice(start, start + qtState.historyPageSize);

        let rowsHtml = '';
        pageTxs.forEach(t => {
            let partyName = t.description || '-';
            let typeLabel = '';
            let badgeClass = '';

            const isExpTx = t.type === 'Expense' || (t.customerId && String(t.customerId).startsWith('EXPENSE_'));
            if (isExpTx) {
                const expKey = String(t.customerId || '').replace(/^EXPENSE_/, '');
                const matchedCat = (window.__qtSettings && window.__qtSettings.expenseCategories || []).find(c => c.key === expKey);
                if (matchedCat) partyName = matchedCat.label;
                else if (expKey === 'SHOP') partyName = 'Shop Expense';
                else if (expKey === 'HOME') partyName = 'Home Expense';
                else if (expKey === 'PERSONAL') partyName = 'Personal Expense';
                else partyName = t.description || 'Expense';
                typeLabel = 'Expense';
                badgeClass = 'expense';
            } else {
                const cust = (window.customers || []).find(c => c.id === t.customerId);
                partyName = cust ? cust.name : (t.description || 'Unknown');
                typeLabel = t.type === 'Credit' ? 'Received' : 'Given';
                badgeClass = typeLabel === 'Received' ? 'received' : 'given';
            }

            const amount = t.type === 'Credit' ? t.credit : t.debit;
            const amountColor = t.type === 'Credit' ? '#16a34a' : '#dc2626';
            const noteOrMethod = t.description || t.method || '-';

            rowsHtml += `
                <tr>
                    <td class="col-date">${t.date || ''}</td>
                    <td class="col-party" title="${partyName}">${partyName}</td>
                    <td class="col-type"><span class="qt-type-badge ${badgeClass}">${typeLabel}</span></td>
                    <td class="col-method" title="${noteOrMethod}">${noteOrMethod}</td>
                    <td class="col-amount" style="color: ${amountColor};">৳ ${Number(amount || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                    <td style="text-align:center;">
                        <button type="button" onclick="window.deleteQuickTransaction('${t.id}')" title="Delete Transaction" style="border:none;background:#fee2e2;color:#dc2626;padding:6px 10px;border-radius:8px;cursor:pointer;font-size:0.85rem;">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = rowsHtml || `<tr><td colspan="6" style="text-align:center; padding:24px; color:#9ca3af; font-size:0.9rem;">No recent transactions</td></tr>`;

        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let pageHtml = '';
        pageHtml += `<button class="qt-page-btn" ${qtState.historyPage === 1 ? 'disabled' : ''} onclick="window.setQuickHistoryPage(${qtState.historyPage - 1})" aria-label="Previous"><i class="fa-solid fa-chevron-left"></i></button>`;
        let startPage = Math.max(1, qtState.historyPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);
        for (let p = startPage; p <= endPage; p++) {
            pageHtml += `<button class="qt-page-btn ${p === qtState.historyPage ? 'active' : ''}" onclick="window.setQuickHistoryPage(${p})">${p}</button>`;
        }
        pageHtml += `<button class="qt-page-btn" ${qtState.historyPage === totalPages ? 'disabled' : ''} onclick="window.setQuickHistoryPage(${qtState.historyPage + 1})" aria-label="Next"><i class="fa-solid fa-chevron-right"></i></button>`;
        pageHtml += `<span class="qt-page-info">Showing ${Math.min(start + 1, total)}–${Math.min(start + qtState.historyPageSize, total)} of ${total}</span>`;

        pagination.innerHTML = pageHtml;
    };

    window.setQuickHistoryPage = function (page) {
        qtState.historyPage = page;
        window.renderQuickHistory();
    };

    window.deleteQuickTransaction = async function (txId) {
        if (!txId) return;
        const doDelete = async () => {
            try {
                if (typeof window.showLoader === 'function') window.showLoader('Deleting transaction...');
                if (typeof window.waitForAdminLogin === 'function') await window.waitForAdminLogin();
                if (window.fbDb && window.fbRef && window.fbRemove) {
                    await window.fbRemove(window.fbRef(window.fbDb, 'transactions/' + txId));
                } else if (window.fbDb && window.fbRef && window.fbSet) {
                    await window.fbSet(window.fbRef(window.fbDb, 'transactions/' + txId), null);
                } else {
                    throw new Error('Firebase delete bridge unavailable');
                }
                window.customerTransactions = (window.customerTransactions || []).filter(t => t.id !== txId);
                window.renderQuickHistory();
                if (typeof window.renderExpenseLedger === 'function') window.renderExpenseLedger();
                if (typeof window.updateDashboardCards === 'function') window.updateDashboardCards();
                if (typeof window.renderCustomerListTable === 'function') window.renderCustomerListTable();
                if (typeof window.hideLoader === 'function') window.hideLoader();
                if (typeof window.qtShowToast === 'function') window.qtShowToast('Transaction deleted successfully!', 'success');
                else if (typeof window.showToast === 'function') window.showToast('Transaction deleted successfully!', 'success');
            } catch (err) {
                if (typeof window.hideLoader === 'function') window.hideLoader();
                if (typeof window.qtShowToast === 'function') window.qtShowToast('Delete failed: ' + err.message, 'error');
            }
        };

        if (typeof window.showConfirmModal === 'function') {
            window.showConfirmModal({
                title: 'Delete Transaction?',
                message: 'This transaction will be permanently deleted and balances will be recalculated.',
                confirmText: 'Yes, Delete',
                onConfirm: doDelete
            });
        } else if (confirm('Are you sure you want to permanently delete this transaction?')) {
            await doDelete();
        }
    };

    window.toggleQuickHistory = function () {
        const wrap = document.getElementById('qtHistoryTableWrap');
        const pagination = document.getElementById('qtHistoryPagination');
        const btn = document.getElementById('qtHistoryToggleBtn');
        qtState.historyVisible = !qtState.historyVisible;
        if (qtState.historyVisible) {
            wrap.style.display = 'block';
            pagination.style.display = 'flex';
            btn.innerHTML = '<i class="fa-solid fa-chevron-up" id="qtHistoryToggleIcon"></i> Hide Table';
        } else {
            wrap.style.display = 'none';
            pagination.style.display = 'none';
            btn.innerHTML = '<i class="fa-solid fa-chevron-down" id="qtHistoryToggleIcon"></i> Show Table';
        }
    };

    // 15. Bulletproof Transaction Save Engine (Preserved Firebase Logic)
    window.saveCleanQuickTransaction = async function (e) {
        e.preventDefault();

        const isExpense = qtState.txType === 'Expense';
        const custId = isExpense ? ('EXPENSE_' + qtState.expenseCategory) : document.getElementById('qtSelectedCustId').value;
        
        if (!isExpense && !custId) {
            window.qtShowToast('Please select a customer', 'warning');
            return;
        }

        const amount = parseFloat(document.getElementById('qtCleanAmount').value) || 0;
        if (amount <= 0) {
            window.qtShowToast('Enter a valid amount', 'warning');
            return;
        }

        const txType = qtState.txType; // 'Received' | 'Given' | 'Expense'
        const dateVal = document.getElementById('qtCleanDate').value;
        const method = document.getElementById('qtCleanPaymentMethod').value;
        const descInput = document.getElementById('qtCleanDesc').value.trim();
        const isBackdated = document.getElementById('qtCleanIsBackdated').checked;

        const submitBtn = document.getElementById('qtCleanSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

        if (typeof window.showLoader === 'function') window.showLoader('Saving transaction...');

        // Build clean description: Method alone, or Method / Note
        let finalDesc = descInput ? `${method} / ${descInput}` : `${method}`;
        if (isBackdated) finalDesc += ' [Ledger Only]';

        const now = new Date();
        const txId = 'tx_' + Date.now();
        const txObj = {
            id: txId,
            customerId: custId,
            type: txType === 'Received' ? 'Credit' : (txType === 'Given' ? 'Debit' : 'Expense'),
            debit: (txType === 'Given' || txType === 'Expense') ? amount : 0,
            credit: txType === 'Received' ? amount : 0,
            date: dateVal,
            time: now.toTimeString().split(' ')[0].substring(0, 5),
            method: method,
            description: finalDesc,
            isBackdated: isBackdated,
            timestamp: Date.now()
        };

        try {
            await ensureFirebaseBridge();

            // Local memory update
            if (!window.customerTransactions) window.customerTransactions = [];
            window.customerTransactions.unshift(txObj); // Add to top for instant UI

            // 1. Firebase Backend - Unique Child Save (Never Overwrites)
            if (fbDb && fbSet && fbRef) {
                await fbSet(fbRef(fbDb, 'transactions/' + txId), txObj);
            } else if (typeof window.writeToFirebase === 'function') {
                await window.writeToFirebase('transactions/' + txId, txObj);
            } else {
                throw new Error('Firebase Bridge unavailable! Check internet connection.');
            }

            // 2. UI and Dashboard Updates
            if (typeof window.renderCustomerListTable === 'function') window.renderCustomerListTable();
            if (typeof window.updateDashboardCards === 'function') window.updateDashboardCards();

            // 3. Re-render inline history immediately
            window.renderQuickHistory();

            // 4. Reset Form Fields (keep customer selected for non-expense)
            document.getElementById('qtCleanAmount').value = '';
            document.getElementById('qtCleanDesc').value = '';
            document.getElementById('qtCleanIsBackdated').checked = false;
            
            // Reset amount input focus
            const amtInput = document.getElementById('qtCleanAmount');
            setTimeout(() => amtInput.focus(), 50);

            if (!isExpense) {
                // Refresh customer due display
                const cust = (window.customers || []).find(c => c.id === custId);
                window.selectQuickCustomer(custId, cust ? cust.name : '', cust ? cust.phone : '');
            }

            if (typeof window.hideLoader === 'function') window.hideLoader();
            window.qtShowToast('Transaction saved successfully', 'success');
            
        } catch (err) {
            if (typeof window.hideLoader === 'function') window.hideLoader();
            console.error('Save Error:', err);
            window.qtShowToast('Error: ' + err.message, 'error');
            // Fallback alert for critical failures
            alert('Save failed: ' + err.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Save Transaction';
        }
    };

    // 16. Navigation & Injection
    window.openCleanQuickTxSection = function () {
        if (typeof window.switchCustomerSubSection === 'function') {
            window.switchCustomerSubSection('cust-quick-tx-section');
        } else {
            document.querySelectorAll('.cust-sub-section').forEach(sec => sec.style.display = 'none');
            const target = document.getElementById('cust-quick-tx-section');
            if (target) target.style.display = 'block';
        }
        // Initialize history on open
        setTimeout(() => { window.renderQuickHistory(); }, 50);
    };

    function injectCleanQuickTx() {
        const customerLedgerView = document.getElementById('customer-ledger-view');
        if (customerLedgerView && !document.getElementById('cust-quick-tx-section')) {
            customerLedgerView.insertAdjacentHTML('beforeend', getCleanQuickTxHTML());
        }

        const custParentMenu = document.getElementById('menu-cust-parent');
        if (custParentMenu) {
            const subList = custParentMenu.querySelector('.submenu-list');
            if (subList && !document.getElementById('sub-cust-quick-tx')) {
                const li = document.createElement('li');
                li.className = 'submenu-item';
                li.id = 'sub-cust-quick-tx';
                li.innerHTML = `<a onclick="window.openCleanQuickTxSection()"><i class="fa-solid fa-bolt"></i> <span>Quick Transaction ⚡</span></a>`;
                
                const secondChild = subList.children[1];
                if (secondChild) subList.insertBefore(li, secondChild);
                else subList.appendChild(li);
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectCleanQuickTx);
    } else {
        injectCleanQuickTx();
    }
    setTimeout(injectCleanQuickTx, 1500);

})();


/* ==========================================================================
   QUICK TRANSACTION V2.1: LARGER FONTS + ALIGNMENT + EMERALD SETTINGS (100% ENGLISH)
   ========================================================================== */
(function () {
    'use strict';

    const DEFAULT_METHODS = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Upay', 'Bank'];
    const DEFAULT_EXPENSES = [
        { key: 'SHOP',     label: 'Shop Expense' },
        { key: 'HOME',     label: 'Home Expense' },
        { key: 'PERSONAL', label: 'Personal Expense' }
    ];

    window.__qtSettings = {
        methods: DEFAULT_METHODS.slice(),
        expenseCategories: DEFAULT_EXPENSES.map(x => ({ ...x }))
    };

    if (!document.getElementById('qt-v2-enhancements')) {
        const st = document.createElement('style');
        st.id = 'qt-v2-enhancements';
        st.textContent = `
            #cust-quick-tx-section .qt-header-left { font-size: 1.15rem !important; font-weight: 800 !important; }
            #cust-quick-tx-section .qt-header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
            #cust-quick-tx-section .qt-segment-btn { font-size: 0.9rem !important; padding: 8px 16px !important; font-weight: 700 !important; }

            /* Pixel-Perfect Grid Alignment across Customer, Expense, Amount, Method, Date & Note */
            #cust-quick-tx-section .qt-form-grid { align-items: start !important; }
            #cust-quick-tx-section .qt-group-item { justify-content: flex-start !important; align-self: start !important; gap: 0 !important; }
            #cust-quick-tx-section .qt-group-item label {
                font-size: 0.82rem !important; font-weight: 700 !important;
                line-height: 20px !important; min-height: 20px !important;
                margin: 0 0 6px 0 !important; display: flex !important; align-items: center !important;
                color: #334155 !important; white-space: nowrap !important;
            }
            #cust-quick-tx-section .qt-search-wrapper { margin: 0 !important; padding: 0 !important; width: 100%; }
            #cust-quick-tx-section .qt-pill-input,
            #cust-quick-tx-section .qt-pill-select {
                font-size: 0.98rem !important; height: 44px !important;
                min-height: 44px !important; max-height: 44px !important;
                padding: 8px 14px !important; margin: 0 !important;
                box-sizing: border-box !important; line-height: 1.25 !important;
            }
            #cust-quick-tx-section .qt-pill-input::placeholder { font-size: 0.94rem !important; }
            #cust-quick-tx-section .qt-date-input-group { align-items: center !important; }
            #cust-quick-tx-section .qt-search-item-name { font-size: 0.98rem !important; }
            #cust-quick-tx-section .qt-search-item-phone { font-size: 0.84rem !important; }
            #cust-quick-tx-section .qt-due-label { font-size: 0.86rem !important; }
            #cust-quick-tx-section .qt-due-value { font-size: 1.06rem !important; }
            #cust-quick-tx-section .qt-btn-view-summary { font-size: 0.82rem !important; padding: 5px 11px !important; }
            #cust-quick-tx-section .qt-date-pick { font-size: 0.82rem !important; padding: 6px 11px !important; }
            #cust-quick-tx-section #qtCleanSubmitBtn { font-size: 0.98rem !important; padding: 11px 24px !important; }
            #cust-quick-tx-section .qt-history-title { font-size: 1.05rem !important; }
            #cust-quick-tx-section .qt-table thead th { font-size: 0.82rem !important; padding: 11px 12px !important; }
            #cust-quick-tx-section .qt-table tbody td { font-size: 0.94rem !important; padding: 11px 12px !important; }
            #cust-quick-tx-section .qt-type-badge { font-size: 0.8rem !important; padding: 4px 10px !important; }

            .qt-settings-btn {
                display: inline-flex; align-items: center; gap: 6px;
                background: #f8fafc; color: #334155; border: 1px solid #cbd5e1;
                padding: 8px 14px; border-radius: 999px; font-size: 0.88rem;
                font-weight: 700; cursor: pointer; transition: all 0.18s ease;
            }
            .qt-settings-btn:hover { background: #ecfdf5; color: #047857; border-color: #6ee7b7; }

            .qt-settings-overlay {
                position: fixed; inset: 0; background: rgba(15,23,42,0.45);
                backdrop-filter: blur(2px); z-index: 99999; display: none;
                align-items: center; justify-content: center; padding: 16px;
            }
            .qt-settings-overlay.open { display: flex; }
            .qt-settings-modal {
                background: #fff; width: 100%; max-width: 560px; border-radius: 16px;
                border: 1px solid #e2e8f0; box-shadow: 0 20px 50px rgba(15,23,42,0.2);
                overflow: hidden; max-height: 90vh; display: flex; flex-direction: column;
            }
            .qt-settings-head {
                display: flex; align-items: center; justify-content: space-between;
                padding: 16px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;
            }
            .qt-settings-head h3 { margin: 0; font-size: 1.08rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 8px; }
            .qt-settings-close { border: none; background: transparent; font-size: 1.25rem; color: #64748b; cursor: pointer; padding: 4px 8px; border-radius: 8px; }
            .qt-settings-close:hover { background: #e2e8f0; color: #0f172a; }
            .qt-settings-body { padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 22px; }
            .qt-settings-sec h4 { margin: 0 0 10px 0; font-size: 0.95rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 7px; }
            .qt-settings-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
            .qt-settings-chip {
                display: inline-flex; align-items: center; gap: 8px;
                background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46;
                padding: 6px 12px; border-radius: 999px; font-size: 0.88rem; font-weight: 600;
            }
            .qt-settings-chip button {
                border: none; background: transparent; color: #dc2626; cursor: pointer;
                font-size: 0.95rem; font-weight: 800; line-height: 1; padding: 0 2px;
            }
            .qt-settings-chip button:hover { color: #991b1b; }
            .qt-settings-add-row { display: flex; gap: 8px; }
            .qt-settings-add-row input {
                flex: 1; border: 1px solid #cbd5e1; border-radius: 10px;
                padding: 9px 12px; font-size: 0.94rem; outline: none;
            }
            .qt-settings-add-row input:focus { border-color: #059669; box-shadow: 0 0 0 3px rgba(5,150,105,0.15); }
            .qt-settings-add-row button {
                background: #059669; color: #fff; border: none; border-radius: 10px;
                padding: 9px 16px; font-size: 0.92rem; font-weight: 700; cursor: pointer; white-space: nowrap;
            }
            .qt-settings-add-row button:hover { background: #047857; }
        `;
        document.head.appendChild(st);
    }

    function notify(msg, type) {
        if (typeof window.qtShowToast === 'function') window.qtShowToast(msg, type || 'success');
        else if (typeof window.showToast === 'function') window.showToast(msg, type || 'success');
    }

    function cleanEnglishCatLabel(c) {
        if (!c || !c.key) return c;
        if (c.key === 'SHOP' && /দোকান/.test(c.label)) return { key: 'SHOP', label: 'Shop Expense' };
        if (c.key === 'HOME' && /বাড়ি|বাড়ি/.test(c.label)) return { key: 'HOME', label: 'Home Expense' };
        if (c.key === 'PERSONAL' && /নিজের/.test(c.label)) return { key: 'PERSONAL', label: 'Personal Expense' };
        return c;
    }

    function applyDropdowns() {
        const mSel = document.getElementById('qtCleanPaymentMethod');
        if (mSel) {
            const prev = mSel.value;
            mSel.innerHTML = '';
            window.__qtSettings.methods.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m;
                opt.textContent = m;
                mSel.appendChild(opt);
            });
            if (window.__qtSettings.methods.includes(prev)) mSel.value = prev;
        }

        const eSel = document.getElementById('qtExpenseCategory');
        if (eSel) {
            const prevE = eSel.value;
            eSel.innerHTML = '';
            window.__qtSettings.expenseCategories.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.key;
                opt.textContent = c.label;
                eSel.appendChild(opt);
            });
            const exists = window.__qtSettings.expenseCategories.some(c => c.key === prevE);
            eSel.value = exists ? prevE : (window.__qtSettings.expenseCategories[0] ? window.__qtSettings.expenseCategories[0].key : 'SHOP');
            if (typeof window.setExpenseCategory === 'function') window.setExpenseCategory(eSel.value);
        }
    }

    function renderSettingsModalLists() {
        const mWrap = document.getElementById('qtSettingsMethodsList');
        if (mWrap) {
            mWrap.innerHTML = '';
            window.__qtSettings.methods.forEach((m, idx) => {
                const chip = document.createElement('span');
                chip.className = 'qt-settings-chip';
                chip.innerHTML = `<span>${m}</span><button type="button" onclick="window.removeQtMethod(${idx})" title="Remove">×</button>`;
                mWrap.appendChild(chip);
            });
        }
        const eWrap = document.getElementById('qtSettingsExpensesList');
        if (eWrap) {
            eWrap.innerHTML = '';
            window.__qtSettings.expenseCategories.forEach((c, idx) => {
                const chip = document.createElement('span');
                chip.className = 'qt-settings-chip';
                chip.innerHTML = `<span>${c.label}</span><button type="button" onclick="window.removeQtExpenseCat(${idx})" title="Remove">×</button>`;
                eWrap.appendChild(chip);
            });
        }
    }

    async function saveQtSettingsToCloud() {
        applyDropdowns();
        renderSettingsModalLists();
        try {
            if (typeof window.waitForAdminLogin === 'function') await window.waitForAdminLogin();
            if (window.fbDb && window.fbRef && window.fbSet) {
                await window.fbSet(window.fbRef(window.fbDb, 'erp/quickTxSettings'), {
                    methods: window.__qtSettings.methods,
                    expenseCategories: window.__qtSettings.expenseCategories
                });
                notify('Settings saved successfully!', 'success');
            } else {
                notify('Firebase bridge unavailable', 'error');
            }
        } catch (err) {
            console.error('QuickTx Settings save error:', err);
            notify('Failed to save settings', 'error');
        }
    }

    function ensureSettingsModal() {
        if (document.getElementById('qtSettingsModal')) return;
        const div = document.createElement('div');
        div.id = 'qtSettingsModal';
        div.className = 'qt-settings-overlay';
        div.onclick = (e) => { if (e.target === div) window.closeQtSettingsModal(); };
        div.innerHTML = `
            <div class="qt-settings-modal">
                <div class="qt-settings-head">
                    <h3><i class="fa-solid fa-gear" style="color:#059669;"></i> Quick Transaction Settings</h3>
                    <button type="button" class="qt-settings-close" onclick="window.closeQtSettingsModal()">✕</button>
                </div>
                <div class="qt-settings-body">
                    <div class="qt-settings-sec">
                        <h4><i class="fa-solid fa-wallet" style="color:#059669;"></i> Payment Methods</h4>
                        <div class="qt-settings-chips" id="qtSettingsMethodsList"></div>
                        <div class="qt-settings-add-row">
                            <input type="text" id="qtNewMethodInput" placeholder="Add new method (e.g. Tap, Card, City Bank)" onkeydown="if(event.key==='Enter'){event.preventDefault();window.addQtMethod();}">
                            <button type="button" onclick="window.addQtMethod()">+ Add</button>
                        </div>
                    </div>
                    <div class="qt-settings-sec">
                        <h4><i class="fa-solid fa-tags" style="color:#059669;"></i> Expense Categories</h4>
                        <div class="qt-settings-chips" id="qtSettingsExpensesList"></div>
                        <div class="qt-settings-add-row">
                            <input type="text" id="qtNewExpenseInput" placeholder="Add new category (e.g. Utility Bill, Refreshment)" onkeydown="if(event.key==='Enter'){event.preventDefault();window.addQtExpenseCat();}">
                            <button type="button" onclick="window.addQtExpenseCat()">+ Add</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(div);
    }

    window.openQtSettingsModal = function () {
        ensureSettingsModal();
        renderSettingsModalLists();
        document.getElementById('qtSettingsModal').classList.add('open');
    };
    window.closeQtSettingsModal = function () {
        const m = document.getElementById('qtSettingsModal');
        if (m) m.classList.remove('open');
    };
    window.addQtMethod = async function () {
        const inp = document.getElementById('qtNewMethodInput');
        const val = (inp.value || '').trim();
        if (!val) return;
        if (window.__qtSettings.methods.some(m => m.toLowerCase() === val.toLowerCase())) {
            notify('Method already exists', 'warning');
            return;
        }
        window.__qtSettings.methods.push(val);
        inp.value = '';
        await saveQtSettingsToCloud();
    };
    window.removeQtMethod = async function (idx) {
        if (window.__qtSettings.methods.length <= 1) {
            notify('At least 1 payment method is required', 'warning');
            return;
        }
        window.__qtSettings.methods.splice(idx, 1);
        await saveQtSettingsToCloud();
    };
    window.addQtExpenseCat = async function () {
        const inp = document.getElementById('qtNewExpenseInput');
        const label = (inp.value || '').trim();
        if (!label) return;
        if (window.__qtSettings.expenseCategories.some(c => c.label.toLowerCase() === label.toLowerCase())) {
            notify('Category already exists', 'warning');
            return;
        }
        const asciiSlug = label.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase();
        const key = asciiSlug && asciiSlug.length >= 2 ? asciiSlug : ('CAT_' + Date.now().toString(36).toUpperCase());
        window.__qtSettings.expenseCategories.push({ key, label });
        inp.value = '';
        await saveQtSettingsToCloud();
    };
    window.removeQtExpenseCat = async function (idx) {
        if (window.__qtSettings.expenseCategories.length <= 1) {
            notify('At least 1 expense category is required', 'warning');
            return;
        }
        window.__qtSettings.expenseCategories.splice(idx, 1);
        await saveQtSettingsToCloud();
    };

    async function initQtSettingsSync() {
        applyDropdowns();
        try {
            if (typeof window.waitForAdminLogin === 'function') await window.waitForAdminLogin();
            const timer = setInterval(() => {
                if (window.fbDb && window.fbRef && window.fbOnValue) {
                    clearInterval(timer);
                    window.fbOnValue(window.fbRef(window.fbDb, 'erp/quickTxSettings'), (snap) => {
                        const d = snap.val();
                        if (d) {
                            if (Array.isArray(d.methods) && d.methods.length > 0) window.__qtSettings.methods = d.methods;
                            if (Array.isArray(d.expenseCategories) && d.expenseCategories.length > 0) {
                                window.__qtSettings.expenseCategories = d.expenseCategories.map(cleanEnglishCatLabel);
                            }
                            applyDropdowns();
                            renderSettingsModalLists();
                        }
                    });
                }
            }, 300);
        } catch (e) {}
    }

    const waitDom = setInterval(() => {
        if (document.getElementById('qtCleanPaymentMethod') && document.getElementById('qtExpenseCategory')) {
            clearInterval(waitDom);
            initQtSettingsSync();
        }
    }, 300);
})();