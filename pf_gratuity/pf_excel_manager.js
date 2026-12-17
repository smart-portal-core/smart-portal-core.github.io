// ============================================================
//  PF & GRATUITY MODULE — pf_excel_manager.js
//  Purpose : Two-in-one Excel manager:
//    [A] Generic PF upload (original slim parser for pf_main routing)
//    [B] Master Gratuity Sheet Importer (2014–2023 historical wide-
//        format Excel → structured records → Firebase RTDB bulk sync)
//    [C] Master PF Sheet Importer (2014–2023 historical wide-format)
//    [D] Synced Employees Directory with live search & pagination
//
//  Firebase convention (matches admin.html module pattern):
//    • db instance  : window.getDatabase()
//    • ref function : window.ref
//    • update fn    : dynamically imported from Firebase SDK CDN
//    • Toast        : window.showToast(msg, type)
//    • Loader       : window.showLoader() / window.hideLoader()
//
//  Namespace : PFExcelManager
//  Depends   : XLSX (SheetJS), PFCalcEngine, PFSettings,
//              Firebase SDK 10.x (CDN, same app as admin.html)
// ============================================================

'use strict';

const PFExcelManager = (() => {

    // ══════════════════════════════════════════════════════════
    //  SECTION A — CONSTANTS & STATE
    // ══════════════════════════════════════════════════════════

    /** Column headers required for the generic PF upload path */
    const REQUIRED_COLUMNS = ['name', 'id', 'monthlyamount', 'joindate'];

    /**
     * Month abbreviation → zero-padded month number map.
     * Covers all standard 3-letter English month abbreviations.
     */
    const MONTH_MAP = {
        jan:'01', feb:'02', mar:'03', apr:'04',
        may:'05', jun:'06', jul:'07', aug:'08',
        sep:'09', oct:'10', nov:'11', dec:'12'
    };

    /**
     * Regex to identify a "Mon-YY" / "Mon-YYYY" string header.
     * Flexible delimiter: hyphen, slash, space, or no separator.
     */
    const MONTH_COL_REGEX = /^(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[-\/\s]?(\d{2}|\d{4})$/i;

    /**
     * Numeric range that plausibly represents an Excel date serial
     */
    const EXCEL_DATE_SERIAL_MIN = 30000;   // 1982-02-18
    const EXCEL_DATE_SERIAL_MAX = 65000;   // 2077-11-28

    // Module-level state
    let _activeTab              = 'pf'; // 'pf' or 'gratuity'
    let _lastParsedRecords      = [];   // generic PF records
    let _masterEmployeesList    = [];   // Master Gratuity parsed rows
    let _masterMonthColumns     = [];   // ordered YYYY-MM keys
    let _masterFileName         = '';   // name of the uploaded file
    let _masterFileRef          = null; // raw File object (for log)
    let _masterPfEmployeesList  = [];   // Master PF parsed rows
    let _masterPfMonthColumns   = [];   // ordered YYYY-MM keys for PF
    let _masterPfFileName       = '';   // name of the uploaded PF file
    let _masterPfFileRef        = null; // raw File object for PF

    // Directory state
    let _empDirEmployees       = [];   // All employees from Firebase
    let _empDirFiltered        = [];   // Filtered employees
    let _empDirCurrentPage     = 1;    // Current page (1-based)
    let _empDirPageSize        = 10;   // Rows per page
    let _empDirSearchQuery     = '';   // Search query

    // ══════════════════════════════════════════════════════════
    //  SECTION B — SHARED UTILITY HELPERS
    // ══════════════════════════════════════════════════════════

    const normaliseHeader = (h) => String(h ?? '').replace(/\s+/g, '').toLowerCase();

    function parseNumeric(val) {
        if (val === null || val === undefined || val === '') return 0;
        const cleaned = String(val).replace(/[,৳\s]/g, '');
        const n = parseFloat(cleaned);
        return isNaN(n) ? 0 : n;
    }

    function excelDateToISO(val) {
        if (!val) return '';
        if (typeof val === 'number') {
            const d = new Date(Math.round((val - 25569) * 86400 * 1000));
            return d.toISOString().split('T')[0];
        }
        const d = new Date(val);
        return isNaN(d) ? String(val) : d.toISOString().split('T')[0];
    }

    function headerToYearMonth(val) {
        if (val === null || val === undefined || val === '') return null;

        if (val instanceof Date || Object.prototype.toString.call(val) === '[object Date]') {
            if (isNaN(val.getTime())) return null;
            const year  = val.getFullYear();
            const month = String(val.getMonth() + 1).padStart(2, '0');
            return `${year}-${month}`;
        }

        if (typeof val === 'number') {
            if (isNaN(val)) return null;
            if (val >= EXCEL_DATE_SERIAL_MIN && val <= EXCEL_DATE_SERIAL_MAX) {
                try {
                    if (typeof XLSX !== 'undefined' && XLSX.SSF && typeof XLSX.SSF.parse_date_code === 'function') {
                        const parsed = XLSX.SSF.parse_date_code(val);
                        if (parsed && parsed.y && parsed.m) {
                            const year  = String(parsed.y);
                            const month = String(parsed.m).padStart(2, '0');
                            return `${year}-${month}`;
                        }
                    }
                } catch (_) { }

                const msPerDay = 86400 * 1000;
                const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                const jsDate = new Date(excelEpoch.getTime() + Math.round(val) * msPerDay);
                if (!isNaN(jsDate.getTime())) {
                    const year  = jsDate.getUTCFullYear();
                    const month = String(jsDate.getUTCMonth() + 1).padStart(2, '0');
                    return `${year}-${month}`;
                }
            }
            return null;
        }

        if (typeof val !== 'string' && !(val instanceof String)) return null;
        const s = String(val).trim();
        if (!s) return null;

        if (/^\d{5}$/.test(s)) {
            const num = parseFloat(s);
            if (num >= EXCEL_DATE_SERIAL_MIN && num <= EXCEL_DATE_SERIAL_MAX) {
                return headerToYearMonth(num);
            }
        }

        const isoFull = s.match(/^(\d{4})[-\/\.](\d{1,2})$/);
        if (isoFull) {
            const year  = isoFull[1];
            const month = parseInt(isoFull[2], 10);
            if (month >= 1 && month <= 12) {
                return `${year}-${String(month).padStart(2, '0')}`;
            }
        }

        const isoRev = s.match(/^(\d{1,2})[-\/\.](\d{4})$/);
        if (isoRev) {
            const month = parseInt(isoRev[1], 10);
            const year  = isoRev[2];
            if (month >= 1 && month <= 12) {
                return `${year}-${String(month).padStart(2, '0')}`;
            }
        }

        const m = s.match(MONTH_COL_REGEX);
        if (m) {
            const monthAbbr = m[1].toLowerCase().slice(0, 3);
            const monthNum  = MONTH_MAP[monthAbbr];
            if (!monthNum) return null;
            let year = m[2];
            if (year.length === 2) {
                const yNum = parseInt(year, 10);
                year = yNum <= 50 ? '20' + year : '19' + year;
            } else if (year.length !== 4) {
                return null;
            }
            return `${year}-${monthNum}`;
        }

        const rm = s.match(/^(\d{2,4})[-\/\s]?(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)$/i);
        if (rm) {
            let year = rm[1];
            const monthAbbr = rm[2].toLowerCase().slice(0, 3);
            const monthNum  = MONTH_MAP[monthAbbr];
            if (!monthNum) return null;
            if (year.length === 2) {
                const yNum = parseInt(year, 10);
                year = yNum <= 50 ? '20' + year : '19' + year;
            } else if (year.length !== 4) {
                return null;
            }
            return `${year}-${monthNum}`;
        }

        return null;
    }

    function _toast(msg, type = 'info') {
        if (typeof window.showToast === 'function') window.showToast(msg, type);
        else console.info(`[PFExcelManager][${type}]`, msg);
    }

    function _fmt(n) {
        return '৳\u00a0' + Number(n).toLocaleString('en-BD', {
            minimumFractionDigits: 2, maximumFractionDigits: 2
        });
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION C — GENERIC PF UPLOAD (original API)
    // ══════════════════════════════════════════════════════════

    function validateHeaders(headers) {
        const missing = REQUIRED_COLUMNS.filter(c => !headers.includes(c));
        return { valid: missing.length === 0, missing };
    }

    function parseFile(file, refDate) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('No file provided.'));
            if (typeof XLSX === 'undefined') return reject(new Error('SheetJS (XLSX) library not loaded.'));
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data     = new Uint8Array(evt.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const sheet    = workbook.Sheets[workbook.SheetNames[0]];
                    const rawRows  = XLSX.utils.sheet_to_json(sheet, { header: 1 });
                    if (!rawRows || rawRows.length < 2) return reject(new Error('Excel file is empty or has no data rows.'));

                    const rawHeaders = rawRows[0].map(normaliseHeader);
                    const { valid, missing } = validateHeaders(rawHeaders);
                    if (!valid) return reject(new Error(
                        `Missing required column(s): ${missing.join(', ')}.\n` +
                        'Ensure your Excel has: Name, ID, Monthly Amount, Join Date.'
                    ));

                    const records = rawRows.slice(1)
                        .filter(row => row.some(c => c !== '' && c != null))
                        .map(row => {
                            const rec = {};
                            rawHeaders.forEach((k, i) => { rec[k] = row[i] ?? ''; });
                            return {
                                name         : String(rec['name']         || '').trim(),
                                id           : String(rec['id']           || '').trim(),
                                monthlyAmount: parseFloat(rec['monthlyamount']) || 0,
                                joinDate     : excelDateToISO(rec['joindate']),
                            };
                        });

                    const enriched = (typeof PFCalcEngine !== 'undefined')
                        ? PFCalcEngine.calculateBatch(records, refDate)
                        : records;

                    _lastParsedRecords = enriched;
                    resolve(enriched);
                } catch (err) {
                    reject(new Error('Failed to parse Excel: ' + err.message));
                }
            };
            reader.onerror = () => reject(new Error('FileReader error.'));
            reader.readAsArrayBuffer(file);
        });
    }

    function getLastRecords() { return _lastParsedRecords; }

    // ══════════════════════════════════════════════════════════
    //  SECTION D — MASTER GRATUITY SHEET PARSER (2014–2023)
    // ══════════════════════════════════════════════════════════

    function parseMasterGratuityFile(file) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('No file selected.'));
            if (typeof XLSX === 'undefined') return reject(new Error('SheetJS (XLSX) not loaded. Ensure the CDN script is in <head>.'));

            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data      = new Uint8Array(evt.target.result);
                    const workbook  = XLSX.read(data, { type: 'array', cellDates: false });
                    const sheetName = workbook.SheetNames[0];
                    const sheet     = workbook.Sheets[sheetName];

                    const formattedRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
                    const rawRows       = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });

                    if (!formattedRows || formattedRows.length < 2) {
                        return reject(new Error('Excel file is empty or has fewer than 2 rows.'));
                    }

                    let headerRow = -1;
                    const maxScanRows = Math.min(25, formattedRows.length);

                    for (let r = 0; r < maxScanRows; r++) {
                        const fRow = formattedRows[r] || [];
                        const rRow = rawRows[r] || [];
                        const colLen = Math.max(fRow.length, rRow.length);
                        let hasIdentifier = false;
                        let monthColCount = 0;

                        for (let c = 0; c < colLen; c++) {
                            const fVal = fRow[c];
                            const rVal = rRow[c];
                            const cellStr = String(fVal !== undefined && fVal !== '' ? fVal : (rVal ?? '')).trim().toLowerCase().replace(/\s+/g, '');

                            if (cellStr === 'name' || cellStr === 'id' || /^(s\.?n\.?|sn|sl\.?n?o?\.?|emp(loyee)?_?id)$/i.test(cellStr)) {
                                hasIdentifier = true;
                            }
                            if (headerToYearMonth(fVal) || headerToYearMonth(rVal)) {
                                monthColCount++;
                            }
                        }

                        if (hasIdentifier && monthColCount >= 3) {
                            headerRow = r;
                            break;
                        }
                    }

                    if (headerRow === -1) {
                        for (let r = 0; r < maxScanRows; r++) {
                            const fRow = formattedRows[r] || [];
                            const rRow = rawRows[r] || [];
                            const colLen = Math.max(fRow.length, rRow.length);
                            let hasIdentifier = false;
                            let monthColCount = 0;

                            for (let c = 0; c < colLen; c++) {
                                const fVal = fRow[c];
                                const rVal = rRow[c];
                                const cellStr = String(fVal !== undefined && fVal !== '' ? fVal : (rVal ?? '')).trim().toLowerCase().replace(/\s+/g, '');
                                if (cellStr === 'name' || cellStr === 'id' || /^(s\.?n\.?|sn|sl\.?n?o?\.?|emp(loyee)?_?id)$/i.test(cellStr)) {
                                    hasIdentifier = true;
                                }
                                if (headerToYearMonth(fVal) || headerToYearMonth(rVal)) {
                                    monthColCount++;
                                }
                            }
                            if (hasIdentifier && monthColCount >= 1) {
                                headerRow = r;
                                break;
                            }
                        }
                    }

                    if (headerRow === -1) {
                        for (let r = 0; r < maxScanRows; r++) {
                            const lower = (formattedRows[r] || []).map(c => String(c ?? '').trim().toLowerCase());
                            if (lower.includes('name') || lower.includes('id')) {
                                headerRow = r;
                                break;
                            }
                        }
                    }

                    if (headerRow === -1) headerRow = 0;

                    const fHeaderRow = formattedRows[headerRow] || [];
                    const rHeaderRow = rawRows[headerRow] || [];
                    const headerColCount = Math.max(fHeaderRow.length, rHeaderRow.length);

                    let idColIdx    = -1;
                    let snColIdx    = -1;
                    let nameColIdx  = -1;
                    let desigColIdx = -1;
                    const monthCols = [];

                    for (let idx = 0; idx < headerColCount; idx++) {
                        const fVal = fHeaderRow[idx];
                        const rVal = rHeaderRow[idx];
                        const hStr = String(fVal !== undefined && fVal !== '' ? fVal : (rVal ?? '')).trim();
                        const hLow = hStr.toLowerCase().replace(/\s+/g, '');

                        const ym = headerToYearMonth(fVal) || headerToYearMonth(rVal);
                        if (ym) {
                            monthCols.push({ colIdx: idx, yearMonth: ym });
                            continue;
                        }

                        if (idColIdx === -1 && /^(id|emp(loyee)?_?id)$/i.test(hLow)) {
                            idColIdx = idx;
                        } else if (snColIdx === -1 && /^(s\.?n\.?|sn|sl\.?n?o?\.?|serial_?no)$/i.test(hLow)) {
                            snColIdx = idx;
                        } else if (nameColIdx === -1 && hLow === 'name') {
                            nameColIdx = idx;
                        } else if (desigColIdx === -1 && (hLow === 'desig' || hLow === 'designation' || hLow === 'post')) {
                            desigColIdx = idx;
                        }
                    }

                    if (idColIdx === -1 && snColIdx !== -1) idColIdx = snColIdx;

                    if (nameColIdx === -1) {
                        return reject(new Error('Could not detect "Name" column in Gratuity header row.'));
                    }
                    if (monthCols.length === 0) {
                        return reject(new Error('No monthly columns detected (e.g. "Jul-15", "Aug-16").'));
                    }

                    monthCols.sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));
                    const orderedMonthKeys = monthCols.map(m => m.yearMonth);

                    const employees = [];
                    const totalRows = Math.max(formattedRows.length, rawRows.length);

                    for (let ri = headerRow + 1; ri < totalRows; ri++) {
                        const fRow = formattedRows[ri] || [];
                        const rRow = rawRows[ri] || [];

                        const name = String(fRow[nameColIdx] !== undefined && fRow[nameColIdx] !== '' ? fRow[nameColIdx] : (rRow[nameColIdx] ?? '')).trim();
                        if (!name) continue;
                        if (/^(total|grand\s*total)$/i.test(name)) continue;

                        let empId = '';
                        if (idColIdx !== -1) {
                            empId = String(rRow[idColIdx] !== undefined && rRow[idColIdx] !== '' ? rRow[idColIdx] : (fRow[idColIdx] ?? '')).trim();
                        }
                        if (!empId || empId === '0') {
                            empId = 'EMP_' + (ri - headerRow).toString().padStart(3, '0');
                        }
                        empId = empId.replace(/[.#$\[\]\/]/g, '_');

                        const designation = desigColIdx !== -1
                            ? String(fRow[desigColIdx] !== undefined && fRow[desigColIdx] !== '' ? fRow[desigColIdx] : (rRow[desigColIdx] ?? '')).trim()
                            : '';

                        const gratuity_ledger = {};
                        let   rowTotal        = 0;

                        for (const { colIdx, yearMonth } of monthCols) {
                            const rawVal = (rRow[colIdx] !== undefined && rRow[colIdx] !== '') ? rRow[colIdx] : fRow[colIdx];
                            const amount = parseNumeric(rawVal);
                            gratuity_ledger[yearMonth] = amount;
                            rowTotal += amount;
                        }

                        employees.push({
                            empId,
                            name,
                            designation,
                            gratuity_ledger,
                            totalHistoricalGratuity: Math.round(rowTotal * 100) / 100,
                            updatedAt: Date.now(),
                        });
                    }

                    if (employees.length === 0) {
                        return reject(new Error('No valid employee rows found after header.'));
                    }

                    resolve({ employees, monthColumns: orderedMonthKeys });

                } catch (err) {
                    reject(new Error('Parse error: ' + err.message));
                }
            };
            reader.onerror = () => reject(new Error('FileReader could not read the file.'));
            reader.readAsArrayBuffer(file);
        });
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION D2 — MASTER PROVIDENT FUND (PF) PARSER
    // ══════════════════════════════════════════════════════════

    function parseMasterPFFile(file) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('No file selected.'));
            if (typeof XLSX === 'undefined') return reject(new Error('SheetJS (XLSX) not loaded. Ensure CDN is in <head>.'));

            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data      = new Uint8Array(evt.target.result);
                    const workbook  = XLSX.read(data, { type: 'array', cellDates: false });
                    const sheetName = workbook.SheetNames[0];
                    const sheet     = workbook.Sheets[sheetName];

                    const formattedRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
                    const rawRows       = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });

                    if (!formattedRows || formattedRows.length < 2) {
                        return reject(new Error('PF Excel file is empty or has fewer than 2 rows.'));
                    }

                    let headerRow = -1;
                    const maxScanRows = Math.min(25, formattedRows.length);

                    for (let r = 0; r < maxScanRows; r++) {
                        const fRow = formattedRows[r] || [];
                        const rRow = rawRows[r] || [];
                        const colLen = Math.max(fRow.length, rRow.length);
                        let hasIdentifier = false;
                        let monthColCount = 0;

                        for (let c = 0; c < colLen; c++) {
                            const fVal = fRow[c];
                            const rVal = rRow[c];
                            const cellStr = String(fVal !== undefined && fVal !== '' ? fVal : (rVal ?? '')).trim().toLowerCase().replace(/\s+/g, '');

                            if (cellStr === 'name' || cellStr === 'id' || /^(s\.?n\.?|sn|sl\.?n?o?\.?|emp(loyee)?_?id)$/i.test(cellStr)) {
                                hasIdentifier = true;
                            }
                            if (headerToYearMonth(fVal) || headerToYearMonth(rVal)) {
                                monthColCount++;
                            }
                        }

                        if (hasIdentifier && monthColCount >= 3) {
                            headerRow = r;
                            break;
                        }
                    }

                    if (headerRow === -1) {
                        for (let r = 0; r < maxScanRows; r++) {
                            const fRow = formattedRows[r] || [];
                            const rRow = rawRows[r] || [];
                            const colLen = Math.max(fRow.length, rRow.length);
                            let hasIdentifier = false;
                            let monthColCount = 0;

                            for (let c = 0; c < colLen; c++) {
                                const fVal = fRow[c];
                                const rVal = rRow[c];
                                const cellStr = String(fVal !== undefined && fVal !== '' ? fVal : (rVal ?? '')).trim().toLowerCase().replace(/\s+/g, '');
                                if (cellStr === 'name' || cellStr === 'id' || /^(s\.?n\.?|sn|sl\.?n?o?\.?|emp(loyee)?_?id)$/i.test(cellStr)) {
                                    hasIdentifier = true;
                                }
                                if (headerToYearMonth(fVal) || headerToYearMonth(rVal)) {
                                    monthColCount++;
                                }
                            }
                            if (hasIdentifier && monthColCount >= 1) {
                                headerRow = r;
                                break;
                            }
                        }
                    }

                    if (headerRow === -1) {
                        for (let r = 0; r < maxScanRows; r++) {
                            const lower = (formattedRows[r] || []).map(c => String(c ?? '').trim().toLowerCase());
                            if (lower.includes('name') || lower.includes('id')) {
                                headerRow = r;
                                break;
                            }
                        }
                    }

                    if (headerRow === -1) headerRow = 0;

                    const fHeaderRow = formattedRows[headerRow] || [];
                    const rHeaderRow = rawRows[headerRow] || [];
                    const headerColCount = Math.max(fHeaderRow.length, rHeaderRow.length);

                    let idColIdx    = -1;
                    let snColIdx    = -1;
                    let nameColIdx  = -1;
                    let desigColIdx = -1;
                    const monthCols = [];

                    for (let idx = 0; idx < headerColCount; idx++) {
                        const fVal = fHeaderRow[idx];
                        const rVal = rHeaderRow[idx];
                        const hStr = String(fVal !== undefined && fVal !== '' ? fVal : (rVal ?? '')).trim();
                        const hLow = hStr.toLowerCase().replace(/\s+/g, '');

                        const ym = headerToYearMonth(fVal) || headerToYearMonth(rVal);
                        if (ym) {
                            monthCols.push({ colIdx: idx, yearMonth: ym });
                            continue;
                        }

                        if (idColIdx === -1 && /^(id|emp(loyee)?_?id)$/i.test(hLow)) {
                            idColIdx = idx;
                        } else if (snColIdx === -1 && /^(s\.?n\.?|sn|sl\.?n?o?\.?|serial_?no)$/i.test(hLow)) {
                            snColIdx = idx;
                        } else if (nameColIdx === -1 && hLow === 'name') {
                            nameColIdx = idx;
                        } else if (desigColIdx === -1 && (hLow === 'desig' || hLow === 'designation' || hLow === 'post')) {
                            desigColIdx = idx;
                        }
                    }

                    if (idColIdx === -1 && snColIdx !== -1) idColIdx = snColIdx;

                    if (nameColIdx === -1) {
                        return reject(new Error('Could not detect "Name" column in PF header row.'));
                    }
                    if (monthCols.length === 0) {
                        return reject(new Error('No monthly columns detected (e.g. "Jan-16", "Feb-16").'));
                    }

                    monthCols.sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));
                    const orderedMonthKeys = monthCols.map(m => m.yearMonth);

                    const employees = [];
                    const totalRows = Math.max(formattedRows.length, rawRows.length);

                    for (let ri = headerRow + 1; ri < totalRows; ri++) {
                        const fRow = formattedRows[ri] || [];
                        const rRow = rawRows[ri] || [];

                        const name = String(fRow[nameColIdx] !== undefined && fRow[nameColIdx] !== '' ? fRow[nameColIdx] : (rRow[nameColIdx] ?? '')).trim();
                        if (!name) continue;
                        if (/^(total|grand\s*total)$/i.test(name)) continue;

                        let empId = '';
                        if (idColIdx !== -1) {
                            empId = String(rRow[idColIdx] !== undefined && rRow[idColIdx] !== '' ? rRow[idColIdx] : (fRow[idColIdx] ?? '')).trim();
                        }
                        if (!empId || empId === '0') {
                            empId = 'EMP_' + (ri - headerRow).toString().padStart(3, '0');
                        }
                        empId = empId.replace(/[.#$\[\]\/]/g, '_');

                        const designation = desigColIdx !== -1
                            ? String(fRow[desigColIdx] !== undefined && fRow[desigColIdx] !== '' ? fRow[desigColIdx] : (rRow[desigColIdx] ?? '')).trim()
                            : '';

                        const pf_ledger = {};
                        let rowTotal = 0;

                        for (const { colIdx, yearMonth } of monthCols) {
                            const rawVal = (rRow[colIdx] !== undefined && rRow[colIdx] !== '') ? rRow[colIdx] : fRow[colIdx];
                            const amount = parseNumeric(rawVal);
                            pf_ledger[yearMonth] = amount;
                            rowTotal += amount;
                        }

                        employees.push({
                            empId,
                            name,
                            designation,
                            pf_ledger,
                            totalHistoricalPF: Math.round(rowTotal * 100) / 100,
                            updatedAt: Date.now(),
                        });
                    }

                    if (employees.length === 0) {
                        return reject(new Error('No valid employee rows found in PF Sheet.'));
                    }

                    resolve({ employees, monthColumns: orderedMonthKeys });

                } catch (err) {
                    reject(new Error('PF parse error: ' + err.message));
                }
            };
            reader.onerror = () => reject(new Error('FileReader could not read the PF file.'));
            reader.readAsArrayBuffer(file);
        });
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION E — FIREBASE BULK SYNC
    // ══════════════════════════════════════════════════════════

    async function _syncToFirebase(employeesList, fileName) {
        const updates = {};
        employeesList.forEach(emp => {
            const base = `cpscl_pf_gratuity/employees/${emp.empId}`;
            updates[`${base}/empId`]                   = emp.empId;
            updates[`${base}/name`]                    = emp.name;
            updates[`${base}/designation`]             = emp.designation;
            updates[`${base}/gratuity_ledger`]         = emp.gratuity_ledger;
            updates[`${base}/totalHistoricalGratuity`] = emp.totalHistoricalGratuity;
            updates[`${base}/lastUpdated`]             = Date.now();
        });

        const logKey = `cpscl_pf_gratuity/upload_logs/master_gratuity_${Date.now()}`;
        updates[logKey] = {
            fileName    : fileName,
            uploadedAt  : new Date().toISOString(),
            recordCount : employeesList.length,
            type        : 'master_gratuity_2014_2023',
        };

        const db    = (typeof window.getDatabase === 'function') ? window.getDatabase() : null;
        const refFn = window.ref;

        if (!db || typeof refFn !== 'function') {
            throw new Error('Firebase db instance not available. Ensure you are logged in.');
        }

        const { update } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
        const rootRef = refFn(db, '/');
        await update(rootRef, updates);
    }

    async function _syncPFToFirebase(employeesList, fileName) {
        const updates = {};
        employeesList.forEach(emp => {
            const base = `cpscl_pf_gratuity/employees/${emp.empId}`;
            updates[`${base}/empId`]             = emp.empId;
            updates[`${base}/name`]              = emp.name;
            updates[`${base}/designation`]       = emp.designation;
            updates[`${base}/pf_ledger`]         = emp.pf_ledger;
            updates[`${base}/totalHistoricalPF`] = emp.totalHistoricalPF;
            updates[`${base}/lastUpdated`]       = Date.now();
        });

        const logKey = `cpscl_pf_gratuity/upload_logs/master_pf_${Date.now()}`;
        updates[logKey] = {
            fileName    : fileName,
            uploadedAt  : new Date().toISOString(),
            recordCount : employeesList.length,
            type        : 'master_pf_2014_2023',
        };

        const db    = (typeof window.getDatabase === 'function') ? window.getDatabase() : null;
        const refFn = window.ref;

        if (!db || typeof refFn !== 'function') {
            throw new Error('Firebase db instance not available. Ensure you are logged in.');
        }

        const { update } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
        const rootRef = refFn(db, '/');
        await update(rootRef, updates);
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION F — UPLOAD & SYNC UI RENDERER (COMPACT MODERN SKIN)
    // ══════════════════════════════════════════════════════════

    function _generateGratuitySample() {
        if (typeof XLSX === 'undefined') { _toast('SheetJS (XLSX) library not loaded.', 'error'); return null; }
        const monthCols = [];
        let y = 2015, m = 7;
        while (y < 2023 || (y === 2023 && m <= 6)) {
            const monthAbbr = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1];
            monthCols.push(`${monthAbbr}-${String(y).slice(-2)}`);
            m++; if (m > 12) { m = 1; y++; }
        }
        const sampleRows = [
            { sn: 1, id: 'EMP001', name: 'Ahmed Hossain', desig: 'Senior Officer', data: [12500, 12500, 13000, 13000, 13500] },
            { sn: 2, id: 'EMP002', name: 'Fatima Begum', desig: 'Officer', data: [10000, 10000, 10500, 10500, 11000] },
        ];
        const wsData = [['S.N', 'ID', 'Name', 'Designation', ...monthCols, 'Total']];
        sampleRows.forEach(row => {
            const rowData = [row.sn, row.id, row.name, row.desig];
            const monthlyVals = [];
            for (let i = 0; i < monthCols.length; i++) monthlyVals.push(row.data[i % row.data.length]);
            const total = monthlyVals.reduce((a, b) => a + b, 0);
            wsData.push([...rowData, ...monthlyVals, total]);
        });
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        XLSX.utils.book_append_sheet(wb, ws, 'Master Gratuity 2014-23');
        return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    }

    function _generatePFSample() {
        if (typeof XLSX === 'undefined') { _toast('SheetJS (XLSX) library not loaded.', 'error'); return null; }
        const monthCols = [];
        let y = 2016, m = 1;
        while (y < 2023 || (y === 2023 && m <= 12)) {
            const monthAbbr = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1];
            monthCols.push(`${monthAbbr}-${String(y).slice(-2)}`);
            m++; if (m > 12) { m = 1; y++; }
        }
        const sampleRows = [
            { sn: 1, id: 'EMP001', name: 'Ahmed Hossain', desig: 'Senior Officer', data: [1800, 1800, 1900, 1900, 2000] },
            { sn: 2, id: 'EMP002', name: 'Fatima Begum', desig: 'Officer', data: [1500, 1500, 1600, 1600, 1700] },
        ];
        const wsData = [['S.N', 'ID', 'Name', 'Designation', ...monthCols, 'Total']];
        sampleRows.forEach(row => {
            const rowData = [row.sn, row.id, row.name, row.desig];
            const monthlyVals = [];
            for (let i = 0; i < monthCols.length; i++) monthlyVals.push(row.data[i % row.data.length]);
            const total = monthlyVals.reduce((a, b) => a + b, 0);
            wsData.push([...rowData, ...monthlyVals, total]);
        });
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        XLSX.utils.book_append_sheet(wb, ws, 'Master PF 2014-23');
        return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    }

    function _downloadSample() {
        const type = _activeTab;
        let buf, filename;
        if (type === 'gratuity') {
            buf = _generateGratuitySample();
            if (!buf) return;
            filename = 'Master_Gratuity_Sample_2014-2023.xlsx';
        } else {
            buf = _generatePFSample();
            if (!buf) return;
            filename = 'Master_PF_Sample_2014-2023.xlsx';
        }
        const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        _toast(`Sample sheet downloaded: ${filename}`, 'success');
    }

    function _switchTab(tab) {
        _activeTab = tab;
        const isGr = (tab === 'gratuity');

        // Update tabs active state
        const pfTab = document.getElementById('pf-tab-btn-pf');
        const grTab = document.getElementById('pf-tab-btn-gr');
        if (pfTab && grTab) {
            pfTab.classList.toggle('active', !isGr);
            grTab.classList.toggle('active', isGr);
        }

        // Update panel head
        const panelHead = document.getElementById('pf-modern-panel-head');
        if (panelHead) panelHead.classList.toggle('blue', isGr);

        // Update titles
        const pTitle = document.getElementById('pf-modern-panel-title');
        if (pTitle) pTitle.textContent = isGr ? 'Master Gratuity Sheet Importer' : 'Master Provident Fund (PF) Importer';

        // Update dropzone & button colors
        const dropZone = document.getElementById('pf-modern-drop-zone');
        if (dropZone) dropZone.classList.toggle('blue', isGr);

        const importBtn = document.getElementById('pf-modern-import-btn');
        if (importBtn) importBtn.classList.toggle('blue', isGr);

        // Update stats
        const statType = document.getElementById('pf-stat-type');
        if (statType) statType.textContent = isGr ? 'Gratuity' : 'Provident Fund';

        // Clear files
        _clearFileSelection();
    }

    function _clearFileSelection() {
        _masterFileRef = null;
        _masterFileName = '';
        _masterEmployeesList = [];
        _masterMonthColumns = [];
        _masterPfFileRef = null;
        _masterPfFileName = '';
        _masterPfEmployeesList = [];
        _masterPfMonthColumns = [];

        const fileInput = document.getElementById('pf-modern-file-input');
        if (fileInput) fileInput.value = '';

        const filenameEl = document.getElementById('pf-modern-filename');
        if (filenameEl) filenameEl.textContent = 'No file selected yet';

        const fileRow = document.getElementById('pf-modern-file-row');
        if (fileRow) fileRow.style.display = 'none';

        const importBtn = document.getElementById('pf-modern-import-btn');
        if (importBtn) importBtn.disabled = true;

        const statStatus = document.getElementById('pf-stat-status');
        if (statStatus) statStatus.textContent = 'Waiting';

        const previewContainer = document.getElementById('pf-modern-preview-container');
        if (previewContainer) previewContainer.style.display = 'none';
    }

    // ── Modern Drop & Select Handler ──────────────────────────
    function _handleModernFile(file) {
        if (!file) return;
        if (!/\.(xlsx|xls)$/i.test(file.name)) {
            _toast('Please upload an Excel file (.xlsx or .xls)', 'error');
            return;
        }

        const filenameEl = document.getElementById('pf-modern-filename');
        if (filenameEl) filenameEl.textContent = '✓ ' + file.name;

        const rowName = document.getElementById('pf-modern-file-name');
        if (rowName) rowName.textContent = file.name;

        const rowSize = document.getElementById('pf-modern-file-size');
        if (rowSize) rowSize.textContent = (file.size / 1024).toFixed(1) + ' KB · Excel workbook';

        const fileRow = document.getElementById('pf-modern-file-row');
        if (fileRow) fileRow.style.display = 'flex';

        const statStatus = document.getElementById('pf-stat-status');
        if (statStatus) statStatus.textContent = 'Parsing...';

        if (_activeTab === 'gratuity') {
            _masterFileRef  = file;
            _masterFileName = file.name;
            parseMasterGratuityFile(file)
                .then(({ employees, monthColumns }) => {
                    _masterEmployeesList = employees;
                    _masterMonthColumns  = monthColumns;
                    if (statStatus) statStatus.textContent = 'Ready (' + employees.length + ' rows)';
                    const importBtn = document.getElementById('pf-modern-import-btn');
                    if (importBtn) importBtn.disabled = false;
                    _toast(`Parsed ${employees.length} employees across ${monthColumns.length} months.`, 'success');
                    _renderModernPreview(employees, monthColumns, 'gratuity');
                })
                .catch(err => {
                    if (statStatus) statStatus.textContent = 'Parse Error';
                    _toast('Parse error: ' + err.message, 'error');
                });
        } else {
            _masterPfFileRef  = file;
            _masterPfFileName = file.name;
            parseMasterPFFile(file)
                .then(({ employees, monthColumns }) => {
                    _masterPfEmployeesList = employees;
                    _masterPfMonthColumns  = monthColumns;
                    if (statStatus) statStatus.textContent = 'Ready (' + employees.length + ' rows)';
                    const importBtn = document.getElementById('pf-modern-import-btn');
                    if (importBtn) importBtn.disabled = false;
                    _toast(`Parsed ${employees.length} employees across ${monthColumns.length} months.`, 'success');
                    _renderModernPreview(employees, monthColumns, 'pf');
                })
                .catch(err => {
                    if (statStatus) statStatus.textContent = 'Parse Error';
                    _toast('PF Parse error: ' + err.message, 'error');
                });
        }
    }

    function _renderModernPreview(employees, monthColumns, type) {
        const previewContainer = document.getElementById('pf-modern-preview-container');
        if (!previewContainer) return;

        const isPF = (type === 'pf');
        const grandTotal = employees.reduce((s, e) => s + (isPF ? (e.totalHistoricalPF || 0) : e.totalHistoricalGratuity), 0);

        const sampleMonths = monthColumns.filter((_, i) =>
            i === 0 || i === Math.floor(monthColumns.length * 0.33) ||
            i === Math.floor(monthColumns.length * 0.66) || i === monthColumns.length - 1
        ).slice(0, 4);

        const headerCells = [
            '<th style="padding:8px 12px; text-align:left;">ID</th>',
            '<th style="padding:8px 12px; text-align:left;">Name</th>',
            '<th style="padding:8px 12px; text-align:left;">Designation</th>',
            ...sampleMonths.map(m => `<th style="padding:8px 12px; text-align:right;">${m}</th>`),
            `<th style="padding:8px 12px; text-align:right;">Total ${isPF ? 'PF' : 'Gratuity'}</th>`,
        ].join('');

        const bodyRows = employees.slice(0, 5).map((emp, i) => {
            const ledger = isPF ? emp.pf_ledger : emp.gratuity_ledger;
            const totalVal = isPF ? emp.totalHistoricalPF : emp.totalHistoricalGratuity;
            const sampleCells = sampleMonths.map(m =>
                `<td style="padding:7px 12px; text-align:right; color:#64748b;">${_fmt(ledger[m] ?? 0)}</td>`
            ).join('');
            return `
            <tr style="background:${i % 2 === 0 ? '#fff' : '#f8fafc'}; border-bottom:1px solid #edf2f7;">
                <td style="padding:7px 12px; font-family:monospace; color:#475569;">${emp.empId}</td>
                <td style="padding:7px 12px; font-weight:600; color:#1e293b;">${emp.name}</td>
                <td style="padding:7px 12px; color:#64748b;">${emp.designation || '—'}</td>
                ${sampleCells}
                <td style="padding:7px 12px; text-align:right; font-weight:700; color:${isPF ? '#087f61' : '#5146df'};">${_fmt(totalVal)}</td>
            </tr>`;
        }).join('');

        previewContainer.innerHTML = `
        <div style="margin-top:16px; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; background:#fff;">
            <div style="padding:10px 14px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12px; font-weight:700; color:#334155;">Preview — first 5 of ${employees.length} records (${monthColumns.length} months)</span>
                <span style="font-size:12px; font-weight:800; color:${isPF ? '#087f61' : '#5146df'};">Batch Total: ${_fmt(grandTotal)}</span>
            </div>
            <div style="overflow-x:auto;">
                <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
                    <thead style="background:${isPF ? '#087f61' : '#5146df'}; color:#fff;">
                        <tr>${headerCells}</tr>
                    </thead>
                    <tbody>${bodyRows}</tbody>
                </table>
            </div>
        </div>`;
        previewContainer.style.display = 'block';
    }

    async function _modernImportSync() {
        const isPF = (_activeTab === 'pf');
        const list = isPF ? _masterPfEmployeesList : _masterEmployeesList;
        const filename = isPF ? _masterPfFileName : _masterFileName;

        if (!list || !list.length) {
            _toast('No parsed data to import. Please select a valid Excel file.', 'warning');
            return;
        }

        const importBtn = document.getElementById('pf-modern-import-btn');
        if (importBtn) {
            importBtn.disabled = true;
            importBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> &nbsp; Syncing to Firebase…';
        }

        if (typeof window.showLoader === 'function') {
            window.showLoader(`Syncing ${list.length} records to Firebase…`);
        }

        try {
            if (isPF) {
                await _syncPFToFirebase(list, filename);
            } else {
                await _syncToFirebase(list, filename);
            }

            if (typeof window.hideLoader === 'function') window.hideLoader();
            _toast(`✅ ${list.length} ${isPF ? 'PF' : 'Gratuity'} records successfully synced to Firebase!`, 'success');

            const statStatus = document.getElementById('pf-stat-status');
            if (statStatus) statStatus.textContent = 'Synced (' + list.length + ')';

            _clearFileSelection();
            await _loadEmpDirectory();

            if (typeof PFLedgerView !== 'undefined' && typeof PFLedgerView.reloadFromFirebase === 'function') {
                PFLedgerView.reloadFromFirebase();
            }

        } catch (err) {
            if (typeof window.hideLoader === 'function') window.hideLoader();
            _toast(`Sync failed: ${err.message}`, 'error');
            console.error('[PFExcelManager][Sync]', err);

            if (importBtn) {
                importBtn.disabled = false;
                importBtn.innerHTML = '⇧ &nbsp; Import &amp; Sync';
            }
        }
    }

    // ── Directory Helpers ─────────────────────────────────────
    function _renderEmpDirRows() {
        const start = (_empDirCurrentPage - 1) * _empDirPageSize;
        const end = start + _empDirPageSize;
        const pageData = _empDirFiltered.slice(start, end);

        if (pageData.length === 0) {
            return '<tr><td colspan="7" style="padding:44px 20px; text-align:center; color:#94a3b8; font-size:.8rem;"><i class="fa-solid fa-inbox" style="font-size:1.4rem; display:block; margin-bottom:8px; opacity:.5;"></i>No employees found. Upload data from the panel above.</td></tr>';
        }

        return pageData.map((emp, idx) => {
            const globalIdx = start + idx + 1;
            const hasGratuity = emp.gratuity_ledger && Object.keys(emp.gratuity_ledger).length > 0;
            const hasPF = emp.pf_ledger && Object.keys(emp.pf_ledger).length > 0;
            const type = hasGratuity && hasPF ? 'Both' : hasGratuity ? 'Gratuity' : hasPF ? 'PF' : '—';
            const balance = _fmt((emp.totalHistoricalGratuity || 0) + (emp.totalHistoricalPF || 0));

            const typeClass = type === 'Both' ? 'empdir-pill-both' : type === 'Gratuity' ? 'empdir-pill-gratuity' : type === 'PF' ? 'empdir-pill-pf' : 'empdir-pill-none';

            return `
            <tr class="empdir-row">
                <td class="empdir-td empdir-idx">${globalIdx}</td>
                <td class="empdir-td"><span class="empdir-empid">${emp.empId || '—'}</span></td>
                <td class="empdir-td empdir-name">${emp.name || '—'}</td>
                <td class="empdir-td empdir-desig">${emp.designation || '—'}</td>
                <td class="empdir-td empdir-type-cell"><span class="empdir-pill ${typeClass}">${type}</span></td>
                <td class="empdir-td empdir-balance">${balance}</td>
                <td class="empdir-td empdir-action-cell">
                    <button class="empdir-ledger-btn" onclick="PFMain.switchView('pf-ledger', '${emp.empId}')">
                        <i class="fa-solid fa-book-open"></i> View Ledger
                    </button>
                </td>
            </tr>`;
        }).join('');
    }

    function _empDirFilter(query) {
        _empDirSearchQuery = (query || '').toLowerCase().trim();
        _empDirCurrentPage = 1;
        if (!_empDirSearchQuery) {
            _empDirFiltered = [..._empDirEmployees];
        } else {
            _empDirFiltered = _empDirEmployees.filter(emp => {
                const haystack = `${emp.empId || ''} ${emp.name || ''} ${emp.designation || ''}`.toLowerCase();
                return haystack.includes(_empDirSearchQuery);
            });
        }
        _refreshEmpDirTable();
    }

    function _refreshEmpDirTable() {
        const tbody = document.getElementById('pf-empdir-tbody');
        if (tbody) tbody.innerHTML = _renderEmpDirRows();

        const countEl = document.getElementById('pf-empdir-count');
        if (countEl) countEl.textContent = `${_empDirFiltered.length} employee${_empDirFiltered.length !== 1 ? 's' : ''}`;

        const totalPages = Math.ceil(_empDirFiltered.length / _empDirPageSize) || 1;
        const pageInfo = document.getElementById('pf-empdir-page-info');
        if (pageInfo) pageInfo.innerHTML = `Page <strong>${_empDirCurrentPage}</strong> of <strong>${totalPages}</strong>`;

        const prevBtn = document.getElementById('pf-empdir-prev');
        const nextBtn = document.getElementById('pf-empdir-next');
        if (prevBtn) prevBtn.disabled = _empDirCurrentPage === 1;
        if (nextBtn) nextBtn.disabled = _empDirCurrentPage >= totalPages;
    }

    function _empDirPrevPage() {
        if (_empDirCurrentPage > 1) { _empDirCurrentPage--; _refreshEmpDirTable(); }
    }

    function _empDirNextPage() {
        const totalPages = Math.ceil(_empDirFiltered.length / _empDirPageSize) || 1;
        if (_empDirCurrentPage < totalPages) { _empDirCurrentPage++; _refreshEmpDirTable(); }
    }

    async function _loadEmpDirectory() {
        const db = (typeof window.getDatabase === 'function') ? window.getDatabase() : null;
        const refFn = window.ref;
        if (!db || typeof refFn !== 'function') return;

        try {
            const { get } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
            const snap = await get(refFn(db, 'cpscl_pf_gratuity/employees'));
            const data = snap.val() || {};
            _empDirEmployees = Object.values(data).map(e => ({
                empId: e.empId,
                name: e.name,
                designation: e.designation,
                gratuity_ledger: e.gratuity_ledger || {},
                pf_ledger: e.pf_ledger || {},
                totalHistoricalGratuity: e.totalHistoricalGratuity || 0,
                totalHistoricalPF: e.totalHistoricalPF || 0,
            }));
            _empDirFiltered = [..._empDirEmployees];
            _empDirCurrentPage = 1;
            _refreshEmpDirTable();
        } catch (err) {
            console.error('[PFExcelManager] Directory load error:', err);
        }
    }

    // ── MAIN VIEW RENDERER ────────────────────────────────────
    function renderUploadView() {
        const container = document.getElementById('pf-view-container');
        if (!container) return;

        _activeTab = 'pf';

        container.innerHTML = `
        <style>
            .pf-modern-shell { max-width: 960px; margin: 0 auto; font-family: Inter, system-ui, -apple-system, sans-serif; color: #1e293b; }
            .pf-modern-crumb { font-size: 12.5px; color: #8190a2; margin-bottom: 8px; }
            .pf-modern-crumb b { color: #1e293b; }
            .pf-modern-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
            .pf-modern-heading h1 { font-size: 20px; font-weight: 800; margin: 0; color: #1e293b; letter-spacing: -0.4px; }
            .pf-modern-heading p { font-size: 12px; color: #64748b; margin: 3px 0 0; }
            .pf-modern-sync-pill { border: 1px solid #bcebd8; background: #effcf6; color: #087d60; border-radius: 20px; padding: 6px 12px; font-size: 11px; font-weight: 700; white-space: nowrap; }

            .pf-modern-tabs { display: flex; gap: 4px; background: #e9edf2; padding: 3px; border-radius: 9px; width: max-content; margin-bottom: 12px; }
            .pf-modern-tab { border: 0; background: transparent; padding: 8px 16px; border-radius: 7px; font-weight: 700; color: #64748b; cursor: pointer; font-size: 12px; transition: all .15s; }
            .pf-modern-tab.active { background: #fff; color: #182840; box-shadow: 0 1px 4px rgba(24,40,64,.12); }

            .pf-modern-panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 16px rgba(28,45,72,.05); overflow: hidden; margin-bottom: 16px; }
            .pf-modern-panel-head { padding: 14px 18px; background: #087f61; color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 14px; transition: background .2s; }
            .pf-modern-panel-head.blue { background: #5146df !important; }
            .pf-modern-panel-title { display: flex; align-items: center; gap: 10px; }
            .pf-modern-folder { width: 32px; height: 32px; border-radius: 8px; background: rgba(255,255,255,.2); display: grid; place-items: center; font-size: 16px; }
            .pf-modern-panel-title h2 { font-size: 14px; font-weight: 700; margin: 0; }
            .pf-modern-panel-title p { margin: 2px 0 0; color: rgba(255,255,255,.8); font-size: 10.5px; }
            .pf-modern-tag { font-size: 9.5px; font-weight: 800; border: 1px solid rgba(255,255,255,.4); border-radius: 20px; padding: 5px 10px; white-space: nowrap; letter-spacing: .5px; }

            .pf-modern-panel-body { padding: 18px 20px 20px; background: #fff; }
            .pf-modern-upload { border: 1.5px dashed #b8c9c1; border-radius: 10px; background: #fbfdfc; padding: 24px 16px; text-align: center; cursor: pointer; transition: all .2s; }
            .pf-modern-upload.blue { border-color: #c9c5f5; background: #fcfbff; }
            .pf-modern-upload:hover { border-color: #087f61; background: #f4faf7; }
            .pf-modern-upload.blue:hover { border-color: #5146df; background: #f4f3ff; }
            .pf-modern-upload-icon { width: 38px; height: 38px; border-radius: 10px; background: #ddf7ec; color: #087d60; display: grid; place-items: center; font-size: 18px; margin: 0 auto 8px; }
            .pf-modern-upload.blue .pf-modern-upload-icon { background: #eeedff; color: #5146df; }
            .pf-modern-upload h3 { font-size: 13px; font-weight: 700; margin: 0 0 4px; color: #1e293b; }
            .pf-modern-upload p { font-size: 10.5px; color: #8994a3; margin: 0; }
            .pf-modern-filename { font-size: 10.5px; font-weight: 700; color: #087d60; margin-top: 8px; min-height: 14px; }
            .pf-modern-upload.blue .pf-modern-filename { color: #5146df; }

            .pf-modern-file-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 9px 12px; margin-top: 12px; background: #f8fafc; }
            .pf-modern-file-meta { display: flex; align-items: center; gap: 10px; font-size: 11px; }
            .pf-modern-file-icon { width: 30px; height: 30px; border-radius: 7px; background: #e9f8f0; display: grid; place-items: center; color: #087d60; font-weight: 800; font-size: 10px; }
            .pf-modern-remove { border: 0; background: #f1f5f9; border-radius: 6px; padding: 5px 9px; color: #64748b; font-size: 10px; font-weight: 700; cursor: pointer; }
            .pf-modern-remove:hover { background: #fee2e2; color: #ef4444; }

            .pf-modern-actions { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 14px; }
            .pf-modern-sample-btn { border: 1px solid #dce5ed; background: #fff; color: #40536b; border-radius: 7px; padding: 8px 14px; font-size: 11.5px; font-weight: 700; cursor: pointer; transition: all .15s; }
            .pf-modern-sample-btn:hover { background: #f8fafc; border-color: #cbd5e1; }
            .pf-modern-btn { border: 0; border-radius: 7px; padding: 9px 18px; color: #fff; background: #087f61; font-weight: 700; font-size: 11.5px; cursor: pointer; box-shadow: none; transition: all .15s; }
            .pf-modern-btn.blue { background: #5146df !important; }
            .pf-modern-btn:disabled { opacity: .45; cursor: not-allowed; }

            .pf-modern-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
            .pf-modern-stat { background: #fff; border: 1px solid #e2e8f0; border-radius: 9px; padding: 11px 14px; box-shadow: 0 2px 8px rgba(28,45,72,.02); }
            .pf-modern-stat small { color: #8794a5; font-size: 9.5px; font-weight: 800; letter-spacing: .4px; text-transform: uppercase; }
            .pf-modern-stat strong { display: block; font-size: 14.5px; font-weight: 800; color: #1e293b; margin-top: 4px; }

            /* ══ Synced Employees Directory ══ */
            .empdir-card { background: #fff; border: 1px solid #eef2f6; border-radius: 14px; box-shadow: 0 4px 20px rgba(0,0,0,.04); overflow: hidden; margin-top: 20px; }
            .empdir-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 16px 20px; }
            .empdir-header-left { display: flex; align-items: center; gap: 12px; }
            .empdir-icon { width: 40px; height: 40px; border-radius: 11px; background: linear-gradient(135deg, #e0f2f1 0%, #d1fae5 100%); color: #047857; display: grid; place-items: center; font-size: 16px; flex-shrink: 0; }
            .empdir-title { font-size: .95rem; font-weight: 800; color: #0f172a; letter-spacing: -.01em; }
            .empdir-subtitle { font-size: .72rem; color: #94a3b8; margin-top: 2px; }
            .empdir-header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
            .empdir-search { position: relative; }
            .empdir-search i { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: .72rem; pointer-events: none; }
            #pf-empdir-search { width: 250px; padding: 8px 12px 8px 30px; border: 1.5px solid #e2e8f0; border-radius: 9px; font-size: .78rem; color: #1e293b; background: #f8fafc; outline: none; transition: all .2s; }
            #pf-empdir-search::placeholder { color: #94a3b8; }
            #pf-empdir-search:focus { border-color: #14b8a6; background: #fff; box-shadow: 0 0 0 3px rgba(20,184,166,.12); }
            #pf-empdir-count { display: inline-flex; align-items: center; font-size: .72rem; font-weight: 700; color: #0f766e; background: #ccfbf1; border: 1px solid #99f6e4; padding: 5px 12px; border-radius: 999px; white-space: nowrap; }

            .empdir-table-wrap { overflow-x: auto; border-top: 1px solid #f1f5f9; }
            .empdir-table { width: 100%; border-collapse: collapse; font-size: .8rem; }
            .empdir-table thead { background: #f8fafc; }
            .empdir-table thead th { padding: 11px 16px; text-align: left; color: #94a3b8; font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; border-bottom: 1px solid #eef2f6; }
            .empdir-table thead th.empdir-th-center { text-align: center; }
            .empdir-table thead th.empdir-th-right { text-align: right; }
            .empdir-row { transition: background .15s ease; }
            .empdir-row:hover { background: #f8fafc; }
            .empdir-row td { border-bottom: 1px solid #f1f5f9; }
            .empdir-row:last-child td { border-bottom: none; }
            .empdir-td { padding: 11px 16px; vertical-align: middle; }
            .empdir-idx { color: #cbd5e1; font-weight: 600; font-size: .75rem; }
            .empdir-empid { display: inline-block; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .74rem; font-weight: 600; color: #475569; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 6px; }
            .empdir-name { font-weight: 700; color: #0f172a; }
            .empdir-desig { color: #64748b; }
            .empdir-type-cell { text-align: center; }
            .empdir-pill { display: inline-block; padding: 3px 11px; border-radius: 999px; font-size: .68rem; font-weight: 700; letter-spacing: .02em; white-space: nowrap; }
            .empdir-pill-gratuity { background: #fef3c7; color: #b45309; border: 1px solid #fde68a; }
            .empdir-pill-pf { background: #d1fae5; color: #047857; border: 1px solid #a7f3d0; }
            .empdir-pill-both { background: #e0e7ff; color: #4338ca; border: 1px solid #c7d2fe; }
            .empdir-pill-none { background: #f1f5f9; color: #94a3b8; border: 1px solid #e2e8f0; }
            .empdir-balance { text-align: right; font-weight: 700; color: #059669; font-variant-numeric: tabular-nums; font-size: .8rem; }
            .empdir-action-cell { text-align: center; }
            .empdir-ledger-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; background: #087f61; color: #fff; border: none; border-radius: 8px; font-weight: 600; font-size: .72rem; cursor: pointer; box-shadow: 0 2px 6px rgba(8,127,97,.25); transition: all .2s ease; }
            .empdir-ledger-btn:hover { background: #066a52; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(8,127,97,.35); }
            .empdir-ledger-btn:active { transform: translateY(0); }

            .empdir-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; border-top: 1px solid #f1f5f9; font-size: .75rem; color: #64748b; flex-wrap: wrap; }
            .empdir-pagination strong { color: #0f172a; font-weight: 700; }
            .empdir-page-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; color: #334155; font-weight: 600; font-size: .72rem; cursor: pointer; transition: all .15s ease; }
            .empdir-page-btn:hover:not(:disabled) { border-color: #14b8a6; color: #0f766e; background: #f0fdfa; }
            .empdir-page-btn:disabled { opacity: .4; cursor: not-allowed; }
            .empdir-page-btns { display: flex; gap: 8px; }
        </style>

        <div class="pf-modern-shell">
            <div class="pf-modern-crumb">Dashboard &nbsp;/&nbsp; PF &amp; Gratuity Hub &nbsp;/&nbsp; <b>Upload &amp; Sync</b></div>

            <div class="pf-modern-heading">
                <div>
                    <h1>Upload &amp; Sync</h1>
                    <p>Import historical employee contribution data securely and easily.</p>
                </div>
                <div class="pf-modern-sync-pill">● &nbsp; Import Center</div>
            </div>

            <div class="pf-modern-tabs">
                <button class="pf-modern-tab active" id="pf-tab-btn-pf" onclick="PFExcelManager._switchTab('pf')">▦ &nbsp; Provident Fund</button>
                <button class="pf-modern-tab" id="pf-tab-btn-gr" onclick="PFExcelManager._switchTab('gratuity')">▣ &nbsp; Gratuity</button>
            </div>

            <section class="pf-modern-panel">
                <div class="pf-modern-panel-head" id="pf-modern-panel-head">
                    <div class="pf-modern-panel-title">
                        <div class="pf-modern-folder">▤</div>
                        <div>
                            <h2 id="pf-modern-panel-title">Master Provident Fund (PF) Importer</h2>
                            <p id="pf-modern-panel-sub">Historical 2014–2023 · Wide-format Excel to Firebase RTDB</p>
                        </div>
                    </div>
                    <div class="pf-modern-tag">EXCEL IMPORT</div>
                </div>

                <div class="pf-modern-panel-body">
                    <input type="file" id="pf-modern-file-input" accept=".xlsx,.xls" hidden onchange="PFExcelManager._onFileSelect(event)">

                    <div class="pf-modern-upload" id="pf-modern-drop-zone"
                         onclick="document.getElementById('pf-modern-file-input').click()"
                         ondragover="PFExcelManager._onDragOver(event)"
                         ondragleave="PFExcelManager._onDragLeave(event)"
                         ondrop="PFExcelManager._onDrop(event)">
                        <div class="pf-modern-upload-icon">⇧</div>
                        <h3>Click to browse or drag &amp; drop your Excel file</h3>
                        <p>Supported formats: .xlsx, .xls · Maximum file size depends on your browser</p>
                        <div class="pf-modern-filename" id="pf-modern-filename">No file selected yet</div>
                    </div>

                    <div class="pf-modern-file-row" id="pf-modern-file-row" style="display:none;">
                        <div class="pf-modern-file-meta">
                            <div class="pf-modern-file-icon">XLS</div>
                            <div>
                                <b id="pf-modern-file-name">workbook.xlsx</b>
                                <small id="pf-modern-file-size" style="display:block; color:#8996a7; margin-top:2px;">Excel workbook</small>
                            </div>
                        </div>
                        <button type="button" class="pf-modern-remove" onclick="PFExcelManager._clearFileSelection()">Remove</button>
                    </div>

                    <div id="pf-modern-preview-container" style="display:none;"></div>

                    <div class="pf-modern-actions">
                        <button type="button" class="pf-modern-sample-btn" onclick="PFExcelManager._downloadSample()">↓ &nbsp; Download Sample Sheet</button>
                        <button type="button" class="pf-modern-btn" id="pf-modern-import-btn" disabled onclick="PFExcelManager._modernImportSync()">⇧ &nbsp; Import &amp; Sync</button>
                    </div>
                </div>
            </section>

            <div class="pf-modern-stats">
                <div class="pf-modern-stat">
                    <small>IMPORT TYPE</small>
                    <strong id="pf-stat-type">Provident Fund</strong>
                </div>
                <div class="pf-modern-stat">
                    <small>FILE STATUS</small>
                    <strong id="pf-stat-status">Waiting</strong>
                </div>
                <div class="pf-modern-stat">
                    <small>SUPPORTED FILES</small>
                    <strong>.XLSX / .XLS</strong>
                </div>
            </div>

            <!-- ══ SYNCED EMPLOYEES DIRECTORY ══ -->
            <div class="empdir-card">
                <div class="empdir-header">
                    <div class="empdir-header-left">
                        <div class="empdir-icon"><i class="fa-solid fa-users"></i></div>
                        <div>
                            <div class="empdir-title">Synced Employees Directory</div>
                            <div class="empdir-subtitle">Historical PF &amp; Gratuity records saved in Firebase</div>
                        </div>
                    </div>
                    <div class="empdir-header-right">
                        <div class="empdir-search">
                            <i class="fa-solid fa-magnifying-glass"></i>
                            <input type="text" id="pf-empdir-search" placeholder="Search by ID, name, designation…"
                                   oninput="PFExcelManager._empDirFilter(this.value)">
                        </div>
                        <span id="pf-empdir-count">0 employees</span>
                    </div>
                </div>

                <div class="empdir-table-wrap">
                    <table class="empdir-table">
                        <thead>
                            <tr>
                                <th style="width:44px;">#</th>
                                <th>Employee ID</th>
                                <th>Name</th>
                                <th>Designation</th>
                                <th class="empdir-th-center">Data Type</th>
                                <th class="empdir-th-right">Total Balance</th>
                                <th class="empdir-th-center">Action</th>
                            </tr>
                        </thead>
                        <tbody id="pf-empdir-tbody">
                            ${_renderEmpDirRows()}
                        </tbody>
                    </table>
                </div>

                <div class="empdir-pagination">
                    <span id="pf-empdir-page-info">Page <strong>1</strong> of <strong>1</strong></span>
                    <div class="empdir-page-btns">
                        <button id="pf-empdir-prev" class="empdir-page-btn" onclick="PFExcelManager._empDirPrevPage()" disabled><i class="fa-solid fa-chevron-left"></i> Prev</button>
                        <button id="pf-empdir-next" class="empdir-page-btn" onclick="PFExcelManager._empDirNextPage()"><i class="fa-solid fa-chevron-right"></i> Next</button>
                    </div>
                </div>
            </div>
        </div>`;

        _loadEmpDirectory();
    }

    // ── Event Handlers for Drag & Drop ────────────────────────
    function _onDragOver(e) {
        e.preventDefault();
        const z = document.getElementById('pf-modern-drop-zone');
        if (z) z.style.borderColor = (_activeTab === 'gratuity' ? '#5146df' : '#087f61');
    }

    function _onDragLeave(e) {
        const z = document.getElementById('pf-modern-drop-zone');
        if (z) z.style.borderColor = '';
    }

    function _onDrop(e) {
        e.preventDefault();
        _onDragLeave(e);
        const file = e.dataTransfer?.files?.[0];
        if (file) _handleModernFile(file);
    }

    function _onFileSelect(e) {
        const file = e.target.files?.[0];
        if (file) _handleModernFile(file);
    }

    // ══════════════════════════════════════════════════════════
    //  SECTION I — PUBLIC API
    // ══════════════════════════════════════════════════════════
    return {
        // Generic PF upload
        parseFile,
        getLastRecords,
        renderUploadView,

        // Modern Unified UI Handlers
        _switchTab,
        _downloadSample,
        _clearFileSelection,
        _handleModernFile,
        _modernImportSync,
        _onDragOver,
        _onDragLeave,
        _onDrop,
        _onFileSelect,

        // Directory handlers
        _empDirFilter,
        _empDirPrevPage,
        _empDirNextPage,
        _loadEmpDirectory,

        // Core Parsers & Firebase Sync
        parseMasterGratuityFile,
        parseMasterPFFile,
        headerToYearMonth,

        // Constants
        REQUIRED_COLUMNS,
        MONTH_MAP,
    };

})();

window.PFExcelManager = PFExcelManager;
console.log('[PFExcelManager] Modern Compact Upload & Sync Loaded.');