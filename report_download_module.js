/**
 * ============================================================================
 * MOUSUMI COMPUTER ERP - DEDICATED REPORT DOWNLOAD CENTER
 * File: report_download_module.js (FIXED & HISTORICALLY ACCURATE VERSION)
 * ============================================================================
 */

(function () {
    "use strict";

    // ১. বাংলা সংখ্যা ও ফরম্যাটিং হেল্পার
    const BN_DIGITS = { "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪", "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯" };
    const toBn = (val) => String(val ?? "").replace(/\d/g, d => BN_DIGITS[d]);

    const toBnMoney = (val) => {
        const num = Number(val) || 0;
        const fmt = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(num));
        return fmt.replace(/\d/g, d => BN_DIGITS[d]);
    };

    const toEnMoney = (val) => {
        const num = Number(val) || 0;
        return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
    };

    const escapeHTML = (str) => String(str ?? "").replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c]);

    const formatTime = (time) => {
        if (!time) return "--:--";
        const parts = String(time).split(":");
        let hour = parseInt(parts[0], 10);
        const minute = String(parts[1] || "00").padStart(2, "0");
        if (Number.isNaN(hour)) return "--:--";
        const ampm = hour >= 12 ? "PM" : "AM";
        hour = hour % 12 || 12;
        return `${toBn(String(hour).padStart(2, "0"))}:${toBn(minute)} ${ampm}`;
    };

    const getBanglaDate = (dateString) => {
        if (!dateString) return { day: "", date: "", month: "", year: "", full: "" };
        const date = new Date(dateString + "T00:00:00");
        const days = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
        const months = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
        return {
            day: days[date.getDay()],
            date: toBn(date.getDate()),
            month: months[date.getMonth()],
            year: toBn(date.getFullYear()),
            full: `${toBn(date.getDate())} ${months[date.getMonth()]} ${toBn(date.getFullYear())}`
        };
    };

    // ২. সিএসএস স্টাইল
    const moduleStyles = `
        <style id="custom-download-module-styles">
            @import url('https://fonts.googleapis.com/css2?family=Tiro+Bangla:ital@0;1&display=swap');

            .view-panel:not(.active) { display: none !important; }
            .view-panel.active { display: block !important; }

            .rpt-center-wrap {
                max-width: 1100px;
                margin: 0 auto;
                font-family: 'Tiro Bangla', serif;
                color: #1e293b;
            }
            .rpt-box {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 24px;
                margin-bottom: 24px;
                box-shadow: 0 1px 3px rgba(0,0,0,0.02);
            }
            .rpt-box-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 1px solid #f1f5f9;
                padding-bottom: 14px;
                margin-bottom: 20px;
            }
            .rpt-box-header h3 { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin: 0; }
            .rpt-box-header span { font-size: 0.82rem; color: #64748b; }
            .rpt-filter-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 16px;
                margin-bottom: 18px;
            }
            .rpt-control-group { display: flex; flex-direction: column; gap: 6px; }
            .rpt-control-group label {
                font-size: 0.8rem;
                font-weight: 600;
                color: #475569;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            .rpt-inp, .rpt-sel {
                width: 100%;
                height: 42px;
                padding: 0 12px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                font-size: 0.95rem;
                font-family: 'Tiro Bangla', serif;
                color: #1e293b;
                background-color: #ffffff;
                outline: none;
                transition: border-color 0.2s;
            }
            .rpt-inp:focus, .rpt-sel:focus { border-color: #0f172a; }
            .rpt-quick-dates {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                margin-bottom: 20px;
                padding-bottom: 16px;
                border-bottom: 1px dashed #e2e8f0;
            }
            .rpt-quick-dates span { font-size: 0.8rem; font-weight: 600; color: #64748b; margin-right: 4px; }
            .rpt-pill-btn {
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                padding: 6px 14px;
                border-radius: 6px;
                font-size: 0.8rem;
                font-weight: 600;
                color: #475569;
                cursor: pointer;
                transition: all 0.15s;
            }
            .rpt-pill-btn:hover, .rpt-pill-btn.active { background: #0f172a; color: #ffffff; border-color: #0f172a; }
            .rpt-action-bar {
                display: flex;
                justify-content: flex-end;
                align-items: center;
                gap: 10px;
                flex-wrap: wrap;
            }
            .rpt-btn-base {
                height: 40px;
                padding: 0 18px;
                border-radius: 8px;
                font-size: 0.88rem;
                font-weight: 600;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                cursor: pointer;
                transition: all 0.2s;
                border: 1px solid transparent;
            }
            .rpt-btn-dark { background: #0f172a; color: #ffffff; }
            .rpt-btn-dark:hover { background: #334155; }
            .rpt-btn-light { background: #ffffff; color: #334155; border-color: #cbd5e1; }
            .rpt-btn-light:hover { background: #f8fafc; border-color: #94a3b8; }
            .rpt-btn-clear { background: transparent; color: #64748b; border: none; }
            .rpt-btn-clear:hover { color: #0f172a; text-decoration: underline; }
            
            .rpt-preview-card {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 25px;
                min-height: 400px;
                overflow-x: auto;
            }
            .rpt-placeholder-state {
                text-align: center;
                padding: 60px 20px;
                color: #94a3b8;
            }
            .rpt-placeholder-state i { font-size: 2.8rem; color: #cbd5e1; margin-bottom: 12px; }
            .rpt-placeholder-state h4 { font-size: 1.05rem; color: #475569; margin-bottom: 4px; }
            
            .clean-report-box {
                max-width: 850px;
                margin: 0 auto;
                background: #ffffff;
                padding: 25px 30px;
                border: 1px solid #cbd5e1;
                font-family: 'Tiro Bangla', Arial, sans-serif;
                color: #0f172a;
            }
            .clean-report-header {
                text-align: center;
                border-bottom: 2px solid #0f172a;
                padding-bottom: 8px;
                margin-bottom: 10px;
            }
            .clean-report-header h2 { font-size: 22px; font-weight: 700; text-transform: uppercase; margin: 0; }
            .clean-report-header h4 { font-size: 15px; font-weight: 600; margin: 2px 0 0 0; color: #334155; }
            .clean-meta-bar {
                display: flex;
                justify-content: space-between;
                font-size: 13.5px;
                margin-bottom: 12px;
                padding: 4px 0;
                border-bottom: 1px dashed #94a3b8;
            }
            .clean-summary-box {
                width: 100%;
                border: 1.5px solid #0f172a;
                border-collapse: collapse;
                margin-bottom: 14px;
            }
            .clean-summary-box th {
                background: #f8fafc;
                padding: 5px 8px;
                font-size: 13.5px;
                border: 1px solid #cbd5e1;
                text-align: center;
                font-weight: 600;
            }
            .clean-summary-box td {
                padding: 6px 8px;
                font-size: 16px;
                font-weight: 700;
                border: 1px solid #cbd5e1;
                text-align: center;
            }
            .clean-tx-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 13.5px;
                margin-bottom: 20px;
            }
            .clean-tx-table th, .clean-tx-table td {
                border: 1px solid #334155;
                padding: 4px 7px;
                line-height: 1.3;
            }
            .clean-tx-table th {
                background-color: #f1f5f9;
                color: #0f172a;
                font-weight: 600;
                text-align: center;
            }
            .clean-tx-table tr.clean-total-row td {
                font-weight: 700;
                background-color: #f8fafc;
                border-top: 1.5px solid #0f172a;
                font-size: 14px;
                padding: 6px 7px;
            }
            .clean-sig-area {
                display: flex;
                justify-content: space-between;
                margin-top: 35px;
                padding: 0 20px;
            }
            .clean-sig-block {
                text-align: center;
                font-size: 13px;
                border-top: 1px solid #0f172a;
                padding-top: 4px;
                width: 150px;
            }

            .dcr-preview-doc {
                font-family: 'Tiro Bangla', serif;
                color: #000;
                background: #fff;
                width: 100%;
                max-width: 820px;
                margin: 0 auto;
            }
            .dcr-preview-header {
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 10px;
                padding-bottom: 6px;
                border-bottom: 1.5px solid #000;
            }
            .dcr-preview-header-center {
                text-align: center;
                flex: 1;
            }
            .dcr-preview-header-center h2 {
                font-size: 19px;
                font-weight: bold;
                letter-spacing: 0.5px;
                margin: 0;
                text-transform: uppercase;
            }
            .dcr-preview-header-center h4 {
                font-size: 13px;
                font-weight: bold;
                margin: 2px 0 0 0;
                text-transform: uppercase;
            }
            .dcr-sec-box { margin-bottom: 12px; }
            .dcr-sec-bar {
                background-color: #f3f4f6;
                font-size: 11.5px;
                font-weight: bold;
                text-transform: uppercase;
                padding: 5px 8px;
                border: 1px solid #000;
                margin-bottom: 0;
            }
            .dcr-sec-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 0;
            }
            .dcr-sec-table th, .dcr-sec-table td {
                border: 1px solid #000;
                padding: 5px 8px;
                font-size: 11.5px;
                color: #000;
            }
            .dcr-sec-table th {
                background-color: #ffffff;
                font-weight: bold;
                text-transform: uppercase;
                text-align: left;
            }
            .dcr-sec-table tr.total-row td {
                font-weight: bold;
                background-color: #ffffff;
            }
            .dcr-sig-box {
                margin-top: 40px;
                display: flex;
                justify-content: flex-end;
            }
            .dcr-sig-inner {
                width: 200px;
                text-align: center;
            }
            .dcr-sig-line {
                border-top: 1px solid #000;
                margin-bottom: 4px;
            }
            .dcr-sig-text {
                font-size: 11.5px;
                font-weight: bold;
            }
        </style>
    `;

    // ৩. সাইডবারে বাটন ইনজেকশন
    function injectModuleMenu() {
        if (document.getElementById('menu-download-hub')) return true;

        const sidebarList = document.querySelector('#sidebar .menu-list') || document.querySelector('.sidebar .menu-list');
        if (!sidebarList) return false;

        const li = document.createElement('li');
        li.className = 'menu-item';
        li.id = 'menu-download-hub';
        li.innerHTML = `
            <a onclick="window.openReportDownloadHub()" style="cursor: pointer;">
                <span class="menu-link-inner"><i class="fa-solid fa-cloud-arrow-down"></i> <span>Download Reports</span></span>
            </a>
        `;

        const settingsMenu = document.getElementById('menu-settings-parent');
        if (settingsMenu && settingsMenu.parentNode === sidebarList) {
            sidebarList.insertBefore(li, settingsMenu);
        } else {
            sidebarList.appendChild(li);
        }
        return true;
    }

    // ৪. ভিউ প্যানেল ইনজেকশন
    function injectModuleView() {
        if (document.getElementById('report-download-hub-view')) return true;

        const wrapper = document.querySelector('.main-wrapper') || document.querySelector('.dashboard-layout');
        if (!wrapper) return false;

        const panel = document.createElement('div');
        panel.className = 'view-panel';
        panel.id = 'report-download-hub-view';

        panel.innerHTML = `
            <div class="rpt-center-wrap">
                <div class="rpt-box">
                    <div class="rpt-box-header">
                        <div>
                            <h3>Report Download Center</h3>
                            <span>Select single date or custom date range (weekly/monthly) to preview and download</span>
                        </div>
                    </div>

                    <div class="rpt-filter-grid">
                        <div class="rpt-control-group" style="grid-column: span 2;">
                            <label>Select Report Type</label>
                            <select id="hubReportType" class="rpt-sel">
                                <option value="daily_transactions">Customer Transactions Report (লেনদেনের রিপোর্ট)</option>
                                <option value="daily_closing" selected>Daily Closing Financial Statement (পূর্ণাঙ্গ আর্থিক বিবরণী)</option>
                            </select>
                        </div>
                        <div class="rpt-control-group">
                            <label>From Date (শুরুর তারিখ)</label>
                            <input type="date" id="hubFromDate" class="rpt-inp" />
                        </div>
                        <div class="rpt-control-group">
                            <label>To Date (শেষের তারিখ)</label>
                            <input type="date" id="hubToDate" class="rpt-inp" />
                        </div>
                    </div>

                    <div class="rpt-quick-dates">
                        <span>Shortcuts:</span>
                        <button type="button" class="rpt-pill-btn active" onclick="window.hubDateShortcut('today')">Today</button>
                        <button type="button" class="rpt-pill-btn" onclick="window.hubDateShortcut('yesterday')">Yesterday</button>
                        <button type="button" class="rpt-pill-btn" onclick="window.hubDateShortcut('last7days')">Last 7 Days</button>
                        <button type="button" class="rpt-pill-btn" onclick="window.hubDateShortcut('thismonth')">This Month</button>
                        <button type="button" class="rpt-pill-btn" onclick="window.hubDateShortcut('lastmonth')">Last Month</button>
                    </div>

                    <div class="rpt-action-bar">
                        <button type="button" class="rpt-btn-base rpt-btn-clear" onclick="window.hubReset()">
                            <i class="fa-solid fa-arrow-rotate-left"></i> Reset
                        </button>
                        <button type="button" class="rpt-btn-base rpt-btn-dark" onclick="window.hubGeneratePreview()">
                            <i class="fa-solid fa-magnifying-glass"></i> Generate Preview
                        </button>
                        <button type="button" class="rpt-btn-base rpt-btn-light" onclick="window.hubDownloadPDF()">
                            <i class="fa-solid fa-file-pdf" style="color:#ef4444;"></i> Download PDF
                        </button>
                        <button type="button" class="rpt-btn-base rpt-btn-light" onclick="window.hubExportExcel()">
                            <i class="fa-solid fa-file-excel" style="color:#10b981;"></i> Export Excel
                        </button>
                    </div>
                </div>

                <!-- PREVIEW CONTAINER -->
                <div class="rpt-preview-card" id="hub-report-print-area">
                    <div class="rpt-placeholder-state">
                        <i class="fa-regular fa-file-lines"></i>
                        <h4>Report Ready for Generation</h4>
                        <p>Click <strong>Generate Preview</strong> to preview the statement, or click <strong>Download PDF</strong> / <strong>Export Excel</strong> directly.</p>
                    </div>
                </div>
            </div>
        `;

        wrapper.appendChild(panel);
        return true;
    }

    // ৫. মাস্টার ট্যাব সুইচিং
    window.openReportDownloadHub = function() {
        if (typeof window.switchMainTab === 'function') {
            window.switchMainTab('report-download-hub');
        } else {
            document.querySelectorAll('.view-panel').forEach(p => {
                p.classList.remove('active');
            });
            const panel = document.getElementById('report-download-hub-view');
            if (panel) panel.classList.add('active');
        }

        document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
        const m = document.getElementById('menu-download-hub');
        if (m) m.classList.add('active');

        const title = document.getElementById('top-title');
        if (title) title.innerText = "REPORT DOWNLOAD CENTER";

        const fromInp = document.getElementById('hubFromDate');
        if (fromInp && !fromInp.value) {
            window.hubDateShortcut('today');
        }
    };

    // ৫.১ লাইভ স্টোর রিডার
    function getLiveStore() {
        if (typeof window.getERPStore === 'function') {
            return window.getERPStore();
        }
        return {
            categories: window.categories || [],
            accounts: window.accounts || [],
            balanceStore: window.balanceStore || {},
            cardConfig: window.cardConfig || {},
            cardQuantities: window.cardQuantities || {},
            cashQuantities: window.cashQuantities || {},
            cashOthersAmount: window.cashOthersAmount || 0,
            dailyClosingReports: window.dailyClosingReports || [],
            customers: window.customers || [],
            customerTransactions: window.customerTransactions || []
        };
    }

    // ৬. ডাটা সংগ্রাহক - কাস্টমার লেনদেন
    function getTransactionReportData(fromDate, toDate) {
        const store = getLiveStore();
        const txs = Array.isArray(store.customerTransactions) ? store.customerTransactions : [];
        const custs = Array.isArray(store.customers) ? store.customers : [];

        const rangeTxs = txs.filter(t => {
            const d = String(t.date || "");
            return d >= fromDate && d <= toDate;
        });

        if (rangeTxs.length === 0) return null;

        rangeTxs.sort((a, b) => (String(a.date) + ' ' + String(a.time || '')).localeCompare(String(b.date) + ' ' + String(b.time || '')));

        return rangeTxs.map(t => {
            const cust = custs.find(c => String(c.id) === String(t.customerId));
            const isExpType = t.type === 'Expense' || String(t.customerId || '').startsWith('EXPENSE_');
            let custName = '';
            if (isExpType) {
                const expKey = String(t.customerId || 'SHOP').replace(/^EXPENSE_/, '');
                const foundCat = (window.__qtSettings && window.__qtSettings.expenseCategories || []).find(c => c.key === expKey);
                if (foundCat) custName = foundCat.label;
                else if (expKey === 'HOME') custName = 'Home Expense';
                else if (expKey === 'PERSONAL') custName = 'Personal Expense';
                else if (expKey === 'SHOP') custName = 'Shop Expense';
                else custName = expKey || 'Expense';
            } else {
                custName = String(cust ? cust.name : (t.customerName || "General Customer"));
            }
            const desc = String(t.description || t.method || "-");
            const normCust = custName.normalize('NFC').toLowerCase();
            const normDesc = desc.normalize('NFC').toLowerCase();

            const isExpense = isExpType ||
                              normCust.includes('দোকানের ব্য') || normCust.includes('বাড়ি') || normCust.includes('বাড়ি') || normCust.includes('নিজের') ||
                              normCust.includes('খরচ') || normCust.includes('ব্যয়') || normCust.includes('ব্যয়') ||
                              normDesc.includes('দোকানের ব্য') || normDesc.includes('খরচ');

            let pelam = 0, dilam = 0, khoroch = 0;

            if (isExpense) {
                khoroch = debit > 0 ? debit : credit;
            } else if (credit > 0 || t.type === 'Credit') {
                pelam = credit;
            } else if (debit > 0 || t.type === 'Debit') {
                dilam = debit;
            }

            return {
                ...t,
                customerName: custName,
                description: desc,
                pelam,
                dilam,
                khoroch,
                comment: t.comment || ""
            };
        });
    }

    // ৭. নিখুঁত ও হিস্টোরিক্যাল ডাটা সংগ্রাহক - DAILY CLOSING FINANCIAL STATEMENT
    function getDailyClosingStatementData(fromDate, toDate) {
        const store = getLiveStore();
        const reports = Array.isArray(store.dailyClosingReports) ? store.dailyClosingReports : [];
        const isRange = fromDate !== toDate;

        const categories = Array.isArray(store.categories) ? store.categories : [];
        const accounts = Array.isArray(store.accounts) ? store.accounts : [];
        const balanceStore = store.balanceStore || {};
        const cardConfig = store.cardConfig || {};
        const cardQuantities = store.cardQuantities || {};
        const cashQuantities = store.cashQuantities || {};
        const cashOthers = Number(store.cashOthersAmount) || 0;
        const customers = Array.isArray(store.customers) ? store.customers : [];
        const customerTransactions = Array.isArray(store.customerTransactions) ? store.customerTransactions : [];

        // নির্দিষ্ট সময়ের মোট দিল ও পেল
        let totalDilam = 0;
        let totalPelam = 0;
        customerTransactions.filter(t => {
            const d = String(t.date || "");
            return d >= fromDate && d <= toDate;
        }).forEach(t => {
            totalDilam += (parseFloat(t.debit) || 0);
            totalPelam += (parseFloat(t.credit) || 0);
        });

        // ওই তারিখ পর্যন্ত কাস্টমার বকেয়া (Historical Due Calculation)
        let totalCustomerDue = 0;
        customers.forEach(c => {
            let due = parseFloat(c.openingBalance) || 0;
            const custTxs = customerTransactions.filter(t => {
                const matchCust = String(t.customerId) === String(c.id);
                const beforeDate = String(t.date || "") <= toDate;
                return matchCust && beforeDate;
            });
            custTxs.forEach(t => {
                due += (parseFloat(t.debit) || 0) - (parseFloat(t.credit) || 0);
            });
            if (due > 0) totalCustomerDue += due;
        });

        // ১. ওই নির্দিষ্ট দিনের রেকর্ড আছে কিনা খোঁজা
        const closedSnap = reports.find(r => String(r.report_date) === String(toDate));

        // ২. লাইভ ব্যালেন্স ভিত্তিক বর্তমান ব্রেকডাউন তৈরি
        const getCatAccounts = (matchNames) => {
            const list = [];
            let total = 0;
            const matchedCats = categories.filter(c => matchNames.some(m => (c.name || '').toLowerCase().includes(m.toLowerCase())));
            matchedCats.forEach(cat => {
                const accs = accounts.filter(a => a.catId === cat.id && a.enabled !== false);
                accs.forEach(acc => {
                    const bal = parseFloat(balanceStore[acc.id]) || 0;
                    total += bal;
                    if (bal > 0) list.push({ name: acc.name, balance: bal });
                });
            });
            return { list, total };
        };

        const liveBankAccs = getCatAccounts(['bank']);
        const livePersonalAccs = getCatAccounts(['personal']);
        const liveAgentAccs = getCatAccounts(['agent']);
        const liveRechargeAccs = getCatAccounts(['recharge']);

        const cashNotes = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
        const liveCashRows = [];
        let liveTotalCash = 0;
        cashNotes.forEach(denom => {
            const qty = parseInt(cashQuantities[denom], 10) || 0;
            const amt = qty * denom;
            liveTotalCash += amt;
            if (qty > 0) liveCashRows.push({ note: `৳ ${denom} Notes`, qty, amount: amt });
        });
        if (cashOthers > 0) {
            liveTotalCash += cashOthers;
            liveCashRows.push({ note: `Others / Coins`, qty: 1, amount: cashOthers });
        }

        const liveCardRows = [];
        let liveTotalCardsValue = 0;
        ['GP', 'Banglalink', 'Robi', 'Airtel'].forEach(op => {
            const cards = Array.isArray(cardConfig[op]) ? cardConfig[op] : Object.values(cardConfig[op] || {});
            const qMap = cardQuantities[op] || {};
            cards.filter(c => c.active !== false).forEach(c => {
                const q = parseInt(qMap[c.id], 10) || 0;
                const amt = q * (c.price || 0);
                liveTotalCardsValue += amt;
                if (q > 0) liveCardRows.push({ name: `${op} ${c.name}`, qty: q, total: amt });
            });
        });

        // ৩. হিস্টোরিক্যাল ডেটা ম্যাচিং এবং ফলব্যাক সমাধান
        let finalCash = liveTotalCash;
        let finalCard = liveTotalCardsValue;
        let finalBank = liveBankAccs.total;
        let finalPersonal = livePersonalAccs.total;
        let finalAgent = liveAgentAccs.total;
        let finalRecharge = liveRechargeAccs.total;

        let finalBankList = liveBankAccs.list;
        let finalPersonalList = livePersonalAccs.list;
        let finalAgentList = liveAgentAccs.list;
        let finalRechargeList = liveRechargeAccs.list;
        let finalCashRows = liveCashRows;
        let finalCardRows = liveCardRows;

        let repTime = "--:--";
        let repId = `DCR-${Date.now()}`;

        if (closedSnap) {
            repTime = closedSnap.closing_time || "--:--";
            repId = closedSnap.report_id || repId;

            if (closedSnap.details) {
                const det = closedSnap.details;
                finalCash = det.cashInventory?.total ?? finalCash;
                finalCard = det.cardInventory?.total ?? finalCard;
                finalBank = det.bankAccounts?.total ?? finalBank;
                finalPersonal = det.personalAccounts?.total ?? finalPersonal;
                finalAgent = det.agentAccounts?.total ?? finalAgent;
                finalRecharge = det.rechargeBalances?.total ?? finalRecharge;

                if (det.bankAccounts?.list?.length) finalBankList = det.bankAccounts.list;
                if (det.personalAccounts?.list?.length) finalPersonalList = det.personalAccounts.list;
                if (det.agentAccounts?.list?.length) finalAgentList = det.agentAccounts.list;
                if (det.rechargeBalances?.list?.length) finalRechargeList = det.rechargeBalances.list;
                if (det.cashInventory?.rows?.length) finalCashRows = det.cashInventory.rows;
                if (det.cardInventory?.rows?.length) finalCardRows = det.cardInventory.rows;
            } else if (closedSnap.actual_closing) {
                // পুরানো সেভ করা রেকর্ডে details না থাকলে пропорционально বা সমন্বিত ব্যাকআপ
                const actual = parseFloat(closedSnap.actual_closing) || 0;
                const bankTotal = parseFloat(closedSnap.total_bank) || finalBank;
                const mfsTotal = (parseFloat(closedSnap.total_personal) || finalPersonal) + (parseFloat(closedSnap.total_agent) || finalAgent);
                const recTotal = parseFloat(closedSnap.total_recharge) || finalRecharge;
                const cardTotal = parseFloat(closedSnap.total_card) || finalCard;
                
                finalBank = bankTotal;
                finalRecharge = recTotal;
                finalCard = cardTotal;
                finalCash = Math.max(0, actual - (finalBank + mfsTotal + finalRecharge + finalCard));
            }
        }

        const totalAssetsSum = finalCash + finalCard + finalBank + finalPersonal + finalAgent + finalRecharge;
        const refId = `REF-${String(Math.abs(repId.split('').reduce((a, b) => ((a << 5) - a) + b.charCodeAt(0), 0))).padStart(6, '0').slice(-6)}`;

        return {
            isRange: isRange,
            fromDate: fromDate,
            toDate: toDate,
            dateRangeText: isRange ? `Range: ${fromDate} to ${toDate}` : `Date: ${toDate}`,
            reportDate: toDate,
            reportTime: repTime,
            reportId: repId,
            refId: refId,
            summary: {
                totalCash: finalCash,
                totalCard: finalCard,
                totalBank: finalBank,
                totalPersonal: finalPersonal,
                totalAgent: finalAgent,
                totalRecharge: finalRecharge,
                totalCustomerDue: closedSnap?.total_due || totalCustomerDue,
                totalNetBalance: closedSnap?.actual_closing ? parseFloat(closedSnap.actual_closing) : totalAssetsSum
            },
            dueSummary: {
                todayDilam: (closedSnap?.total_dilam !== undefined) ? closedSnap.total_dilam : totalDilam,
                todayPelam: (closedSnap?.total_pelam !== undefined) ? closedSnap.total_pelam : totalPelam,
                totalCustomerDue: closedSnap?.total_due || totalCustomerDue
            },
            bankAccounts: { list: finalBankList, total: finalBank },
            personalAccounts: { list: finalPersonalList, total: finalPersonal },
            agentAccounts: { list: finalAgentList, total: finalAgent },
            rechargeBalances: { list: finalRechargeList, total: finalRecharge },
            cashInventory: { rows: finalCashRows, total: finalCash },
            cardInventory: { rows: finalCardRows, total: finalCard }
        };
    }

    // ৮. প্রিভিউ জেনারেটর
    window.hubGeneratePreview = function () {
        try {
            const rptType = document.getElementById('hubReportType').value;
            const fromDate = document.getElementById('hubFromDate').value;
            const toDate = document.getElementById('hubToDate').value || fromDate;
            const container = document.getElementById('hub-report-print-area');

            if (!fromDate) {
                alert("দয়া করে তারিখ নির্বাচন করুন।");
                return;
            }

            // ক. কাস্টমার লেনদেন প্রিভিউ
            if (rptType === 'daily_transactions') {
                const data = getTransactionReportData(fromDate, toDate);
                const isRange = fromDate !== toDate;

                if (!data || data.length === 0) {
                    container.innerHTML = `
                        <div class="rpt-placeholder-state">
                            <i class="fa-solid fa-triangle-exclamation" style="color:#f59e0b; font-size:2.5rem; margin-bottom:10px;"></i>
                            <h4 style="color:#1e293b;">নির্বাচিত সময়ে (${isRange ? `${fromDate} থেকে ${toDate}` : fromDate}) কোনো লেনদেনের রেকর্ড পাওয়া যায়নি</h4>
                        </div>
                    `;
                    return;
                }

                const fromInfo = getBanglaDate(fromDate);
                const toInfo = getBanglaDate(toDate);
                const dateHeading = isRange ? `${fromInfo.full} হতে ${toInfo.full}` : `${fromInfo.full} (${fromInfo.day})`;

                let totalPelam = 0, totalDilam = 0, totalKhoroch = 0;
                let rowsHtml = '';

                data.forEach((item, index) => {
                    totalPelam += item.pelam;
                    totalDilam += item.dilam;
                    totalKhoroch += item.khoroch;

                    rowsHtml += `
                        <tr>
                            <td style="text-align:center;">${toBn(index + 1)}।</td>
                            ${isRange ? `<td style="text-align:center;">${toBn(item.date)}</td>` : ''}
                            <td style="text-align:center;">${formatTime(item.time)}</td>
                            <td style="text-align:left;">${escapeHTML(item.customerName)}</td>
                            <td style="text-align:left;">${escapeHTML(item.description)}</td>
                            <td style="text-align:right;">${item.pelam > 0 ? toBnMoney(item.pelam) : '-'}</td>
                            <td style="text-align:right;">${item.dilam > 0 ? toBnMoney(item.dilam) : '-'}</td>
                            <td style="text-align:right;">${item.khoroch > 0 ? toBnMoney(item.khoroch) : '-'}</td>
                        </tr>
                    `;
                });

                container.innerHTML = `
                    <div class="clean-report-box">
                        <div class="clean-report-header">
                            <h2>MOUSUMI COMPUTER</h2>
                            <h4>দৈনিক পূর্ণাঙ্গ লেনদেন রিপোর্ট ${isRange ? `(তারিখ পরিসীমা)` : ''}</h4>
                        </div>
                        <div class="clean-meta-bar">
                            <span>তারিখ: ${dateHeading}</span>
                            <span>মোট লেনদেন: ${toBn(data.length)} টি</span>
                        </div>
                        <table class="clean-summary-box">
                            <thead>
                                <tr>
                                    <th style="width:33.33%;">মোট আদায় (পেলাম)</th>
                                    <th style="width:33.33%;">মোট বাকী বিক্রয় (দিলাম)</th>
                                    <th style="width:33.33%;">মোট দোকানের খরচ</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>${toBnMoney(totalPelam)}</td>
                                    <td>${toBnMoney(totalDilam)}</td>
                                    <td>${toBnMoney(totalKhoroch)}</td>
                                </tr>
                            </tbody>
                        </table>
                        <table class="clean-tx-table">
                            <thead>
                                <tr>
                                    <th style="width:6%;">ক্রমিক</th>
                                    ${isRange ? `<th style="width:12%;">তারিখ</th>` : ''}
                                    <th style="width:${isRange ? '10%' : '12%'};">সময়</th>
                                    <th style="width:26%; text-align:left;">কাস্টমার / খাত</th>
                                    <th style="width:26%; text-align:left;">বিবরণ ও মাধ্যম</th>
                                    <th style="width:10%; text-align:right;">পেলাম</th>
                                    <th style="width:10%; text-align:right;">দিলাম</th>
                                    <th style="width:10%; text-align:right;">খরচ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rowsHtml}
                                <tr class="clean-total-row">
                                    <td colspan="${isRange ? 5 : 4}" style="text-align:right;">উপ-মোট (Sub Total):</td>
                                    <td style="text-align:right;">${toBnMoney(totalPelam)}</td>
                                    <td style="text-align:right;">${toBnMoney(totalDilam)}</td>
                                    <td style="text-align:right;">${toBnMoney(totalKhoroch)}</td>
                                </tr>
                            </tbody>
                        </table>
                        <div class="clean-sig-area">
                            <div class="clean-sig-block">প্রস্তুতকারীর স্বাক্ষর</div>
                            <div class="clean-sig-block">কর্তৃপক্ষের স্বাক্ষর</div>
                        </div>
                    </div>
                `;
                return;
            }

            // খ. DAILY CLOSING FINANCIAL STATEMENT প্রিভিউ
            if (rptType === 'daily_closing') {
                const data = getDailyClosingStatementData(fromDate, toDate);
                
                const renderAccRows = (accList) => {
                    if (!accList || accList.length === 0) return `<tr><td colspan="2" style="text-align:center; color:#64748b;">No active balance</td></tr>`;
                    return accList.map(a => `
                        <tr>
                            <td>${escapeHTML(a.name)}</td>
                            <td style="text-align:right;">৳ ${toEnMoney(a.balance)}</td>
                        </tr>
                    `).join('');
                };

                const renderCashRows = (rows) => {
                    if (!rows || rows.length === 0) return `<tr><td colspan="3" style="text-align:center; color:#64748b;">No cash record</td></tr>`;
                    return rows.map(r => `
                        <tr>
                            <td>${escapeHTML(r.note)}</td>
                            <td style="text-align:center;">${r.qty}</td>
                            <td style="text-align:right;">৳ ${toEnMoney(r.amount)}</td>
                        </tr>
                    `).join('');
                };

                const renderCardRows = (rows) => {
                    if (!rows || rows.length === 0) return `<tr><td colspan="3" style="text-align:center; color:#64748b;">No card stock</td></tr>`;
                    return rows.map(r => `
                        <tr>
                            <td>${escapeHTML(r.name)}</td>
                            <td style="text-align:center;">${r.qty}</td>
                            <td style="text-align:right;">৳ ${toEnMoney(r.total)}</td>
                        </tr>
                    `).join('');
                };

                container.innerHTML = `
                    <div class="dcr-preview-doc">
                        <div class="dcr-preview-header">
                            <div style="font-size:11px; line-height:1.4;">
                                <div>${data.dateRangeText}</div>
                                <div>Time: ${data.reportTime}</div>
                            </div>
                            <div class="dcr-preview-header-center">
                                <h2>MOUSUMI COMPUTER</h2>
                                <h4>DAILY CLOSING FINANCIAL STATEMENT</h4>
                            </div>
                            <div style="font-size:11px; line-height:1.4; text-align:right;">
                                <div>Report ID: ${data.reportId}</div>
                                <div>Ref: ${data.refId}</div>
                            </div>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">SECTION 1: EXECUTIVE FINANCIAL SUMMARY ${data.isRange ? `(AS OF ${data.toDate})` : ''}</div>
                            <table class="dcr-sec-table">
                                <tr>
                                    <td style="width:70%;">Total Cash Inventory (ক্যাশ ব্যালেন্স)</td>
                                    <td style="text-align:right; width:30%;">৳ ${toEnMoney(data.summary.totalCash)}</td>
                                </tr>
                                <tr>
                                    <td>Total Card Inventory Stock (কার্ড স্টক)</td>
                                    <td style="text-align:right;">৳ ${toEnMoney(data.summary.totalCard)}</td>
                                </tr>
                                <tr>
                                    <td>Total Bank Accounts (ব্যাংক ব্যালেন্স)</td>
                                    <td style="text-align:right;">৳ ${toEnMoney(data.summary.totalBank)}</td>
                                </tr>
                                <tr>
                                    <td>Total Personal Accounts (পার্সোনাল ওয়ালেট)</td>
                                    <td style="text-align:right;">৳ ${toEnMoney(data.summary.totalPersonal)}</td>
                                </tr>
                                <tr>
                                    <td>Total Agent Accounts (এজেন্ট ওয়ালেট)</td>
                                    <td style="text-align:right;">৳ ${toEnMoney(data.summary.totalAgent)}</td>
                                </tr>
                                <tr>
                                    <td>Total Recharge Balances (রিচার্জ ব্যালেন্স)</td>
                                    <td style="text-align:right;">৳ ${toEnMoney(data.summary.totalRecharge)}</td>
                                </tr>
                                <tr class="total-row" style="background:#f9fafb;">
                                    <td>TOTAL CLOSING FINANCIAL BALANCE (ASSETS)</td>
                                    <td style="text-align:right; font-size:12px; font-weight:bold; color:#047857;">৳ ${toEnMoney(data.summary.totalNetBalance)}</td>
                                </tr>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">SECTION 2: CUSTOMER TRANSACTIONS & DUE SUMMARY (${data.isRange ? 'সময়কালের মোট দিল / পেল' : 'দিলাম / পেলাম'})</div>
                            <table class="dcr-sec-table">
                                <tr>
                                    <td style="width:70%; color:#dc2626; font-weight:bold;">${data.isRange ? 'Period Total Dilam (-) [মোট বাকী/ধার দেওয়া]' : "Today's Total Dilam (-) [বাকী/ধার দেওয়া]"}</td>
                                    <td style="text-align:right; width:30%; color:#dc2626; font-weight:bold;">৳ ${toEnMoney(data.dueSummary.todayDilam)}</td>
                                </tr>
                                <tr>
                                    <td style="color:#16a34a; font-weight:bold;">${data.isRange ? 'Period Total Pelam (+) [মোট আদায়/জমা নেওয়া]' : "Today's Total Pelam (+) [আদায়/জমা নেওয়া]"}</td>
                                    <td style="text-align:right; color:#16a34a; font-weight:bold;">৳ ${toEnMoney(data.dueSummary.todayPelam)}</td>
                                </tr>
                                <tr class="total-row" style="background:#fef2f2;">
                                    <td style="color:#b91c1c;">TOTAL CUSTOMER OUTSTANDING DUE (সর্বমোট পাওনা)</td>
                                    <td style="text-align:right; color:#b91c1c; font-size:12px;">৳ ${toEnMoney(data.dueSummary.totalCustomerDue)}</td>
                                </tr>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">BANK ACCOUNTS</div>
                            <table class="dcr-sec-table">
                                <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
                                <tbody>${renderAccRows(data.bankAccounts.list)}<tr class="total-row"><td>TOTAL BANK ACCOUNTS</td><td style="text-align:right;">৳ ${toEnMoney(data.bankAccounts.total)}</td></tr></tbody>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">PERSONAL ACCOUNTS</div>
                            <table class="dcr-sec-table">
                                <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
                                <tbody>${renderAccRows(data.personalAccounts.list)}<tr class="total-row"><td>TOTAL PERSONAL ACCOUNTS</td><td style="text-align:right;">৳ ${toEnMoney(data.personalAccounts.total)}</td></tr></tbody>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">AGENT ACCOUNTS</div>
                            <table class="dcr-sec-table">
                                <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
                                <tbody>${renderAccRows(data.agentAccounts.list)}<tr class="total-row"><td>TOTAL AGENT ACCOUNTS</td><td style="text-align:right;">৳ ${toEnMoney(data.agentAccounts.total)}</td></tr></tbody>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">RECHARGE BALANCES</div>
                            <table class="dcr-sec-table">
                                <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
                                <tbody>${renderAccRows(data.rechargeBalances.list)}<tr class="total-row"><td>TOTAL RECHARGE BALANCES</td><td style="text-align:right;">৳ ${toEnMoney(data.rechargeBalances.total)}</td></tr></tbody>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">CASH INVENTORY DETAILS</div>
                            <table class="dcr-sec-table">
                                <thead><tr><th style="width:50%;">NOTES</th><th style="text-align:center; width:20%;">QTY</th><th style="text-align:right; width:30%;">AMOUNT (৳)</th></tr></thead>
                                <tbody>${renderCashRows(data.cashInventory.rows)}<tr class="total-row"><td colspan="2">TOTAL CASH INVENTORY</td><td style="text-align:right;">৳ ${toEnMoney(data.cashInventory.total)}</td></tr></tbody>
                            </table>
                        </div>

                        <div class="dcr-sec-box">
                            <div class="dcr-sec-bar">CARD INVENTORY DETAILS</div>
                            <table class="dcr-sec-table">
                                <thead><tr><th style="width:50%;">CARD NAME</th><th style="text-align:center; width:20%;">QTY</th><th style="text-align:right; width:30%;">TOTAL (৳)</th></tr></thead>
                                <tbody>${renderCardRows(data.cardInventory.rows)}<tr class="total-row"><td colspan="2">TOTAL CARD INVENTORY</td><td style="text-align:right;">৳ ${toEnMoney(data.cardInventory.total)}</td></tr></tbody>
                            </table>
                        </div>

                        <div class="dcr-sig-box">
                            <div class="dcr-sig-inner">
                                <div class="dcr-sig-line"></div>
                                <div class="dcr-sig-text">Authorized Signature</div>
                            </div>
                        </div>
                    </div>
                `;
            }
        } catch (err) {
            console.error("Preview Error:", err);
            alert("প্রিভিউ তৈরিতে সমস্যা: " + err.message);
        }
    };

    // ৯. PDF প্রিন্ট ও ডাউনলোড
    window.hubDownloadPDF = function () {
        const rptType = document.getElementById('hubReportType').value;
        const fromDate = document.getElementById('hubFromDate').value;
        const toDate = document.getElementById('hubToDate').value || fromDate;

        if (!fromDate) {
            alert("দয়া করে তারিখ নির্বাচন করুন।");
            return;
        }

        if (rptType === 'daily_transactions') {
            const reportData = getTransactionReportData(fromDate, toDate);
            const isRange = fromDate !== toDate;

            if (!reportData || reportData.length === 0) {
                alert("এই তারিখে কোনো লেনদেন নেই!");
                return;
            }

            const fromInfo = getBanglaDate(fromDate);
            const toInfo = getBanglaDate(toDate);
            const dateHeading = isRange ? `${fromInfo.full} হতে ${toInfo.full}` : `${fromInfo.full} (${fromInfo.day})`;

            let totalPelam = 0, totalDilam = 0, totalKhoroch = 0;
            let rowsHTML = "";

            reportData.forEach((t, index) => {
                totalPelam += t.pelam;
                totalDilam += t.dilam;
                totalKhoroch += t.khoroch;

                rowsHTML += `
                    <tr>
                        <td style="text-align:center;">${toBn(index + 1)}।</td>
                        ${isRange ? `<td style="text-align:center;">${toBn(t.date)}</td>` : ''}
                        <td style="text-align:center;">${formatTime(t.time)}</td>
                        <td style="text-align:left;">${escapeHTML(t.customerName)}</td>
                        <td style="text-align:left;">${escapeHTML(t.description)}</td>
                        <td style="text-align:right;">${t.pelam > 0 ? toBnMoney(t.pelam) : '-'}</td>
                        <td style="text-align:right;">${t.dilam > 0 ? toBnMoney(t.dilam) : '-'}</td>
                        <td style="text-align:right;">${t.khoroch > 0 ? toBnMoney(t.khoroch) : '-'}</td>
                    </tr>
                `;
            });

            const printHTML = `
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<title>Mousumi Computer Transaction Report</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Tiro+Bangla:ital@0;1&display=swap');
@page { size: A4 portrait; margin: 8mm 8mm 10mm 8mm; }
* { box-sizing: border-box; margin: 0; padding: 0; font-family: "Tiro Bangla", serif; }
html, body { width: 100%; background: #fff; color: #0f172a; font-size: 13.5px; }
.header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
.shop-name { font-size: 22px; font-weight: 700; text-transform: uppercase; }
.report-title { font-size: 15px; font-weight: 600; margin-top: 2px; color: #334155; }
.meta-info { display: flex; justify-content: space-between; font-size: 13.5px; margin-bottom: 12px; padding: 4px 0; border-bottom: 1px dashed #94a3b8; }
.summary-box { width: 100%; border: 1.5px solid #0f172a; border-collapse: collapse; margin-bottom: 14px; }
.summary-box th { background: #f8fafc; padding: 5px 8px; font-size: 13.5px; border: 1px solid #cbd5e1; text-align: center; font-weight: 600; }
.summary-box td { padding: 6px 8px; font-size: 16px; font-weight: 700; border: 1px solid #cbd5e1; text-align: center; }
.transaction-table { width: 100%; border-collapse: collapse; font-size: 13.5px; margin-bottom: 20px; }
.transaction-table th, .transaction-table td { border: 1px solid #334155; padding: 4px 7px; line-height: 1.3; }
.transaction-table th { background-color: #f1f5f9; color: #0f172a; font-weight: 600; text-align: center; }
.total-row td { font-weight: 700; background-color: #f8fafc; border-top: 1.5px solid #0f172a; font-size: 14px; padding: 6px 7px; }
.signature-area { display: flex; justify-content: space-between; margin-top: 35px; padding: 0 20px; }
.signature { text-align: center; font-size: 13px; border-top: 1px solid #0f172a; padding-top: 4px; width: 150px; }
@media print { .transaction-table { page-break-inside: auto; } .transaction-table tr { page-break-inside: avoid; } .signature-area { page-break-inside: avoid; } }
</style>
</head>
<body>
    <div class="header">
        <div class="shop-name">MOUSUMI COMPUTER</div>
        <div class="report-title">দৈনিক পূর্ণাঙ্গ লেনদেন রিপোর্ট ${isRange ? `(তারিখ পরিসীমা)` : ''}</div>
    </div>
    <div class="meta-info">
        <div>তারিখ: ${dateHeading}</div>
        <div>মোট লেনদেন: ${toBn(reportData.length)} টি</div>
    </div>
    <table class="summary-box">
        <thead>
            <tr>
                <th style="width:33.33%;">মোট আদায় (পেলাম)</th>
                <th style="width:33.33%;">মোট বাকী বিক্রয় (দিলাম)</th>
                <th style="width:33.33%;">মোট দোকানের খরচ</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>${toBnMoney(totalPelam)}</td>
                <td>${toBnMoney(totalDilam)}</td>
                <td>${toBnMoney(totalKhoroch)}</td>
            </tr>
        </tbody>
    </table>
    <table class="transaction-table">
        <thead>
            <tr>
                <th style="width:6%;">ক্রমিক</th>
                ${isRange ? `<th style="width:12%;">তারিখ</th>` : ''}
                <th style="width:${isRange ? '10%' : '12%'};">সময়</th>
                <th style="width:26%; text-align:left;">কাস্টমার / খাত</th>
                <th style="width:26%; text-align:left;">বিবরণ ও মাধ্যম</th>
                <th style="width:10%; text-align:right;">পেলাম</th>
                <th style="width:10%; text-align:right;">দিলাম</th>
                <th style="width:10%; text-align:right;">খরচ</th>
            </tr>
        </thead>
        <tbody>
            ${rowsHTML}
            <tr class="total-row">
                <td colspan="${isRange ? 5 : 4}" style="text-align:right;">উপ-মোট (Sub Total):</td>
                <td style="text-align:right;">${toBnMoney(totalPelam)}</td>
                <td style="text-align:right;">${toBnMoney(totalDilam)}</td>
                <td style="text-align:right;">${toBnMoney(totalKhoroch)}</td>
            </tr>
        </tbody>
    </table>
    <div class="signature-area">
        <div class="signature">প্রস্তুতকারীর স্বাক্ষর</div>
        <div class="signature">কর্তৃপক্ষের স্বাক্ষর</div>
    </div>
    <script>
        window.onload = function() { setTimeout(function(){ window.focus(); window.print(); }, 400); };
        window.onafterprint = function() { setTimeout(function(){ window.close(); }, 200); };
    <\/script>
</body>
</html>
            `;

            const printWindow = window.open("", "_blank", "width=900,height=900");
            if (!printWindow) {
                alert("Print Window খোলা যায়নি! Browser-এর Popup Allow করুন।");
                return;
            }
            printWindow.document.open();
            printWindow.document.write(printHTML);
            printWindow.document.close();
            return;
        }

        if (rptType === 'daily_closing') {
            const data = getDailyClosingStatementData(fromDate, toDate);

            const renderAccRows = (accList) => {
                if (!accList || accList.length === 0) return `<tr><td colspan="2" style="text-align:center; color:#64748b;">No active balance</td></tr>`;
                return accList.map(a => `
                    <tr>
                        <td>${escapeHTML(a.name)}</td>
                        <td style="text-align:right;">${toEnMoney(a.balance)}</td>
                    </tr>
                `).join('');
            };

            const renderCashRows = (rows) => {
                if (!rows || rows.length === 0) return `<tr><td colspan="3" style="text-align:center; color:#64748b;">No cash record</td></tr>`;
                return rows.map(r => `
                    <tr>
                        <td>${escapeHTML(r.note)}</td>
                        <td style="text-align:center;">${r.qty}</td>
                        <td style="text-align:right;">${toEnMoney(r.amount)}</td>
                    </tr>
                `).join('');
            };

            const renderCardRows = (rows) => {
                if (!rows || rows.length === 0) return `<tr><td colspan="3" style="text-align:center; color:#64748b;">No card stock</td></tr>`;
                return rows.map(r => `
                    <tr>
                        <td>${escapeHTML(r.name)}</td>
                        <td style="text-align:center;">${r.qty}</td>
                        <td style="text-align:right;">${toEnMoney(r.total)}</td>
                    </tr>
                `).join('');
            };

            const printHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Daily Closing Financial Statement - ${data.reportDate}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Tiro+Bangla:ital@0;1&display=swap');
@page { size: A4 portrait; margin: 10mm 12mm 10mm 12mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; width: 100%; background: #fff; color: #000; font-family: 'Tiro Bangla', serif; font-size: 11px; }
.dcr-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 10px; }
.dcr-header-center { text-align: center; flex: 1; }
.dcr-header-center h1 { font-size: 18px; font-weight: bold; margin: 0; text-transform: uppercase; }
.dcr-header-center h3 { font-size: 12px; font-weight: bold; margin: 2px 0 0 0; text-transform: uppercase; }
.dcr-header-left, .dcr-header-right { font-size: 10.5px; line-height: 1.35; }
.dcr-header-right { text-align: right; }
.section-block { page-break-inside: avoid !important; break-inside: avoid !important; margin-bottom: 10px; }
.section-bar { background-color: #f3f4f6; font-size: 11px; font-weight: bold; text-transform: uppercase; padding: 4px 7px; border: 1px solid #000; }
.statement-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.statement-table th, .statement-table td { border: 1px solid #000; padding: 4.5px 7px; font-size: 11px; color: #000; }
.statement-table th { background-color: #ffffff; font-weight: bold; text-transform: uppercase; text-align: left; }
.statement-table tr.total-row td { font-weight: bold; background-color: #ffffff; }
.signature-block { page-break-inside: avoid !important; break-inside: avoid !important; margin-top: 35px; display: flex; justify-content: flex-end; }
.signature-inner { width: 190px; text-align: center; }
.signature-line { border-top: 1px solid #000; margin-bottom: 4px; }
.signature-text { font-size: 11px; font-weight: bold; }
@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .section-block { page-break-inside: avoid !important; break-inside: avoid !important; } .signature-block { page-break-inside: avoid !important; break-inside: avoid !important; } }
</style>
</head>
<body>
    <div class="dcr-header">
        <div class="dcr-header-left"><div>${data.dateRangeText}</div><div>Time: ${data.reportTime}</div></div>
        <div class="dcr-header-center"><h1>MOUSUMI COMPUTER</h1><h3>DAILY CLOSING FINANCIAL STATEMENT</h3></div>
        <div class="dcr-header-right"><div>Report ID: ${data.reportId}</div><div>Ref: ${data.refId}</div></div>
    </div>
    <div class="section-block">
        <div class="section-bar">SECTION 1: EXECUTIVE FINANCIAL SUMMARY ${data.isRange ? `(AS OF ${data.toDate})` : ''}</div>
        <table class="statement-table">
            <tr><td style="width:70%;">Total Cash Inventory (ক্যাশ ব্যালেন্স)</td><td style="text-align:right; width:30%;">৳ ${toEnMoney(data.summary.totalCash)}</td></tr>
            <tr><td>Total Card Inventory Stock (কার্ড স্টক)</td><td style="text-align:right;">৳ ${toEnMoney(data.summary.totalCard)}</td></tr>
            <tr><td>Total Bank Accounts (ব্যাংক ব্যালেন্স)</td><td style="text-align:right;">৳ ${toEnMoney(data.summary.totalBank)}</td></tr>
            <tr><td>Total Personal Accounts (পার্সোনাল ওয়ালেট)</td><td style="text-align:right;">৳ ${toEnMoney(data.summary.totalPersonal)}</td></tr>
            <tr><td>Total Agent Accounts (এজেন্ট ওয়ালেট)</td><td style="text-align:right;">৳ ${toEnMoney(data.summary.totalAgent)}</td></tr>
            <tr><td>Total Recharge Balances (রিচার্জ ব্যালেন্স)</td><td style="text-align:right;">৳ ${toEnMoney(data.summary.totalRecharge)}</td></tr>
            <tr class="total-row" style="background:#f9fafb;"><td>TOTAL CLOSING FINANCIAL BALANCE (ASSETS)</td><td style="text-align:right; font-size:12px; font-weight:bold; color:#047857;">৳ ${toEnMoney(data.summary.totalNetBalance)}</td></tr>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">SECTION 2: CUSTOMER TRANSACTIONS & DUE SUMMARY (${data.isRange ? 'সময়কালের মোট দিল / পেল' : 'দিলাম / পেলাম'})</div>
        <table class="statement-table">
            <tr><td style="width:70%;">Today's Total Dilam (-) [বাকী/ধার দেওয়া]</td><td style="text-align:right; width:30%; color:#b91c1c; font-weight:bold;">৳ ${toEnMoney(data.dueSummary.todayDilam)}</td></tr>
            <tr><td>Today's Total Pelam (+) [আদায়/জমা নেওয়া]</td><td style="text-align:right; color:#15803d; font-weight:bold;">৳ ${toEnMoney(data.dueSummary.todayPelam)}</td></tr>
            <tr class="total-row" style="background:#fef2f2;"><td style="color:#b91c1c;">TOTAL CUSTOMER OUTSTANDING DUE (সর্বমোট পাওনা)</td><td style="text-align:right; color:#b91c1c; font-size:12px;">৳ ${toEnMoney(data.dueSummary.totalCustomerDue)}</td></tr>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">BANK ACCOUNTS</div>
        <table class="statement-table">
            <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
            <tbody>${renderAccRows(data.bankAccounts.list)}<tr class="total-row"><td>TOTAL BANK ACCOUNTS</td><td style="text-align:right;">৳ ${toEnMoney(data.bankAccounts.total)}</td></tr></tbody>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">PERSONAL ACCOUNTS</div>
        <table class="statement-table">
            <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
            <tbody>${renderAccRows(data.personalAccounts.list)}<tr class="total-row"><td>TOTAL PERSONAL ACCOUNTS</td><td style="text-align:right;">৳ ${toEnMoney(data.personalAccounts.total)}</td></tr></tbody>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">AGENT ACCOUNTS</div>
        <table class="statement-table">
            <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
            <tbody>${renderAccRows(data.agentAccounts.list)}<tr class="total-row"><td>TOTAL AGENT ACCOUNTS</td><td style="text-align:right;">৳ ${toEnMoney(data.agentAccounts.total)}</td></tr></tbody>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">RECHARGE BALANCES</div>
        <table class="statement-table">
            <thead><tr><th style="width:70%;">ACCOUNT NAME</th><th style="text-align:right; width:30%;">BALANCE (৳)</th></tr></thead>
            <tbody>${renderAccRows(data.rechargeBalances.list)}<tr class="total-row"><td>TOTAL RECHARGE BALANCES</td><td style="text-align:right;">৳ ${toEnMoney(data.rechargeBalances.total)}</td></tr></tbody>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">CASH INVENTORY DETAILS</div>
        <table class="statement-table">
            <thead><tr><th style="width:50%;">NOTES</th><th style="text-align:center; width:20%;">QTY</th><th style="text-align:right; width:30%;">AMOUNT (৳)</th></tr></thead>
            <tbody>${renderCashRows(data.cashInventory.rows)}<tr class="total-row"><td colspan="2">TOTAL CASH INVENTORY</td><td style="text-align:right;">৳ ${toEnMoney(data.cashInventory.total)}</td></tr></tbody>
        </table>
    </div>
    <div class="section-block">
        <div class="section-bar">CARD INVENTORY DETAILS</div>
        <table class="statement-table">
            <thead><tr><th style="width:50%;">CARD NAME</th><th style="text-align:center; width:20%;">QTY</th><th style="text-align:right; width:30%;">TOTAL (৳)</th></tr></thead>
            <tbody>${renderCardRows(data.cardInventory.rows)}<tr class="total-row"><td colspan="2">TOTAL CARD INVENTORY</td><td style="text-align:right;">৳ ${toEnMoney(data.cardInventory.total)}</td></tr></tbody>
        </table>
    </div>
    <div class="signature-block">
        <div class="signature-inner"><div class="signature-line"></div><div class="signature-text">Authorized Signature</div></div>
    </div>
    <script>
        window.onload = function() { setTimeout(function(){ window.focus(); window.print(); }, 400); };
        window.onafterprint = function() { setTimeout(function(){ window.close(); }, 200); };
    <\/script>
</body>
</html>
            `;

            const printWindow = window.open("", "_blank", "width=920,height=950");
            if (!printWindow) {
                alert("Print Window খোলা যায়নি! Browser-এর Popup Allow করুন।");
                return;
            }
            printWindow.document.open();
            printWindow.document.write(printHTML);
            printWindow.document.close();
        }
    };

    // ১০. Excel এক্সপোর্ট
    window.hubExportExcel = function () {
        const rptType = document.getElementById('hubReportType').value;
        const fromDate = document.getElementById('hubFromDate').value;
        const toDate = document.getElementById('hubToDate').value || fromDate;

        if (!fromDate) {
            alert("দয়া করে তারিখ নির্বাচন করুন।");
            return;
        }

        if (rptType === 'daily_transactions') {
            const data = getTransactionReportData(fromDate, toDate);
            const isRange = fromDate !== toDate;

            if (!data) {
                alert("নির্বাচিত সময়ে কোনো লেনদেন নেই!");
                return;
            }

            const excelRows = [
                ["MOUSUMI COMPUTER - CUSTOMER TRANSACTION REPORT"],
                ["Period:", isRange ? `${fromDate} to ${toDate}` : fromDate],
                [],
                ["SL", ...(isRange ? ["Date"] : []), "Time", "Customer / Khath", "Description", "Pelam (BDT)", "Dilam (BDT)", "Expense (BDT)"]
            ];

            let sumPelam = 0, sumDilam = 0, sumKhoroch = 0;
            data.forEach((d, idx) => {
                sumPelam += d.pelam;
                sumDilam += d.dilam;
                sumKhoroch += d.khoroch;

                excelRows.push([
                    idx + 1,
                    ...(isRange ? [d.date] : []),
                    d.time || '--:--',
                    d.customerName,
                    d.description,
                    d.pelam,
                    d.dilam,
                    d.khoroch
                ]);
            });
            excelRows.push(["", ...(isRange ? [""] : []), "", "Sub Total:", "", sumPelam, sumDilam, sumKhoroch]);

            if (window.XLSX) {
                const ws = XLSX.utils.aoa_to_sheet(excelRows);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Transactions");
                XLSX.writeFile(wb, `Transaction_Report_${fromDate}_${toDate}.xlsx`);
            }
            return;
        }

        if (rptType === 'daily_closing') {
            const data = getDailyClosingStatementData(fromDate, toDate);
            const excelRows = [
                ["MOUSUMI COMPUTER - DAILY CLOSING FINANCIAL STATEMENT"],
                ["Period:", data.dateRangeText, "Time:", data.reportTime, "Report ID:", data.reportId],
                [],
                ["SECTION 1: EXECUTIVE FINANCIAL SUMMARY", "AMOUNT (BDT)"],
                ["Total Cash Inventory", data.summary.totalCash],
                ["Total Card Inventory", data.summary.totalCard],
                ["Total Bank Accounts", data.summary.totalBank],
                ["Total Personal Accounts", data.summary.totalPersonal],
                ["Total Agent Accounts", data.summary.totalAgent],
                ["Total Recharge Balances", data.summary.totalRecharge],
                ["TOTAL CLOSING FINANCIAL BALANCE (ASSETS)", data.summary.totalNetBalance],
                [],
                ["SECTION 2: CUSTOMER TRANSACTIONS & DUE SUMMARY", "AMOUNT (BDT)"],
                ["Total Dilam (-)", data.dueSummary.todayDilam],
                ["Total Pelam (+)", data.dueSummary.todayPelam],
                ["Total Customer Outstanding Due", data.dueSummary.totalCustomerDue],
                [],
                ["BANK ACCOUNTS", "BALANCE (BDT)"]
            ];

            data.bankAccounts.list.forEach(a => excelRows.push([a.name, a.balance]));
            excelRows.push(["TOTAL BANK ACCOUNTS", data.bankAccounts.total], []);

            data.personalAccounts.list.forEach(a => excelRows.push([a.name, a.balance]));
            excelRows.push(["TOTAL PERSONAL ACCOUNTS", data.personalAccounts.total], []);

            data.agentAccounts.list.forEach(a => excelRows.push([a.name, a.balance]));
            excelRows.push(["TOTAL AGENT ACCOUNTS", data.agentAccounts.total], []);

            data.rechargeBalances.list.forEach(a => excelRows.push([a.name, a.balance]));
            excelRows.push(["TOTAL RECHARGE BALANCES", data.rechargeBalances.total], []);

            excelRows.push(["CASH INVENTORY DETAILS", "QTY", "AMOUNT (BDT)"]);
            data.cashInventory.rows.forEach(r => excelRows.push([r.note, r.qty, r.amount]));
            excelRows.push(["TOTAL CASH INVENTORY", "", data.cashInventory.total], []);

            excelRows.push(["CARD INVENTORY DETAILS", "QTY", "TOTAL (BDT)"]);
            data.cardInventory.rows.forEach(r => excelRows.push([r.name, r.qty, r.total]));
            excelRows.push(["TOTAL CARD INVENTORY", "", data.cardInventory.total]);

            if (window.XLSX) {
                const ws = XLSX.utils.aoa_to_sheet(excelRows);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Daily Closing");
                XLSX.writeFile(wb, `Daily_Closing_${fromDate}_${toDate}.xlsx`);
            }
        }
    };

    // ১১. শর্টকাট ইঞ্জিন
    window.hubDateShortcut = function (preset) {
        document.querySelectorAll('.rpt-pill-btn').forEach(b => b.classList.remove('active'));
        
        if (window.event && window.event.target && window.event.target.classList) {
            window.event.target.classList.add('active');
        } else {
            const btn = Array.from(document.querySelectorAll('.rpt-pill-btn')).find(el => 
                el.innerText.toLowerCase().replace(/\s/g, '') === preset.toLowerCase().replace(/\s/g, '')
            );
            if (btn) btn.classList.add('active');
        }

        const fromInp = document.getElementById('hubFromDate');
        const toInp = document.getElementById('hubToDate');
        if (!fromInp || !toInp) return;

        const now = new Date();
        const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

        if (preset === 'today') {
            const t = fmt(now);
            fromInp.value = t;
            toInp.value = t;
        } else if (preset === 'yesterday') {
            const y = new Date();
            y.setDate(y.getDate() - 1);
            const yStr = fmt(y);
            fromInp.value = yStr;
            toInp.value = yStr;
        } else if (preset === 'last7days') {
            const past7 = new Date();
            past7.setDate(past7.getDate() - 6);
            fromInp.value = fmt(past7);
            toInp.value = fmt(now);
        } else if (preset === 'thismonth') {
            const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            fromInp.value = fmt(startMonth);
            toInp.value = fmt(now);
        } else if (preset === 'lastmonth') {
            const startLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const endLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
            fromInp.value = fmt(startLastMonth);
            toInp.value = fmt(endLastMonth);
        }
    };

    window.hubReset = function () {
        const sel = document.getElementById('hubReportType');
        if (sel) sel.selectedIndex = 0;
        window.hubDateShortcut('today');
        const area = document.getElementById('hub-report-print-area');
        if (area) {
            area.innerHTML = `
                <div class="rpt-placeholder-state">
                    <i class="fa-regular fa-file-lines"></i>
                    <h4>Report Ready for Generation</h4>
                    <p>Click <strong>Generate Preview</strong> to preview the statement, or click <strong>Download PDF</strong> / <strong>Export Excel</strong> directly.</p>
                </div>
            `;
        }
    };

    // ১২. অটো-ইনিশিয়ালাইজার
    function runAutoInit() {
        if (!document.getElementById('custom-download-module-styles')) {
            document.head.insertAdjacentHTML('beforeend', moduleStyles);
        }

        const mInjected = injectModuleMenu();
        const vInjected = injectModuleView();

        if (mInjected && vInjected) {
            const fromInp = document.getElementById('hubFromDate');
            if (fromInp && !fromInp.value) {
                window.hubDateShortcut('today');
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', runAutoInit);
    } else {
        runAutoInit();
    }
    window.addEventListener('load', runAutoInit);

    let checkCount = 0;
    const intervalTimer = setInterval(() => {
        checkCount++;
        runAutoInit();
        if (document.getElementById('menu-download-hub') && document.getElementById('report-download-hub-view')) {
            if (checkCount > 10) clearInterval(intervalTimer);
        }
        if (checkCount > 60) clearInterval(intervalTimer);
    }, 300);

})();
