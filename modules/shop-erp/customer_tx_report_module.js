/**
 * Mousumi Computer ERP - Customer & Transaction Report Module
 * Independent Module under Customer Management
 * Language: 100% English | Theme: Unified Emerald Green (#059669)
 */
(function () {
    'use strict';

    const rptStyles = `
        #cust-tx-report-section { font-family: 'Plus Jakarta Sans', 'Tiro Bangla', sans-serif; }
        .ctr-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:20px 24px; margin-bottom:18px; box-shadow:0 2px 10px rgba(15,23,42,0.03); }
        .ctr-head { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; border-bottom:1px solid #f1f5f9; padding-bottom:14px; }
        .ctr-title { font-size:1.2rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:10px; margin:0; }
        .ctr-actions { display:flex; gap:8px; flex-wrap:wrap; }
        .ctr-btn { border:1px solid #cbd5e1; background:#fff; color:#334155; padding:8px 14px; border-radius:10px; font-size:0.88rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:0.15s; }
        .ctr-btn:hover { background:#ecfdf5; border-color:#6ee7b7; color:#047857; }
        .ctr-btn-primary { background:#059669; color:#fff; border-color:#059669; }
        .ctr-btn-primary:hover { background:#047857; border-color:#047857; color:#fff; }
        .ctr-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:18px; }
        .ctr-kpi { background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:14px 18px; }
        .ctr-kpi.received { background:#ecfdf5; border-color:#a7f3d0; }
        .ctr-kpi-label { font-size:0.8rem; font-weight:700; color:#475569; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.02em; }
        .ctr-kpi-val { font-size:1.4rem; font-weight:800; color:#0f172a; font-variant-numeric:tabular-nums; }
        .ctr-kpi.received .ctr-kpi-val { color:#047857; }
        .ctr-kpi.given .ctr-kpi-val { color:#b45309; }
        .ctr-kpi.expense .ctr-kpi-val { color:#dc2626; }
        .ctr-filter-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:12px; align-items:end; }
        .ctr-field label { display:block; font-size:0.8rem; font-weight:700; color:#475569; margin-bottom:5px; text-transform:uppercase; }
        .ctr-input { width:100%; height:42px; padding:8px 12px; border:1px solid #cbd5e1; border-radius:10px; font-size:0.94rem; outline:none; background:#fff; color:#0f172a; box-sizing:border-box; }
        .ctr-input:focus { border-color:#059669; box-shadow:0 0 0 3px rgba(5,150,105,0.14); }
        .ctr-quick-dates { display:flex; gap:6px; flex-wrap:wrap; margin-top:12px; align-items:center; }
        .ctr-qdate-btn { padding:6px 14px; border-radius:999px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-size:0.82rem; font-weight:700; cursor:pointer; transition:0.15s; }
        .ctr-qdate-btn.active { background:#059669; color:#fff; border-color:#059669; }
        .ctr-table-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden; box-shadow:0 2px 10px rgba(15,23,42,0.03); }
        .ctr-table { width:100%; border-collapse:collapse; }
        .ctr-table th { background:#f8fafc; padding:12px 14px; font-size:0.8rem; font-weight:800; color:#475569; text-align:left; text-transform:uppercase; border-bottom:1px solid #e2e8f0; }
        .ctr-table td { padding:11px 14px; font-size:0.93rem; color:#0f172a; border-bottom:1px solid #f1f5f9; }
        .ctr-table tr:hover td { background:#f0fdf4; }
        .ctr-table tfoot td { background:#ecfdf5; font-weight:800; font-size:0.96rem; border-top:2px solid #a7f3d0; padding:13px 14px; color:#065f46; }
        .ctr-badge { display:inline-block; padding:3px 10px; border-radius:999px; font-size:0.78rem; font-weight:700; }
        .ctr-badge.received { background:#d1fae5; color:#065f46; }
        .ctr-badge.given { background:#fef3c7; color:#92400e; }
        .ctr-badge.expense { background:#fee2e2; color:#991b1b; }
    `;

    if (!document.getElementById('ctr-report-css')) {
        const st = document.createElement('style');
        st.id = 'ctr-report-css';
        st.textContent = rptStyles;
        document.head.appendChild(st);
    }

    function normBn(str) {
        return String(str || '').normalize('NFC').toLowerCase().trim();
    }

    function classifyTransaction(t) {
        const custs = window.customers || [];
        const cats = (window.__qtSettings && window.__qtSettings.expenseCategories) || [
            { key: 'SHOP', label: 'Shop Expense' },
            { key: 'HOME', label: 'Home Expense' },
            { key: 'PERSONAL', label: 'Personal Expense' }
        ];
        const cust = custs.find(c => String(c.id) === String(t.customerId));
        const rawCustName = cust ? String(cust.name || '') : String(t.customerName || '');
        const desc = String(t.description || t.method || '-');
        const debit = Number(t.debit) || 0;
        const credit = Number(t.credit) || 0;

        const isExpType = t.type === 'Expense' || String(t.customerId || '').startsWith('EXPENSE_');
        const nCust = normBn(rawCustName);
        const nDesc = normBn(desc);

        const isLegacyExp = (
            nCust.includes('দোকানের ব্য') || nCust.includes('দোকান ব্য') || nCust.includes('দোকান খরচ') || nCust.includes('দোকানের খরচ') ||
            nCust.includes('বাড়ি') || nCust.includes('বাড়ি') || nCust.includes('বাসা') ||
            nCust.includes('নিজের') || nCust.includes('ব্যক্তিগত') ||
            nCust.includes('shop expense') || nCust.includes('home expense') || nCust.includes('personal expense') ||
            nCust.includes('খরচ') || nCust.includes('ব্যয়') || nCust.includes('ব্যয়') ||
            nDesc.includes('দোকানের ব্য')
        );

        let category = 'Given';
        let partyName = rawCustName || 'General Customer';
        let received = 0, given = 0, expense = 0;

        if (isExpType) {
            category = 'Expense';
            const expKey = String(t.customerId || 'SHOP').replace(/^EXPENSE_/, '');
            const found = cats.find(c => c.key === expKey);
            if (found) partyName = found.label;
            else if (expKey === 'HOME') partyName = 'Home Expense';
            else if (expKey === 'PERSONAL') partyName = 'Personal Expense';
            else if (expKey === 'SHOP') partyName = 'Shop Expense';
            else partyName = expKey || 'Expense';
            expense = debit > 0 ? debit : credit;
        } else if (isLegacyExp && debit > 0) {
            category = 'Expense';
            if (nCust.includes('বাড়ি') || nCust.includes('বাড়ি') || nCust.includes('বাসা')) partyName = 'Home Expense';
            else if (nCust.includes('নিজের') || nCust.includes('ব্যক্তিগত')) partyName = 'Personal Expense';
            else partyName = rawCustName || 'Shop Expense';
            expense = debit;
        } else if (t.type === 'Credit' || credit > 0) {
            category = 'Received';
            received = credit > 0 ? credit : debit;
        } else {
            category = 'Given';
            given = debit;
        }

        return {
            id: t.id,
            date: String(t.date || ''),
            time: String(t.time || ''),
            timestamp: Number(t.timestamp || 0),
            partyName,
            category,
            description: desc,
            method: String(t.method || '-'),
            received,
            given,
            expense
        };
    }

    function ensureReportUI() {
        // 1. Add Sidebar Submenu under Customer Management
        if (!document.getElementById('sub-tx-report')) {
            const custSub = document.querySelector('#menu-cust-parent .submenu-list');
            if (custSub) {
                const li = document.createElement('li');
                li.className = 'submenu-item';
                li.id = 'sub-tx-report';
                li.innerHTML = `<a onclick="window.openCustomerTxReport()"><i class="fa-solid fa-angle-right"></i> <span>Transaction Report</span></a>`;
                custSub.appendChild(li);
            }
        }

        // 2. Add Section inside #customer-ledger-view
        const parentView = document.getElementById('customer-ledger-view');
        if (parentView && !document.getElementById('cust-tx-report-section')) {
            const today = new Date().toISOString().split('T')[0];
            const sec = document.createElement('div');
            sec.id = 'cust-tx-report-section';
            sec.className = 'cust-sub-section';
            sec.style.display = 'none';
            sec.innerHTML = `
                <div class="ctr-card">
                    <div class="ctr-head">
                        <h3 class="ctr-title"><i class="fa-solid fa-file-invoice-dollar" style="color:#059669;"></i> Transaction Report</h3>
                        <div class="ctr-actions">
                            <button type="button" class="ctr-btn" onclick="window.exportCustomerTxExcel()">
                                <i class="fa-solid fa-file-excel" style="color:#059669;"></i> Export Excel
                            </button>
                            <button type="button" class="ctr-btn ctr-btn-primary" onclick="window.printCustomerTxReport()">
                                <i class="fa-solid fa-file-pdf"></i> View PDF
                            </button>
                        </div>
                    </div>

                    <div class="ctr-kpi-grid">
                        <div class="ctr-kpi received">
                            <div class="ctr-kpi-label">Total Received (+)</div>
                            <div class="ctr-kpi-val" id="ctrTotalReceived">৳ 0.00</div>
                        </div>
                        <div class="ctr-kpi given">
                            <div class="ctr-kpi-label">Total Given (−)</div>
                            <div class="ctr-kpi-val" id="ctrTotalGiven">৳ 0.00</div>
                        </div>
                        <div class="ctr-kpi expense">
                            <div class="ctr-kpi-label">Total Expense (−)</div>
                            <div class="ctr-kpi-val" id="ctrTotalExpense">৳ 0.00</div>
                        </div>
                    </div>

                    <div class="ctr-filter-grid">
                        <div class="ctr-field">
                            <label>From Date</label>
                            <input type="date" id="ctrFromDate" class="ctr-input" value="${today}" onchange="window.renderCustomerTxReport()">
                        </div>
                        <div class="ctr-field">
                            <label>To Date</label>
                            <input type="date" id="ctrToDate" class="ctr-input" value="${today}" onchange="window.renderCustomerTxReport()">
                        </div>
                        <div class="ctr-field">
                            <label>Transaction Type</label>
                            <select id="ctrTypeFilter" class="ctr-input" onchange="window.renderCustomerTxReport()">
                                <option value="ALL">All Types</option>
                                <option value="Received">Received Only</option>
                                <option value="Given">Given Only</option>
                                <option value="Expense">Expense Only</option>
                            </select>
                        </div>
                        <div class="ctr-field">
                            <label>Search Customer / Note</label>
                            <input type="text" id="ctrSearchInput" class="ctr-input" placeholder="Search name, method, or note..." oninput="window.renderCustomerTxReport()">
                        </div>
                    </div>

                    <div class="ctr-quick-dates">
                        <button type="button" class="ctr-qdate-btn active" onclick="window.setCtrDatePreset('today', this)">Today</button>
                        <button type="button" class="ctr-qdate-btn" onclick="window.setCtrDatePreset('yesterday', this)">Yesterday</button>
                        <button type="button" class="ctr-qdate-btn" onclick="window.setCtrDatePreset('month', this)">This Month</button>
                        <button type="button" class="ctr-qdate-btn" onclick="window.setCtrDatePreset('all', this)">All Time</button>
                        <span id="ctrCountInfo" style="margin-left:auto; font-size:0.84rem; font-weight:700; color:#64748b;">0 Records</span>
                    </div>
                </div>

                <div class="ctr-table-card">
                    <div style="overflow-x:auto;">
                        <table class="ctr-table">
                            <thead>
                                <tr>
                                    <th style="width:55px;">SL</th>
                                    <th style="width:125px;">Date &amp; Time</th>
                                    <th>Customer / Category</th>
                                    <th style="width:105px;">Type</th>
                                    <th>Particulars / Method</th>
                                    <th style="text-align:right;">Received (৳)</th>
                                    <th style="text-align:right;">Given (৳)</th>
                                    <th style="text-align:right;">Expense (৳)</th>
                                </tr>
                            </thead>
                            <tbody id="ctrReportTbody"></tbody>
                            <tfoot id="ctrReportTfoot"></tfoot>
                        </table>
                    </div>
                </div>
            `;
            parentView.appendChild(sec);
        }
    }

    function getFilteredReportRows() {
        const txs = window.customerTransactions || [];
        const from = (document.getElementById('ctrFromDate') && document.getElementById('ctrFromDate').value) || '';
        const to = (document.getElementById('ctrToDate') && document.getElementById('ctrToDate').value) || '';
        const typeFilter = (document.getElementById('ctrTypeFilter') && document.getElementById('ctrTypeFilter').value) || 'ALL';
        const q = ((document.getElementById('ctrSearchInput') && document.getElementById('ctrSearchInput').value) || '').trim().toLowerCase();

        const rows = [];
        txs.forEach(t => {
            if (!t) return;
            let d = String(t.date || '').trim();
            if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(d)) {
                const p = d.split(/[-/]/);
                d = `${p[2]}-${p[1]}-${p[0]}`;
            }
            if (from && d < from) return;
            if (to && d > to) return;

            const row = classifyTransaction(t);
            if (typeFilter !== 'ALL' && row.category !== typeFilter) return;
            if (q && !(row.partyName.toLowerCase().includes(q) || row.description.toLowerCase().includes(q) || row.method.toLowerCase().includes(q))) return;

            rows.push(row);
        });

        rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || (a.timestamp - b.timestamp));
        return rows;
    }

    function fmtNum(n) {
        return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    window.renderCustomerTxReport = function () {
        ensureReportUI();
        const tbody = document.getElementById('ctrReportTbody');
        const tfoot = document.getElementById('ctrReportTfoot');
        if (!tbody || !tfoot) return;

        const rows = getFilteredReportRows();
        let sumRec = 0, sumGiv = 0, sumExp = 0;
        rows.forEach(r => { sumRec += r.received; sumGiv += r.given; sumExp += r.expense; });

        const elRec = document.getElementById('ctrTotalReceived');
        const elGiv = document.getElementById('ctrTotalGiven');
        const elExp = document.getElementById('ctrTotalExpense');
        const elCnt = document.getElementById('ctrCountInfo');

        if (elRec) elRec.textContent = '৳ ' + fmtNum(sumRec);
        if (elGiv) elGiv.textContent = '৳ ' + fmtNum(sumGiv);
        if (elExp) elExp.textContent = '৳ ' + fmtNum(sumExp);
        if (elCnt) elCnt.textContent = rows.length + ' Records';

        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:32px; color:#94a3b8; font-size:0.95rem;">No transactions found for the selected criteria.</td></tr>';
            tfoot.innerHTML = '';
            return;
        }

        tbody.innerHTML = rows.map((r, idx) => {
            const bCls = r.category === 'Received' ? 'received' : (r.category === 'Given' ? 'given' : 'expense');
            return `
                <tr>
                    <td>${idx + 1}</td>
                    <td>
                        <div style="font-weight:700;">${r.date}</div>
                        <div style="font-size:0.78rem; color:#64748b;">${r.time || ''}</div>
                    </td>
                    <td style="font-weight:700;">${r.partyName}</td>
                    <td><span class="ctr-badge ${bCls}">${r.category}</span></td>
                    <td>${r.description}</td>
                    <td style="text-align:right; font-weight:700; color:#047857; font-variant-numeric:tabular-nums;">${r.received > 0 ? fmtNum(r.received) : '-'}</td>
                    <td style="text-align:right; font-weight:700; color:#b45309; font-variant-numeric:tabular-nums;">${r.given > 0 ? fmtNum(r.given) : '-'}</td>
                    <td style="text-align:right; font-weight:700; color:#dc2626; font-variant-numeric:tabular-nums;">${r.expense > 0 ? fmtNum(r.expense) : '-'}</td>
                </tr>
            `;
        }).join('');

        tfoot.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:right;">Sub Total (${rows.length} Transactions):</td>
                <td style="text-align:right; font-variant-numeric:tabular-nums;">৳ ${fmtNum(sumRec)}</td>
                <td style="text-align:right; font-variant-numeric:tabular-nums;">৳ ${fmtNum(sumGiv)}</td>
                <td style="text-align:right; font-variant-numeric:tabular-nums;">৳ ${fmtNum(sumExp)}</td>
            </tr>
        `;
    };

    window.setCtrDatePreset = function (preset, btn) {
        document.querySelectorAll('.ctr-qdate-btn').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        const fromEl = document.getElementById('ctrFromDate');
        const toEl = document.getElementById('ctrToDate');
        const now = new Date();
        const today = now.toISOString().split('T')[0];

        if (preset === 'today') {
            if (fromEl) fromEl.value = today;
            if (toEl) toEl.value = today;
        } else if (preset === 'yesterday') {
            const y = new Date(now);
            y.setDate(y.getDate() - 1);
            const yStr = y.toISOString().split('T')[0];
            if (fromEl) fromEl.value = yStr;
            if (toEl) toEl.value = yStr;
        } else if (preset === 'month') {
            if (fromEl) fromEl.value = today.substring(0, 7) + '-01';
            if (toEl) toEl.value = today;
        } else {
            if (fromEl) fromEl.value = '';
            if (toEl) toEl.value = '';
        }
        window.renderCustomerTxReport();
    };

    window.openCustomerTxReport = function () {
        ensureReportUI();
        if (typeof window.switchCustomerSubSection === 'function') {
            window.switchCustomerSubSection('cust-tx-report-section');
        }
        document.querySelectorAll('#menu-cust-parent .submenu-item').forEach(i => i.classList.remove('active'));
        const subLi = document.getElementById('sub-tx-report');
        if (subLi) subLi.classList.add('active');
        const top = document.getElementById('top-title');
        if (top) top.innerText = 'TRANSACTION REPORT';
        window.renderCustomerTxReport();
    };

    window.exportCustomerTxExcel = function () {
        if (typeof XLSX === 'undefined') {
            if (typeof window.showToast === 'function') window.showToast('Excel library not loaded', 'error');
            return;
        }
        const rows = getFilteredReportRows();
        const data = [['SL', 'Date', 'Time', 'Customer / Category', 'Type', 'Particulars / Method', 'Received (BDT)', 'Given (BDT)', 'Expense (BDT)']];
        rows.forEach((r, idx) => {
            data.push([idx + 1, r.date, r.time, r.partyName, r.category, r.description, r.received, r.given, r.expense]);
        });
        const ws = XLSX.utils.aoa_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Transaction Report');
        XLSX.writeFile(wb, 'Transaction_Report_' + new Date().toISOString().split('T')[0] + '.xlsx');
    };

    window.printCustomerTxReport = async function () {
        if (!window.ERP_PDF) {
            if (typeof window.showToast === 'function') window.showToast('Vector PDF Engine is loading...', 'warning');
            return;
        }
        const rows = getFilteredReportRows();
        const from = (document.getElementById('ctrFromDate') && document.getElementById('ctrFromDate').value) || 'Start';
        const to = (document.getElementById('ctrToDate') && document.getElementById('ctrToDate').value) || 'Latest';
        let sumRec = 0, sumGiv = 0, sumExp = 0;
        rows.forEach(r => { sumRec += r.received; sumGiv += r.given; sumExp += r.expense; });

        await window.ERP_PDF.openTableReport({
            title: 'Transaction Statement Report',
            subTitle: 'Unified Customer & Expense Ledger Summary',
            periodText: `Period: ${from} to ${to}`,
            metaRight: `Total Records: ${rows.length}`,
            orientation: 'portrait',
            summaryBoxes: [
                { label: 'Total Received (+)', value: '৳ ' + fmtNum(sumRec), color: '#047857' },
                { label: 'Total Given (-)',    value: '৳ ' + fmtNum(sumGiv), color: '#b45309' },
                { label: 'Total Expense (-)',  value: '৳ ' + fmtNum(sumExp), color: '#dc2626' }
            ],
            columns: [
                { header: 'SL', width: '22pt', align: 'center' },
                { header: 'Date & Time', width: '78pt', align: 'center', fontSize: '7.6pt', noWrap: true },
                { header: 'Customer / Category', width: '1.2fr', align: 'left' },
                { header: 'Particulars / Method', width: '1.3fr', align: 'left' },
                { header: 'Received', width: '58pt', align: 'right' },
                { header: 'Given', width: '58pt', align: 'right' },
                { header: 'Expense', width: '54pt', align: 'right' }
            ],
            rows: rows.map((r, i) => [
                String(i + 1),
                `${r.date} ${r.time}`.trim(),
                r.partyName,
                r.description,
                r.received > 0 ? fmtNum(r.received) : '-',
                r.given > 0 ? fmtNum(r.given) : '-',
                r.expense > 0 ? fmtNum(r.expense) : '-'
            ]),
            totalsRow: [
                '', '', 'Sub Total', `${rows.length} Entries`,
                '৳ ' + fmtNum(sumRec),
                '৳ ' + fmtNum(sumGiv),
                '৳ ' + fmtNum(sumExp)
            ],
            signatures: ['Prepared By', 'Authorized Signature']
        });
    };

    

    const waitEl = setInterval(() => {
        if (document.getElementById('customer-ledger-view') && document.querySelector('#menu-cust-parent .submenu-list')) {
            clearInterval(waitEl);
            ensureReportUI();
            setTimeout(ensureReportUI, 1200);
            setTimeout(ensureReportUI, 2500);
        }
    }, 300);
})();