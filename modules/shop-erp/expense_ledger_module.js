/**
 * Mousumi Computer ERP - Dedicated Expense Ledger (খরচের খাতা)
 * Central Core Module: modules/shop-erp/expense_ledger_module.js
 */
(function () {
    'use strict';

    const expStyles = `
        #cust-expense-ledger-section { font-family: 'Plus Jakarta Sans', 'Tiro Bangla', sans-serif; }
        .exp-top-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:20px 24px; margin-bottom:18px; box-shadow:0 2px 10px rgba(15,23,42,0.03); }
        .exp-head-row { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; border-bottom:1px solid #f1f5f9; padding-bottom:14px; }
        .exp-title { font-size:1.2rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:10px; margin:0; }
        .exp-actions { display:flex; gap:8px; flex-wrap:wrap; }
        .exp-btn { border:1px solid #cbd5e1; background:#fff; color:#334155; padding:8px 14px; border-radius:10px; font-size:0.88rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:0.15s; }
        .exp-btn:hover { background:#f8fafc; border-color:#94a3b8; }
        .exp-btn-primary { background:#f43f5e; color:#fff; border-color:#f43f5e; }
        .exp-btn-primary:hover { background:#e11d48; border-color:#e11d48; }
        .exp-summary-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:18px; }
        .exp-stat-card { background:#fff1f2; border:1px solid #fecdd3; border-radius:14px; padding:14px 18px; }
        .exp-stat-card.neutral { background:#f8fafc; border-color:#e2e8f0; }
        .exp-stat-label { font-size:0.82rem; font-weight:700; color:#64748b; margin-bottom:4px; }
        .exp-stat-val { font-size:1.45rem; font-weight:800; color:#be123c; font-variant-numeric:tabular-nums; }
        .exp-stat-card.neutral .exp-stat-val { color:#0f172a; }
        .exp-filter-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; align-items:end; }
        .exp-field label { display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:5px; }
        .exp-input { width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:10px; font-size:0.95rem; outline:none; background:#fff; color:#0f172a; box-sizing:border-box; }
        .exp-input:focus { border-color:#f43f5e; box-shadow:0 0 0 3px rgba(244,63,94,0.12); }
        .exp-quick-dates { display:flex; gap:6px; flex-wrap:wrap; margin-top:12px; }
        .exp-qdate-btn { padding:5px 12px; border-radius:999px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-size:0.82rem; font-weight:700; cursor:pointer; }
        .exp-qdate-btn.active { background:#0f172a; color:#fff; border-color:#0f172a; }
        .exp-table-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden; box-shadow:0 2px 10px rgba(15,23,42,0.03); }
        .exp-table { width:100%; border-collapse:collapse; }
        .exp-table th { background:#f8fafc; padding:12px 14px; font-size:0.84rem; font-weight:800; color:#475569; text-align:left; border-bottom:1px solid #e2e8f0; }
        .exp-table td { padding:12px 14px; font-size:0.94rem; color:#0f172a; border-bottom:1px solid #f1f5f9; }
        .exp-table tr:hover td { background:#fff8f8; }
        .exp-cat-badge { display:inline-block; padding:4px 10px; border-radius:999px; background:#ffe4e6; color:#9f1239; font-size:0.82rem; font-weight:700; }
        @media print {
            .sidebar, .top-navbar, .exp-actions, .exp-filter-grid, .exp-quick-dates, .exp-del-col { display:none !important; }
            .exp-top-card, .exp-table-card { border:none !important; box-shadow:none !important; }
        }
    `;

    if (!document.getElementById('exp-ledger-css')) {
        const st = document.createElement('style');
        st.id = 'exp-ledger-css';
        st.textContent = expStyles;
        document.head.appendChild(st);
    }

    function getExpenseRows() {
        const txs = window.customerTransactions || [];
        const custs = window.customers || [];
        const cats = (window.__qtSettings && window.__qtSettings.expenseCategories) || [
            { key: 'SHOP', label: 'দোকানের ব্যয় (Shop Expense)' },
            { key: 'HOME', label: 'বাড়ি খরচ (Home Expense)' },
            { key: 'PERSONAL', label: 'নিজের খরচ (Personal Expense)' }
        ];

        const rows = [];
        txs.forEach(t => {
            if (!t) return;
            const cust = custs.find(c => c.id === t.customerId);
            const cName = cust ? String(cust.name || '') : '';
            const isNewExp = t.type === 'Expense' || (t.customerId && String(t.customerId).startsWith('EXPENSE_'));
            const isLegacyShopExp = cName.includes('দোকানের ব্যয়') && Number(t.debit || 0) > 0;

            if (!isNewExp && !isLegacyShopExp) return;

            let catKey = 'SHOP';
            let catLabel = 'দোকানের ব্যয় (Shop Expense)';
            if (isNewExp) {
                catKey = String(t.customerId || 'SHOP').replace(/^EXPENSE_/, '');
                const found = cats.find(c => c.key === catKey);
                if (found) catLabel = found.label;
                else if (catKey === 'HOME') catLabel = 'বাড়ি খরচ (Home Expense)';
                else if (catKey === 'PERSONAL') catLabel = 'নিজের খরচ (Personal Expense)';
                else if (catKey === 'SHOP') catLabel = 'দোকানের ব্যয় (Shop Expense)';
                else catLabel = catKey;
            }

            rows.push({
                id: t.id,
                date: t.date || '',
                time: t.time || '',
                timestamp: t.timestamp || 0,
                catKey,
                catLabel,
                description: t.description || t.method || '-',
                method: t.method || '-',
                amount: Number(t.debit || t.amount || 0)
            });
        });

        rows.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || (b.timestamp - a.timestamp));
        return rows;
    }

    function ensureExpenseUI() {
        // ১. সাইডবারে সাবমেনু যোগ
        if (!document.getElementById('sub-expense-ledger')) {
            const custSub = document.querySelector('#menu-cust-parent .submenu-list');
            if (custSub) {
                const li = document.createElement('li');
                li.className = 'submenu-item';
                li.id = 'sub-expense-ledger';
                li.innerHTML = `<a onclick="window.openExpenseLedger()"><i class="fa-solid fa-angle-right"></i> <span>খরচের খাতা (Expenses)</span></a>`;
                custSub.appendChild(li);
            }
        }

        // ২. customer-ledger-view এর ভেতর সেকশন যোগ
        const parentView = document.getElementById('customer-ledger-view');
        if (parentView && !document.getElementById('cust-expense-ledger-section')) {
            const sec = document.createElement('div');
            sec.id = 'cust-expense-ledger-section';
            sec.className = 'cust-sub-section';
            sec.style.display = 'none';
            sec.innerHTML = `
                <div class="exp-top-card">
                    <div class="exp-head-row">
                        <h3 class="exp-title"><i class="fa-solid fa-book-open" style="color:#f43f5e;"></i> খরচের খাতা (Expense Ledger)</h3>
                        <div class="exp-actions">
                            <button type="button" class="exp-btn exp-btn-primary" onclick="if(window.switchCustomerSubSection){window.switchCustomerSubSection('cust-quick-tx-section');if(window.setQuickTxType)window.setQuickTxType('Expense');}">
                                <i class="fa-solid fa-plus"></i> নতুন খরচ লিখুন
                            </button>
                            <button type="button" class="exp-btn" onclick="window.exportExpenseExcel()">
                                <i class="fa-solid fa-file-excel" style="color:#16a34a;"></i> Excel
                            </button>
                            <button type="button" class="exp-btn" onclick="window.print()">
                                <i class="fa-solid fa-print" style="color:#0284c7;"></i> Print / PDF
                            </button>
                        </div>
                    </div>

                    <div class="exp-summary-grid">
                        <div class="exp-stat-card">
                            <div class="exp-stat-label">নির্বাচিত মোট খরচ (Total Expense)</div>
                            <div class="exp-stat-val" id="expTotalSum">৳ 0.00</div>
                        </div>
                        <div class="exp-stat-card neutral">
                            <div class="exp-stat-label">মোট এন্ট্রি সংখ্যা</div>
                            <div class="exp-stat-val" id="expTotalCount">0 টি</div>
                        </div>
                    </div>

                    <div class="exp-filter-grid">
                        <div class="exp-field">
                            <label>খরচের খাত (Category)</label>
                            <select id="expFilterCat" class="exp-input" onchange="window.renderExpenseLedger()">
                                <option value="ALL">সব খরচ (All Expenses)</option>
                            </select>
                        </div>
                        <div class="exp-field">
                            <label>শুরুর তারিখ (From)</label>
                            <input type="date" id="expFilterFrom" class="exp-input" onchange="window.renderExpenseLedger()">
                        </div>
                        <div class="exp-field">
                            <label>শেষ তারিখ (To)</label>
                            <input type="date" id="expFilterTo" class="exp-input" onchange="window.renderExpenseLedger()">
                        </div>
                        <div class="exp-field">
                            <label>খুঁজুন (বিবরণ / মাধ্যম)</label>
                            <input type="text" id="expFilterSearch" class="exp-input" placeholder="যেমন: গাড়িভাড়া, Cash..." oninput="window.renderExpenseLedger()">
                        </div>
                    </div>

                    <div class="exp-quick-dates">
                        <button type="button" class="exp-qdate-btn" onclick="window.setExpDatePreset('today', this)">আজ (Today)</button>
                        <button type="button" class="exp-qdate-btn" onclick="window.setExpDatePreset('month', this)">এই মাস (This Month)</button>
                        <button type="button" class="exp-qdate-btn active" onclick="window.setExpDatePreset('all', this)">সবসময় (All Time)</button>
                    </div>
                </div>

                <div class="exp-table-card">
                    <div style="overflow-x:auto;">
                        <table class="exp-table">
                            <thead>
                                <tr>
                                    <th style="width:55px;">ক্রম</th>
                                    <th style="width:130px;">তারিখ ও সময়</th>
                                    <th>খরচের খাত</th>
                                    <th>বিবরণ ও মাধ্যম</th>
                                    <th style="text-align:right; width:140px;">পরিমাণ (৳)</th>
                                    <th class="exp-del-col" style="text-align:center; width:75px;">অ্যাকশন</th>
                                </tr>
                            </thead>
                            <tbody id="expLedgerTbody"></tbody>
                        </table>
                    </div>
                </div>
            `;
            parentView.appendChild(sec);
        }
    }

    function syncCategoryDropdown() {
        const sel = document.getElementById('expFilterCat');
        if (!sel) return;
        const prev = sel.value || 'ALL';
        const cats = (window.__qtSettings && window.__qtSettings.expenseCategories) || [
            { key: 'SHOP', label: 'দোকানের ব্যয় (Shop Expense)' },
            { key: 'HOME', label: 'বাড়ি খরচ (Home Expense)' },
            { key: 'PERSONAL', label: 'নিজের খরচ (Personal Expense)' }
        ];
        sel.innerHTML = '<option value="ALL">সব খরচ (All Expenses)</option>';
        cats.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.key;
            opt.textContent = c.label;
            sel.appendChild(opt);
        });
        sel.value = (prev === 'ALL' || cats.some(c => c.key === prev)) ? prev : 'ALL';
    }

    function getFilteredRows() {
        const all = getExpenseRows();
        const cat = (document.getElementById('expFilterCat') && document.getElementById('expFilterCat').value) || 'ALL';
        const from = (document.getElementById('expFilterFrom') && document.getElementById('expFilterFrom').value) || '';
        const to = (document.getElementById('expFilterTo') && document.getElementById('expFilterTo').value) || '';
        const q = ((document.getElementById('expFilterSearch') && document.getElementById('expFilterSearch').value) || '').trim().toLowerCase();

        return all.filter(r => {
            if (cat !== 'ALL' && r.catKey !== cat) return false;
            if (from && r.date < from) return false;
            if (to && r.date > to) return false;
            if (q && !(r.catLabel.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.method.toLowerCase().includes(q))) return false;
            return true;
        });
    }

    window.renderExpenseLedger = function () {
        ensureExpenseUI();
        syncCategoryDropdown();
        const tbody = document.getElementById('expLedgerTbody');
        if (!tbody) return;

        const rows = getFilteredRows();
        const total = rows.reduce((s, r) => s + r.amount, 0);

        const sumEl = document.getElementById('expTotalSum');
        const cntEl = document.getElementById('expTotalCount');
        if (sumEl) sumEl.textContent = '৳ ' + total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (cntEl) cntEl.textContent = rows.length + ' টি';

        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:32px; color:#94a3b8; font-size:0.95rem;">এই ফিল্টারে কোনো খরচ পাওয়া যায়নি।</td></tr>';
            return;
        }

        tbody.innerHTML = rows.map((r, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>
                    <div style="font-weight:700;">${r.date}</div>
                    <div style="font-size:0.78rem; color:#64748b;">${r.time || ''}</div>
                </td>
                <td><span class="exp-cat-badge">${r.catLabel}</span></td>
                <td>${r.description}</td>
                <td style="text-align:right; font-weight:800; color:#dc2626; font-variant-numeric:tabular-nums;">৳ ${r.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td class="exp-del-col" style="text-align:center;">
                    <button type="button" onclick="window.deleteQuickTransaction('${r.id}')" title="Delete Expense" style="border:none;background:#fee2e2;color:#dc2626;padding:6px 10px;border-radius:8px;cursor:pointer;font-size:0.85rem;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    };

    window.setExpDatePreset = function (preset, btn) {
        document.querySelectorAll('.exp-qdate-btn').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        const fromEl = document.getElementById('expFilterFrom');
        const toEl = document.getElementById('expFilterTo');
        const today = new Date().toISOString().split('T')[0];
        if (preset === 'today') {
            if (fromEl) fromEl.value = today;
            if (toEl) toEl.value = today;
        } else if (preset === 'month') {
            if (fromEl) fromEl.value = today.substring(0, 7) + '-01';
            if (toEl) toEl.value = today;
        } else {
            if (fromEl) fromEl.value = '';
            if (toEl) toEl.value = '';
        }
        window.renderExpenseLedger();
    };

    window.openExpenseLedger = function () {
        ensureExpenseUI();
        if (typeof window.switchCustomerSubSection === 'function') {
            window.switchCustomerSubSection('cust-expense-ledger-section');
        }
        document.querySelectorAll('#menu-cust-parent .submenu-item').forEach(i => i.classList.remove('active'));
        const subLi = document.getElementById('sub-expense-ledger');
        if (subLi) subLi.classList.add('active');
        const top = document.getElementById('top-title');
        if (top) top.innerText = 'খরচের খাতা (EXPENSE LEDGER)';
        window.renderExpenseLedger();
    };

    window.exportExpenseExcel = function () {
        if (typeof XLSX === 'undefined') {
            if (typeof window.showToast === 'function') window.showToast('Excel library not loaded', 'error');
            return;
        }
        const rows = getFilteredRows();
        const data = [['ক্রম', 'তারিখ', 'সময়', 'খরচের খাত', 'বিবরণ ও মাধ্যম', 'পরিমাণ (টাকা)']];
        rows.forEach((r, idx) => {
            data.push([idx + 1, r.date, r.time, r.catLabel, r.description, r.amount]);
        });
        const ws = XLSX.utils.aoa_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Expense Ledger');
        XLSX.writeFile(wb, 'Expense_Ledger_' + new Date().toISOString().split('T')[0] + '.xlsx');
    };

    // DOM প্রস্তুত হলে সাইডবার ও প্যানেল বসিয়ে দেওয়া
    const waitEl = setInterval(() => {
        if (document.getElementById('customer-ledger-view') && document.querySelector('#menu-cust-parent .submenu-list')) {
            clearInterval(waitEl);
            ensureExpenseUI();
        }
    }, 300);
})();