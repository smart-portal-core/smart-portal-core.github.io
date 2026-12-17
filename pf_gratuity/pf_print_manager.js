// ============================================================
//  PF & GRATUITY MODULE — pf_print_manager.js
//  Purpose : Official Printable Statement Generator for CPSCL
//            - Institutional Header: Cantonment Public School and College Lalmonirhat
//            - Compact bordered table: S. N | Month | Amount | Using Month | Total | Rmks
//            - Official Summary Box (Sum Amount, One Month EQB,
//              One Year EQB, Interest 4%, Deducting Tax 10%, Net Due)
//            - Institutional Signature Lines: Accounts Officer | Principal
//            - Optimized A4 Portrait styling & auto window.print()
//  Namespace: PFPrintManager
//  Depends  : PFCalculationEngine, PFSettings
// ============================================================

'use strict';

const PFPrintManager = (() => {

    // ── Helper formatters ─────────────────────────────────────
    function _fmtNum(n) {
        if (typeof PFCalculationEngine !== 'undefined' && typeof PFCalculationEngine.formatNumber === 'function') {
            return PFCalculationEngine.formatNumber(n);
        }
        return Math.round(Number(n) || 0).toLocaleString('en-IN');
    }

    function _fmtBDT(n) {
        if (typeof PFCalculationEngine !== 'undefined' && typeof PFCalculationEngine.formatBDT === 'function') {
            return PFCalculationEngine.formatBDT(n);
        }
        return '৳ ' + Math.round(Number(n) || 0).toLocaleString('en-IN');
    }

    function _toast(msg, type = 'info') {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type);
        } else {
            console.log(`[PFPrintManager][${type}]`, msg);
        }
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION 1: OFFICIAL CPSCL EMPLOYEE GRATUITY STATEMENT
    // ══════════════════════════════════════════════════════════

    /**
     * Print official Cantonment Public School & College Lalmonirhat
     * Gratuity Statement for an employee.
     * 
     * @param {Object} statementData - Output from PFCalculationEngine.calculateGratuityStatement
     */
    function printEmployeeGratuityStatement(statementData) {
        let stmt = statementData;

        // Auto-compute statement if raw employee record was passed
        if (!stmt || !stmt.summary) {
            if (stmt && stmt.gratuity_ledger && typeof PFCalculationEngine !== 'undefined') {
                stmt = PFCalculationEngine.calculateGratuityStatement(stmt);
            } else {
                _toast('No valid statement data available to print.', 'error');
                return;
            }
        }

        const emp = stmt.employee || {};
        const s = stmt.summary || {};
        const rows = stmt.rows || [];

        const printDate = new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });

        // Generate Table Rows HTML
        const tableRowsHtml = rows.map(r => `
            <tr>
                <td style="text-align:center;">${r.sn}</td>
                <td style="text-align:left; font-weight:500;">${r.month}</td>
                <td style="text-align:right;">${_fmtNum(r.amount)}</td>
                <td style="text-align:center;">${r.usingMonth}</td>
                <td style="text-align:right; font-weight:500;">${_fmtNum(r.total)}</td>
                <td style="text-align:center;">${r.rmks || ''}</td>
            </tr>
        `).join('');

        // Full Page Content
        const pageHtml = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Gratuity Statement - ${emp.name || emp.empId}</title>
            <style>
                @page {
                    size: A4 portrait;
                    margin: 10mm 12mm 12mm 12mm;
                }
                * {
                    box-sizing: border-box;
                    margin: 0;
                    padding: 0;
                }
                body {
                    font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
                    font-size: 9.5pt;
                    color: #000;
                    background: #fff;
                    line-height: 1.35;
                }
                .no-print {
                    background: #f1f5f9;
                    border-bottom: 1px solid #cbd5e1;
                    padding: 8px 16px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 13px;
                    font-family: system-ui, sans-serif;
                }
                .btn-print {
                    background: #1e40af;
                    color: #fff;
                    border: none;
                    border-radius: 6px;
                    padding: 6px 14px;
                    font-weight: bold;
                    cursor: pointer;
                }
                .btn-close {
                    background: #64748b;
                    color: #fff;
                    border: none;
                    border-radius: 6px;
                    padding: 6px 12px;
                    cursor: pointer;
                }
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                }

                .statement-container {
                    padding: 10px 6px;
                    max-width: 780px;
                    margin: 0 auto;
                }

                /* Header */
                .inst-header {
                    text-align: center;
                    margin-bottom: 12px;
                }
                .inst-title {
                    font-size: 15pt;
                    font-weight: bold;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 3px;
                }
                .inst-subtitle {
                    font-size: 11pt;
                    font-weight: bold;
                    text-decoration: underline;
                    margin-bottom: 4px;
                }
                .inst-period {
                    font-size: 9pt;
                    color: #333;
                }

                /* Info Bar */
                .emp-info-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 10px;
                    font-size: 10pt;
                }
                .emp-info-table td {
                    border: none;
                    padding: 3px 0;
                }

                /* Statement Data Table */
                .data-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 10px;
                    font-size: 9pt;
                }
                .data-table th, .data-table td {
                    border: 1px solid #000;
                    padding: 3.5px 6px;
                }
                .data-table th {
                    background-color: #f3f4f6;
                    font-weight: bold;
                    text-align: center;
                }

                /* Summary Section */
                .summary-wrap {
                    display: flex;
                    justify-content: flex-end;
                    margin-top: 6px;
                    margin-bottom: 16px;
                    page-break-inside: avoid;
                }
                .summary-table {
                    width: 290px;
                    border-collapse: collapse;
                    font-size: 9.5pt;
                }
                .summary-table td {
                    border: 1px solid #000;
                    padding: 4px 8px;
                }
                .summary-table .label-col {
                    width: 60%;
                    font-weight: 500;
                }
                .summary-table .val-col {
                    width: 40%;
                    text-align: right;
                    font-weight: 500;
                }
                .summary-table .net-due-row td {
                    border: 2px solid #000;
                    font-weight: bold;
                    font-size: 10.5pt;
                    background-color: #f9fafb;
                }

                /* Signatures */
                .signature-section {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    margin-top: 65px;
                    padding: 0 10px;
                    page-break-inside: avoid;
                }
                .sig-box {
                    text-align: center;
                    width: 170px;
                }
                .sig-line {
                    border-top: 1px solid #000;
                    padding-top: 5px;
                    font-size: 9.5pt;
                    font-weight: bold;
                }
            </style>
        </head>
        <body>
            <div class="no-print">
                <div>
                    <strong>Preview Mode:</strong> Cantonment Public School & College Lalmonirhat (A4 Portrait)
                </div>
                <div style="display:flex; gap:8px;">
                    <button class="btn-print" onclick="window.print()">🖨️ Print Statement</button>
                    <button class="btn-close" onclick="window.close()">✕ Close</button>
                </div>
            </div>

            <div class="statement-container">
                <!-- Institutional Header -->
                <div class="inst-header">
                    <div class="inst-title">Cantonment Public School and College Lalmonirhat</div>
                    <div class="inst-subtitle">Gratuity Statement (From Salary Statement)</div>
                    <div class="inst-period">Calculation Cutoff: <strong>${stmt.cutoffFormatted}</strong> | Print Date: ${printDate}</div>
                </div>

                <!-- Employee Info Bar -->
                <table class="emp-info-table">
                    <tr>
                        <td style="width: 55%;"><strong>Name:</strong> ${emp.name || '—'}</td>
                        <td style="width: 45%; text-align: right;"><strong>Employee ID:</strong> ${emp.empId || '—'}</td>
                    </tr>
                    <tr>
                        <td><strong>Designation:</strong> ${emp.designation || 'Staff / Faculty'}</td>
                        <td style="text-align: right;"><strong>Service Months Count:</strong> ${stmt.totalMonthsCount || rows.length} Months</td>
                    </tr>
                </table>

                <!-- Main Statement Table -->
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 40px;">S. N</th>
                            <th style="width: 140px; text-align: left;">Month</th>
                            <th style="width: 90px; text-align: right;">Amount</th>
                            <th style="width: 90px; text-align: center;">Using Month</th>
                            <th style="width: 100px; text-align: right;">Total</th>
                            <th style="width: 60px; text-align: center;">Rmks</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRowsHtml}
                    </tbody>
                </table>

                <!-- Institutional Summary Box -->
                <div class="summary-wrap">
                    <table class="summary-table">
                        <tr>
                            <td class="label-col">Sum Amount</td>
                            <td class="val-col">${_fmtNum(s.sumAmount)}</td>
                        </tr>
                        <tr>
                            <td class="label-col">One Month EQB</td>
                            <td class="val-col">${_fmtNum(s.oneMonthEQB)}</td>
                        </tr>
                        <tr>
                            <td class="label-col">One Year EQB</td>
                            <td class="val-col">${_fmtNum(s.oneYearEQB)}</td>
                        </tr>
                        <tr>
                            <td class="label-col">Interest (${s.interestRate}%)</td>
                            <td class="val-col">${_fmtNum(s.interestAmt)}</td>
                        </tr>
                        <tr>
                            <td class="label-col">Deducting Tax (${s.taxRate}%)</td>
                            <td class="val-col">${_fmtNum(s.taxDeduction)}</td>
                        </tr>
                        <tr class="net-due-row">
                            <td class="label-col">Net Due</td>
                            <td class="val-col">${_fmtNum(s.netDue)}</td>
                        </tr>
                    </table>
                </div>

                <!-- Official Signature Lines -->
                <div class="signature-section">
                    <div class="sig-box">
                        <div class="sig-line">Accounts Officer</div>
                    </div>
                    <div class="sig-box">
                        <div class="sig-line">Principal</div>
                    </div>
                </div>
            </div>
        </body>
        </html>`;

        _openPrintWindow(pageHtml, `Gratuity_Statement_${emp.empId || 'CPSCL'}`);
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION 1B: OFFICIAL CPSCL EMPLOYEE PROVIDENT FUND (PF) STATEMENT
    // ══════════════════════════════════════════════════════════

    const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    /**
     * Print official Cantonment Public School & College Lalmonirhat
     * Provident Fund (PF) Statement for an employee.
     * 
     * @param {Object} employee - Employee object or statement object
     * @param {Object} [pfData]  - Optional PF statement data (rows, summary)
     */
    function printEmployeePFStatement(employee, pfData) {
        let emp = employee || {};
        let data = pfData;

        // If employee itself is the statement object (has .employee, .rows, .summary)
        if (emp.rows && emp.summary && emp.employee) {
            data = emp;
            emp = emp.employee;
        }

        // If data is provided with rows
        let rows = [];
        let totalPF = 0;

        if (data && Array.isArray(data.rows) && data.rows.length > 0) {
            rows = data.rows;
            totalPF = data.summary?.totalPF || 0;
            if (!totalPF && rows.length > 0) {
                totalPF = rows[rows.length - 1].cumulative || 0;
            }
        } else if (emp.pf_ledger && typeof emp.pf_ledger === 'object') {
            // Dynamically construct rows from emp.pf_ledger
            const ledger = emp.pf_ledger;
            const validKeys = Object.keys(ledger).filter(k => /^\d{4}-\d{2}$/.test(k) && (parseFloat(ledger[k]) || 0) > 0);
            validKeys.sort();

            let cumulative = 0;
            rows = validKeys.map((k, idx) => {
                const amt = parseFloat(ledger[k]) || 0;
                cumulative += amt;
                const [yStr, mStr] = k.split('-');
                const mNum = parseInt(mStr, 10);
                const mShort = MONTH_SHORT[mNum - 1] || mStr;
                const yShort = yStr.slice(-2);
                return {
                    sn: idx + 1,
                    month: `${mShort}-${yShort}`,
                    amount: Math.round(amt * 100) / 100,
                    cumulative: Math.round(cumulative * 100) / 100,
                    rmks: ''
                };
            });
            totalPF = Math.round(cumulative * 100) / 100;
        }

        if (rows.length === 0 && !emp.totalHistoricalPF) {
            _toast('No PF records available to print for this employee.', 'warning');
            return;
        }

        if (totalPF === 0 && emp.totalHistoricalPF) {
            totalPF = emp.totalHistoricalPF;
        }

        const printDate = new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });

        // Generate Table Rows HTML
        const tableRowsHtml = rows.length === 0
            ? `<tr><td colspan="5" style="text-align:center; padding:18px;">No monthly contribution records found.</td></tr>`
            : rows.map(r => `
                <tr>
                    <td style="text-align:center;">${r.sn}</td>
                    <td style="text-align:left; font-weight:500;">${r.month}</td>
                    <td style="text-align:right;">${_fmtNum(r.amount)}</td>
                    <td style="text-align:right; font-weight:600;">${_fmtNum(r.cumulative)}</td>
                    <td style="text-align:center;">${r.rmks || ''}</td>
                </tr>
            `).join('');

        const pageHtml = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>PF Statement - ${emp.name || emp.empId}</title>
            <style>
                @page {
                    size: A4 portrait;
                    margin: 10mm 12mm 12mm 12mm;
                }
                * {
                    box-sizing: border-box;
                    margin: 0;
                    padding: 0;
                }
                body {
                    font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
                    font-size: 9.5pt;
                    color: #000;
                    background: #fff;
                    line-height: 1.35;
                }
                .no-print {
                    background: #f1f5f9;
                    border-bottom: 1px solid #cbd5e1;
                    padding: 8px 16px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 13px;
                    font-family: system-ui, sans-serif;
                }
                .btn-print {
                    background: #047857;
                    color: #fff;
                    border: none;
                    border-radius: 6px;
                    padding: 6px 14px;
                    font-weight: bold;
                    cursor: pointer;
                }
                .btn-close {
                    background: #64748b;
                    color: #fff;
                    border: none;
                    border-radius: 6px;
                    padding: 6px 12px;
                    cursor: pointer;
                }
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                }

                .statement-container {
                    padding: 10px 6px;
                    max-width: 780px;
                    margin: 0 auto;
                }

                /* Header */
                .inst-header {
                    text-align: center;
                    margin-bottom: 12px;
                }
                .inst-title {
                    font-size: 15pt;
                    font-weight: bold;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 3px;
                }
                .inst-subtitle {
                    font-size: 11.5pt;
                    font-weight: bold;
                    text-decoration: underline;
                    margin-bottom: 4px;
                }
                .inst-date {
                    font-size: 9pt;
                    color: #333;
                }

                /* Info Bar */
                .emp-info-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 10px;
                    font-size: 10pt;
                }
                .emp-info-table td {
                    border: none;
                    padding: 3px 0;
                }

                /* Statement Data Table */
                .data-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 10px;
                    font-size: 9pt;
                }
                .data-table th, .data-table td {
                    border: 1px solid #000;
                    padding: 3.5px 6px;
                }
                .data-table th {
                    background-color: #f3f4f6;
                    font-weight: bold;
                    text-align: center;
                }

                /* Summary Section */
                .summary-wrap {
                    display: flex;
                    justify-content: flex-end;
                    margin-top: 6px;
                    margin-bottom: 16px;
                    page-break-inside: avoid;
                }
                .summary-table {
                    width: 290px;
                    border-collapse: collapse;
                    font-size: 9.5pt;
                }
                .summary-table td {
                    border: 1px solid #000;
                    padding: 4px 8px;
                }
                .summary-table .label-col {
                    width: 55%;
                    font-weight: 500;
                }
                .summary-table .val-col {
                    width: 45%;
                    text-align: right;
                    font-weight: 500;
                }
                .summary-table .total-pf-row td {
                    border: 2px solid #000;
                    font-weight: bold;
                    font-size: 10.5pt;
                    background-color: #f9fafb;
                }

                /* Signatures */
                .signature-section {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    margin-top: 65px;
                    padding: 0 10px;
                    page-break-inside: avoid;
                }
                .sig-box {
                    text-align: center;
                    width: 170px;
                }
                .sig-line {
                    border-top: 1px solid #000;
                    padding-top: 5px;
                    font-size: 9.5pt;
                    font-weight: bold;
                }
            </style>
        </head>
        <body>
            <div class="no-print">
                <div>
                    <strong>Preview Mode:</strong> Cantonment Public School & College Lalmonirhat (PF Statement A4 Portrait)
                </div>
                <div style="display:flex; gap:8px;">
                    <button class="btn-print" onclick="window.print()">🖨️ Print Statement</button>
                    <button class="btn-close" onclick="window.close()">✕ Close</button>
                </div>
            </div>

            <div class="statement-container">
                <!-- Institutional Header -->
                <div class="inst-header">
                    <div class="inst-title">Cantonment Public School and College Lalmonirhat</div>
                    <div class="inst-subtitle">Provident Fund (PF) Statement</div>
                    <div class="inst-date">Statement Generation Date: <strong>${printDate}</strong></div>
                </div>

                <!-- Employee Details -->
                <table class="emp-info-table">
                    <tr>
                        <td style="width: 55%;"><strong>Name:</strong> ${emp.name || '—'}</td>
                        <td style="width: 45%; text-align: right;"><strong>Employee ID:</strong> ${emp.empId || '—'}</td>
                    </tr>
                    <tr>
                        <td><strong>Designation:</strong> ${emp.designation || 'Staff / Faculty'}</td>
                        <td style="text-align: right;"><strong>Statement Generation Date:</strong> ${printDate}</td>
                    </tr>
                </table>

                <!-- Main Statement Table -->
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width: 45px;">S. N</th>
                            <th style="width: 140px; text-align: left;">Month</th>
                            <th style="width: 150px; text-align: right;">Monthly Contribution (৳)</th>
                            <th style="width: 150px; text-align: right;">Cumulative Balance (৳)</th>
                            <th style="width: 75px; text-align: center;">Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRowsHtml}
                    </tbody>
                </table>

                <!-- Institutional Summary Box -->
                <div class="summary-wrap">
                    <table class="summary-table">
                        <tr>
                            <td class="label-col">Total Active Months</td>
                            <td class="val-col">${rows.length}</td>
                        </tr>
                        <tr class="total-pf-row">
                            <td class="label-col">Total PF Balance</td>
                            <td class="val-col">৳ ${_fmtNum(totalPF)}</td>
                        </tr>
                    </table>
                </div>

                <!-- Official Signature Lines -->
                <div class="signature-section">
                    <div class="sig-box">
                        <div class="sig-line">Accounts Officer</div>
                    </div>
                    <div class="sig-box">
                        <div class="sig-line">Principal</div>
                    </div>
                </div>
            </div>
        </body>
        </html>`;

        _openPrintWindow(pageHtml, `PF_Statement_${emp.empId || 'CPSCL'}`);
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION 2: BACKWARD COMPATIBLE PRINT METHODS
    // ══════════════════════════════════════════════════════════

    /**
     * Legacy employee statement print method
     */
    function printStatement(records = []) {
        if (!records || records.length === 0) {
            _toast('No records to print.', 'warning');
            return;
        }

        // If single record passed with gratuity_ledger, use official format
        if (records.length === 1 && records[0].gratuity_ledger) {
            printEmployeeGratuityStatement(records[0]);
            return;
        }

        const cfg = (typeof window.PFSettings !== 'undefined' && typeof window.PFSettings.getSettings === 'function')
            ? window.PFSettings.getSettings()
            : { interestRate: 4, taxRate: 10 };

        const today = new Date().toLocaleDateString('en-BD', {
            year: 'numeric', month: 'long', day: 'numeric',
        });

        const pages = records.map(r => _buildLegacyEmployeePage(r, cfg, today)).join('<div style="page-break-after:always;"></div>');

        _openPrintWindow(`
            <!DOCTYPE html>
            <html><head><title>PF Statement</title>
            <style>
                @page { size: A4 portrait; margin: 15mm; }
                body { font-family: Arial, sans-serif; color: #1e293b; margin: 0; padding: 20px; }
                @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
            </style>
            </head><body>${pages}</body></html>
        `, 'PF_Statement');
    }

    function _buildLegacyEmployeePage(r, cfg, today) {
        return `
        <div style="max-width:720px; margin:0 auto; padding:30px; border:1px solid #e2e8f0; border-radius:12px;">
            <div style="text-align:center; border-bottom:2px solid #4f46e5; padding-bottom:14px; margin-bottom:18px;">
                <h1 style="font-size:1.4rem; font-weight:bold; margin:0;">Cantonment Public School and College Lalmonirhat</h1>
                <h2 style="font-size:1rem; color:#4f46e5; margin:4px 0;">Provident Fund & Gratuity Statement</h2>
                <p style="color:#64748b; font-size:.82rem; margin:0;">Printed on: ${today}</p>
            </div>
            <table style="width:100%; margin-bottom:18px; font-size:.9rem;">
                <tr><td style="width:40%; color:#64748b;">Employee Name</td><td style="font-weight:bold;">${r.name || '—'}</td></tr>
                <tr><td style="color:#64748b;">Employee ID</td><td style="font-weight:bold;">${r.id || r.empId || '—'}</td></tr>
                <tr><td style="color:#64748b;">Using Months</td><td>${r.usingMonths || '—'}</td></tr>
            </table>
            <table style="width:100%; border-collapse:collapse; font-size:.88rem; margin-bottom:18px;">
                <thead>
                    <tr style="background:#4f46e5; color:#fff;">
                        <th style="padding:8px 12px; text-align:left;">Description</th>
                        <th style="padding:8px 12px; text-align:right;">Amount (BDT)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td style="padding:7px 12px; border:1px solid #e2e8f0;">Gross PF / Gratuity</td><td style="padding:7px 12px; text-align:right; border:1px solid #e2e8f0;">${_fmtBDT(r.grossAmount || r.monthlyAmount)}</td></tr>
                    <tr><td style="padding:7px 12px; border:1px solid #e2e8f0;">Gross Interest</td><td style="padding:7px 12px; text-align:right; border:1px solid #e2e8f0;">${_fmtBDT(r.grossInterest)}</td></tr>
                    <tr><td style="padding:7px 12px; border:1px solid #e2e8f0;">Tax Deducted</td><td style="padding:7px 12px; text-align:right; border:1px solid #e2e8f0;">${_fmtBDT(r.taxDeducted)}</td></tr>
                    <tr><td style="padding:7px 12px; border:1px solid #e2e8f0;">Net Interest</td><td style="padding:7px 12px; text-align:right; border:1px solid #e2e8f0;">${_fmtBDT(r.netInterest)}</td></tr>
                    <tr style="background:#1e293b; color:#fff; font-weight:bold;">
                        <td style="padding:9px 12px;">NET DUE</td>
                        <td style="padding:9px 12px; text-align:right;">${_fmtBDT(r.netDue)}</td>
                    </tr>
                </tbody>
            </table>
            <div style="display:flex; justify-content:space-between; margin-top:50px; font-size:.85rem;">
                <div style="text-align:center; border-top:1px solid #000; padding-top:4px; width:160px;">Accounts Officer</div>
                <div style="text-align:center; border-top:1px solid #000; padding-top:4px; width:160px;">Principal</div>
            </div>
        </div>`;
    }

    /**
     * Batch summary report print method
     */
    function printBatchReport(records = []) {
        if (!records.length) {
            _toast('No records to print.', 'warning');
            return;
        }

        const totals = (typeof PFCalculationEngine !== 'undefined')
            ? PFCalculationEngine.aggregateTotals(records)
            : {};

        const today = new Date().toLocaleDateString('en-BD', { year:'numeric', month:'long', day:'numeric' });

        const tableRows = records.map((r, i) => `
            <tr>
                <td style="padding:6px; text-align:center; border:1px solid #ccc;">${i + 1}</td>
                <td style="padding:6px; border:1px solid #ccc;">${r.id || r.empId}</td>
                <td style="padding:6px; border:1px solid #ccc;">${r.name}</td>
                <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(r.grossAmount || r.monthlyAmount)}</td>
                <td style="padding:6px; text-align:center; border:1px solid #ccc;">${r.usingMonths || '—'}</td>
                <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(r.grossInterest)}</td>
                <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(r.taxDeducted)}</td>
                <td style="padding:6px; text-align:right; font-weight:bold; border:1px solid #ccc;">${_fmtBDT(r.netDue)}</td>
            </tr>`).join('');

        const html = `
        <!DOCTYPE html>
        <html><head><title>CPSCL Gratuity Batch Report</title>
        <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: Arial, sans-serif; font-size: 8.5pt; color: #1e293b; margin: 0; padding: 15px; }
            table { width: 100%; border-collapse: collapse; }
            th { background: #1e293b; color: #fff; padding: 6px; border: 1px solid #333; }
        </style>
        </head><body>
            <div style="text-align:center; margin-bottom:14px;">
                <h1 style="font-size:1.3rem; margin:0;">Cantonment Public School and College Lalmonirhat</h1>
                <h2 style="font-size:0.95rem; color:#4f46e5; margin:3px 0;">PF & Gratuity — Institutional Summary Report</h2>
                <p style="color:#64748b; font-size:.78rem;">Printed on: ${today} &nbsp;|&nbsp; Total Records: ${records.length}</p>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>#</th><th>ID</th><th>Name</th><th>Base Amount</th><th>Months</th><th>Gross Int</th><th>Tax</th><th>Net Due</th>
                    </tr>
                </thead>
                <tbody>${tableRows}</tbody>
                <tfoot>
                    <tr style="background:#f1f5f9; font-weight:bold;">
                        <td colspan="3" style="padding:6px; border:1px solid #ccc;">GRAND TOTALS</td>
                        <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(totals.grossAmount)}</td>
                        <td style="border:1px solid #ccc;"></td>
                        <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(totals.grossInterest)}</td>
                        <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(totals.taxDeducted)}</td>
                        <td style="padding:6px; text-align:right; border:1px solid #ccc;">${_fmtBDT(totals.netDue)}</td>
                    </tr>
                </tfoot>
            </table>
        </body></html>`;

        _openPrintWindow(html, 'CPSCL_Gratuity_Batch_Report');
    }

    // ── Print Window Opener ───────────────────────────────────
    function _openPrintWindow(fullHtml, title = 'Print Document') {
        const win = window.open('', '_blank', 'width=920,height=850');
        if (!win) {
            _toast('Pop-up was blocked. Please allow pop-ups for this site to print statements.', 'warning');
            return;
        }

        try {
            win.document.open();
            win.document.write(fullHtml);
            win.document.close();
            win.focus();

            // Auto-trigger print with safe delay
            setTimeout(() => {
                try {
                    win.focus();
                    win.print();
                } catch (printErr) {
                    console.warn('[PFPrintManager] Auto-print trigger error:', printErr);
                }
            }, 500);
        } catch (err) {
            console.error('[PFPrintManager] Error opening print window:', err);
            _toast('Print window error: ' + err.message, 'error');
        }
    }

    // ── Public API ────────────────────────────────────────────
    return {
        printEmployeeGratuityStatement,
        printEmployeePFStatement,
        printStatement,
        printBatchReport
    };

})();

// Clean export to window
window.PFPrintManager = PFPrintManager;
console.log('[PFPrintManager] Official Statement Print Manager loaded.');
