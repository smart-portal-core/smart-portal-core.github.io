/**
 * Mousumi Computer ERP - Expense Ledger Module
 * Language: 100% English | Theme: Unified Emerald Green (#059669)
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
        .exp-btn:hover { background:#ecfdf5; border-color:#6ee7b7; color:#047857; }
        .exp-btn-primary { background:#059669; color:#fff; border-color:#059669; }
        .exp-btn-primary:hover { background:#047857; border-color:#047857; color:#fff; }
        .exp-summary-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:18px; }
        .exp-stat-card { background:#ecfdf5; border:1px solid #a7f3d0; border-radius:14px; padding:14px 18px; }
        .exp-stat-card.neutral { background:#f8fafc; border-color:#e2e8f0; }
        .exp-stat-label { font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.02em; }
        .exp-stat-val { font-size:1.45rem; font-weight:800; color:#047857; font-variant-numeric:tabular-nums; }
        .exp-stat-card.neutral .exp-stat-val { color:#0f172a; }
        .exp-filter-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; align-items:end; }
        .exp-field label { display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:5px; text-transform:uppercase; }
        .exp-input { width:100%; height:42px; padding:8px 12px; border:1px solid #cbd5e1; border-radius:10px; font-size:0.95rem; outline:none; background:#fff; color:#0f172a; box-sizing:border-box; }
        .exp-input:focus { border-color:#059669; box-shadow:0 0 0 3px rgba(5,150,105,0.14); }
        .exp-quick-dates { display:flex; gap:6px; flex-wrap:wrap; margin-top:12px; }
        .exp-qdate-btn { padding:6px 14px; border-radius:999px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-size:0.82rem; font-weight:700; cursor:pointer; transition:0.15s; }
        .exp-qdate-btn.active { background:#059669; color:#fff; border-color:#059669; }
        .exp-table-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden; box-shadow:0 2px 10px rgba(15,23,42,0.03); }
        .exp-table { width:100%; border-collapse:collapse; }
        .exp-table th { background:#f8fafc; padding:12px 14px; font-size:0.82rem; font-weight:800; color:#475569; text-align:left; text-transform:uppercase; border-bottom:1px solid #e2e8f0; }
        .exp-table td { padding:12px 14px; font-size:0.94rem; color:#0f172a; border-bottom:1px solid #f1f5f9; }
        .exp-table tr:hover td { background:#f0fdf4; }
        .exp-cat-badge { display:inline-block; padding:4px 11px; border-radius:999px; background:#d1fae5; color:#065f46; font-size:0.82rem; font-weight:700; }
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

    function normBn(str) {
        return String(str || '').normalize('NFC').toLowerCase().trim();
    }

    function detectLegacyExpenseCategory(custName) {
        const n = normBn(custName);
        if (!n) return null;

        // Home Expense (বাড়ি খরচ / বাড়ি খরচ / বাসা খরচ)
        if (n.includes('বাড়ি') || n.includes('বাড়ি') || n.includes('বাসা') || n.includes('home expense') || n.includes('home cost')) {
            return { key: 'HOME', label: 'Home Expense' };
        }
        // Personal Expense (নিজের খরচ / ব্যক্তিগত)
        if (n.includes('নিজের') || n.includes('ব্যক্তিগত') || n.includes('personal expense')) {
            return { key: 'PERSONAL', label: 'Personal Expense' };
        }
        // Shop Expense (দোকানের ব্যয় / দোকান খরচ / জেনারেল খরচ)
        if (n.includes('দোকানের ব্য') || n.includes('দোকান ব্য') || n.includes('দোকান খরচ') || n.includes('দোকানের খরচ') || n.includes('shop expense') || n.includes('খরচ') || n.includes('ব্যয়') || n.includes('ব্যয়')) {
            return { key: 'SHOP', label: 'Shop Expense' };
        }
        return null;
    }

    function getExpenseRows() {
        const txs = window.customerTransactions || [];
        const custs = window.customers || [];
        const cats = (window.__qtSettings && window.__qtSettings.expenseCategories) || [
            { key: 'SHOP', label: 'Shop Expense' },
            { key: 'HOME', label: 'Home Expense' },
            { key: 'PERSONAL', label: 'Personal Expense' }
        ];

        const rows = [];
        txs.forEach(t => {
            if (!t) return;
            const cust = custs.find(c => c.id === t.customerId);
            const cName = cust ? String(cust.name || '') : '';
            const isNewExp = t.type === 'Expense' || (t.customerId && String(t.customerId).startsWith('EXPENSE_'));
            const legacyCat = !isNewExp ? detectLegacyExpenseCategory(cName) : null;
            const amt = Number(t.debit || t.amount || 0);

            if (!isNewExp && (!legacyCat || amt <= 0)) return;

            let catKey = 'SHOP';
            let catLabel = 'Shop Expense';
            if (isNewExp) {
                catKey = String(t.customerId || 'SHOP').replace(/^EXPENSE_/, '');
                const found = cats.find(c => c.key === catKey);
                if (found) catLabel = found.label;
                else if (catKey === 'HOME') catLabel = 'Home Expense';
                else if (catKey === 'PERSONAL') catLabel = 'Personal Expense';
                else if (catKey === 'SHOP') catLabel = 'Shop Expense';
                else catLabel = catKey;
            } else if (legacyCat) {
                catKey = legacyCat.key;
                catLabel = legacyCat.label;
            }

            rows.push({
                id: t.id,
                date: t.date || '',
                time: t.time || '',
                timestamp: t.timestamp || 0,
                catKey,
                catLabel,
                sourceName: cName,
                description: t.description || t.method || '-',
                method: t.method || '-',
                amount: amt
            });
        });

        rows.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || (b.timestamp - a.timestamp));
        return rows;
    }

    function ensureExpenseUI() {
        // 1. Add Sidebar Submenu under Customer Management
        if (!document.getElementById('sub-expense-ledger')) {
            const custSub = document.querySelector('#menu-cust-parent .submenu-list');
            if (custSub) {
                const li = document.createElement('li');
                li.className = 'submenu-item';
                li.id = 'sub-expense-ledger';
                li.innerHTML = `<a onclick="window.openExpenseLedger()"><i class="fa-solid fa-angle-right"></i> <span>Expense Ledger</span></a>`;
                custSub.appendChild(li);
            }
        }

        // 2. Add View Panel inside #customer-ledger-view
        const parentView = document.getElementById('customer-ledger-view');
        if (parentView && !document.getElementById('cust-expense-ledger-section')) {
            const sec = document.createElement('div');
            sec.id = 'cust-expense-ledger-section';
            sec.className = 'cust-sub-section';
            sec.style.display = 'none';
            sec.innerHTML = `
                <div class="exp-top-card">
                    <div class="exp-head-row">
                        <h3 class="exp-title"><i class="fa-solid fa-book-open" style="color:#059669;"></i> Expense Ledger</h3>
                        <div class="exp-actions">
                            <button type="button" class="exp-btn exp-btn-primary" onclick="if(window.switchCustomerSubSection){window.switchCustomerSubSection('cust-quick-tx-section');if(window.setQuickTxType)window.setQuickTxType('Expense');}">
                                <i class="fa-solid fa-plus"></i> Add New Expense
                            </button>
                            <button type="button" class="exp-btn" onclick="window.exportExpenseExcel()">
                                <i class="fa-solid fa-file-excel" style="color:#059669;"></i> Export Excel
                            </button>
                            <button type="button" class="exp-btn" onclick="window.print()">
                                <i class="fa-solid fa-print" style="color:#047857;"></i> Print / PDF
                            </button>
                        </div>
                    </div>

                    <div class="exp-summary-grid">
                        <div class="exp-stat-card">
                            <div class="exp-stat-label">Total Filtered Expenses</div>
                            <div class="exp-stat-val" id="expTotalSum">৳ 0.00</div>
                        </div>
                        <div class="exp-stat-card neutral">
                            <div class="exp-stat-label">Total Entries</div>
                            <div class="exp-stat-val" id="expTotalCount">0</div>
                        </div>
                    </div>

                    <div class="exp-filter-grid">
                        <div class="exp-field">
                            <label>Expense Category</label>
                            <select id="expFilterCat" class="exp-input" onchange="window.renderExpenseLedger()">
                                <option value="ALL">All Expenses</option>
                            </select>
                        </div>
                        <div class="exp-field">
                            <label>From Date</label>
                            <input type="date" id="expFilterFrom" class="exp-input" onchange="window.renderExpenseLedger()">
                        </div>
                        <div class="exp-field">
                            <label>To Date</label>
                            <input type="date" id="expFilterTo" class="exp-input" onchange="window.renderExpenseLedger()">
                        </div>
                        <div class="exp-field">
                            <label>Search</label>
                            <input type="text" id="expFilterSearch" class="exp-input" placeholder="Search particulars or method..." oninput="window.renderExpenseLedger()">
                        </div>
                    </div>

                    <div class="exp-quick-dates">
                        <button type="button" class="exp-qdate-btn" onclick="window.setExpDatePreset('today', this)">Today</button>
                        <button type="button" class="exp-qdate-btn" onclick="window.setExpDatePreset('month', this)">This Month</button>
                        <button type="button" class="exp-qdate-btn active" onclick="window.setExpDatePreset('all', this)">All Time</button>
                    </div>
                </div>

                <div class="exp-table-card">
                    <div style="overflow-x:auto;">
                        <table class="exp-table">
                            <thead>
                                <tr>
                                    <th style="width:55px;">SL</th>
                                    <th style="width:130px;">Date &amp; Time</th>
                                    <th>Category</th>
                                    <th>Particulars / Method</th>
                                    <th style="text-align:right; width:140px;">Amount (৳)</th>
                                    <th class="exp-del-col" style="text-align:center; width:75px;">Action</th>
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
            { key: 'SHOP', label: 'Shop Expense' },
            { key: 'HOME', label: 'Home Expense' },
            { key: 'PERSONAL', label: 'Personal Expense' }
        ];
        sel.innerHTML = '<option value="ALL">All Expenses</option>';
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
            if (q && !(r.catLabel.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.method.toLowerCase().includes(q) || r.sourceName.toLowerCase().includes(q))) return false;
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
        if (cntEl) cntEl.textContent = String(rows.length);

        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:32px; color:#94a3b8; font-size:0.95rem;">No expense records found for the selected filters.</td></tr>';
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
        if (top) top.innerText = 'EXPENSE LEDGER';
        window.renderExpenseLedger();
    };

    window.exportExpenseExcel = function () {
        if (typeof XLSX === 'undefined') {
            if (typeof window.showToast === 'function') window.showToast('Excel library not loaded', 'error');
            return;
        }
        const rows = getFilteredRows();
        const data = [['SL', 'Date', 'Time', 'Category', 'Particulars / Method', 'Amount (BDT)']];
        rows.forEach((r, idx) => {
            data.push([idx + 1, r.date, r.time, r.catLabel, r.description, r.amount]);
        });
        const ws = XLSX.utils.aoa_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Expense Ledger');
        XLSX.writeFile(wb, 'Expense_Ledger_' + new Date().toISOString().split('T')[0] + '.xlsx');
    };

    const waitEl = setInterval(() => {
        if (document.getElementById('customer-ledger-view') && document.querySelector('#menu-cust-parent .submenu-list')) {
            clearInterval(waitEl);
            ensureExpenseUI();
            setTimeout(ensureExpenseUI, 1200);
            setTimeout(ensureExpenseUI, 2500);
        }
    }, 300);
})();