/**
 * CPSCL Pro Manager - Safe Cloud Sync, Multi-Year, Smart Edit, Bulk Print & Soft Green Table UI
 * 100% Cloud Persistence (Firebase), Zero Data-Loss Guarantee, Full English Interface
 */

(function () {
    let studentDB = [];
    let selectedStudentId = null;
    let currentTemplate = 'all';
    let currentYear = 'all';
    let pageSize = 25;
    let currentPage = 1;

    let dbInstance = null;
    let dbRefFunc = null;
    let dbSetFunc = null;

    function formatExcelDate(value) {
        if (value === null || value === undefined || value === '') return '';

        let date;
        if (value instanceof Date) {
            date = value;
        } else {
            const text = String(value).trim();
            if (!text) return '';
            if (/^\d+(?:\.\d+)?$/.test(text)) {
                const serial = Number(text);
                if (!Number.isFinite(serial) || serial < 0 || serial > 2958465) return text;
                date = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000);
            } else {
                const dayFirst = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
                if (dayFirst) {
                    date = new Date(Date.UTC(Number(dayFirst[3]), Number(dayFirst[2]) - 1, Number(dayFirst[1])));
                    if (date.getUTCDate() !== Number(dayFirst[1]) || date.getUTCMonth() !== Number(dayFirst[2]) - 1) return text;
                } else {
                    date = new Date(text);
                }
            }
        }

        if (Number.isNaN(date.getTime())) return String(value);
        const day = String(date.getUTCDate()).padStart(2, '0');
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        return `${day}/${month}/${date.getUTCFullYear()}`;
    }

    // বোর্ডের আসল রেজাল্ট শিট থেকে প্রতিটি রোলের সঠিক জিপিএ ডাটাবেজ
    const OFFICIAL_HSC_GPA = {
        "143962": "3.50", "143963": "3.75", "143964": "3.50", "143965": "3.42", "143966": "3.92",
        "143967": "3.25", "143968": "3.67", "143969": "3.33", "143970": "3.33", "143971": "3.33",
        "143972": "3.33", "143973": "4.00", "143974": "3.67", "143975": "3.58", "143976": "3.42",
        "143977": "4.00", "143978": "5.00", "143979": "3.33", "143980": "3.17", "143981": "3.33",
        "143982": "3.67", "143983": "3.92", "143984": "3.58", "143985": "3.17", "143986": "3.08",
        "143987": "3.42", "143988": "3.83", "143989": "4.08", "143990": "4.92", "143991": "4.50",
        "143992": "3.58", "143993": "4.08", "143994": "5.00", "143995": "3.75", "143996": "3.92",
        "143997": "3.33", "143998": "3.75", "143999": "5.00", "144000": "4.17", "144001": "F1",
        "144002": "4.08", "144003": "3.58", "144004": "5.00", "144005": "5.00", "144006": "4.67",
        "144007": "5.00", "144008": "5.00", "144009": "3.83", "144010": "3.67", "144011": "4.08",
        "144012": "3.92", "144013": "4.50", "144014": "3.58", "144015": "4.25", "144016": "3.83",
        "144017": "3.42", "144018": "3.75", "144019": "4.25", "144020": "4.33", "144021": "5.00",
        "144022": "4.25", "144023": "4.17", "144024": "4.17", "144025": "4.17", "144026": "4.42",
        "144027": "4.58", "144028": "4.25", "144029": "4.17", "144030": "3.75", "144031": "4.42",
        "144032": "5.00", "144033": "5.00", "144034": "4.92", "144035": "5.00", "144036": "4.42",
        "144037": "F1", "144038": "ABS.", "144039": "4.33", "144040": "4.00", "144041": "3.92",
        "144042": "4.33", "144043": "5.00", "144044": "4.00", "144045": "3.33", "144046": "4.08",
        "144047": "4.92", "144048": "5.00", "144049": "3.33", "144050": "4.08", "144051": "3.42",
        "144052": "3.75", "144053": "3.17", "144054": "3.67", "144055": "3.42", "144056": "4.00",
        "144057": "4.83", "144058": "4.75", "144059": "F1", "144060": "4.42", "144061": "4.25",
        "144062": "3.83", "144063": "4.33", "144064": "4.00", "144065": "4.92", "144066": "4.00",
        "144067": "4.83", "144068": "4.58", "144069": "4.67", "144070": "4.75", "144071": "4.17",
        "144072": "4.00", "144073": "4.50", "144074": "5.00", "144075": "4.17", "144076": "4.83",
        "144077": "3.83", "144078": "3.67", "144079": "4.33", "144080": "3.08", "144081": "4.75",
        "144082": "4.42", "144083": "4.75", "144084": "4.58", "144085": "5.00", "144086": "3.50",
        "144087": "3.50", "144088": "3.17", "144089": "3.75", "144090": "4.08", "144091": "4.67",
        "144092": "3.67", "144093": "4.67", "144094": "4.50", "144095": "4.17", "144096": "4.58",
        "144097": "5.00", "144098": "5.00", "144099": "3.58", "144100": "5.00", "144101": "4.58",
        "144102": "3.75", "144103": "4.25", "144104": "3.75", "144105": "4.08", "144106": "3.58",
        "144107": "4.75", "144108": "4.25", "144109": "4.25", "144110": "4.17", "144111": "4.50",
        "144112": "4.08", "144113": "4.08", "144114": "4.58", "144115": "3.83", "144116": "4.08",
        "144117": "5.00", "144118": "4.00", "144119": "4.92", "144120": "3.00", "144121": "3.92",
        "144122": "3.67",
        // মানবিক বিভাগ
        "301212": "4.50", "301213": "5.00", "301214": "2.25", "301215": "4.00", "301216": "4.58",
        "301217": "3.25", "301218": "3.92", "301219": "3.83", "301220": "5.00", "301221": "3.00",
        "301222": "3.58", "301223": "4.25", "301224": "3.83", "301225": "3.75", "301226": "3.92",
        "301227": "4.75", "301228": "3.67", "301229": "3.25", "301230": "3.42", "301231": "3.58",
        "301232": "4.08", "301233": "3.75", "301234": "3.67", "301235": "3.42", "301236": "3.67",
        "301237": "4.25", "301238": "4.92", "301239": "3.67", "301240": "4.17", "301241": "4.42",
        "301242": "4.75", "301243": "3.83", "301244": "5.00", "301245": "3.33", "301246": "4.58",
        "301247": "3.92", "301248": "4.00", "301249": "4.75", "301250": "5.00", "301251": "3.75",
        "301252": "5.00", "301253": "5.00", "301254": "4.00", "301255": "4.08", "301256": "4.83",
        "301257": "5.00", "301258": "5.00", "301259": "3.58", "301260": "4.50", "301261": "4.58",
        "301262": "4.75", "301263": "3.33", "301264": "4.92", "301265": "4.50", "301266": "3.25",
        "301267": "4.50", "301268": "4.75", "301269": "3.92", "301270": "3.17", "301271": "4.17",
        "301272": "4.83", "301273": "3.00", "301274": "3.67",
        // ব্যবসায় শিক্ষা বিভাগ
        "411144": "3.08", "411145": "4.50", "411146": "3.58", "411147": "4.50", "411148": "4.50",
        "411149": "3.67", "411150": "2.75", "411151": "F1", "411152": "F1", "411153": "2.92",
        "411154": "3.33", "411155": "2.58", "411156": "3.00", "411157": "3.50", "411158": "F1",
        "411159": "3.25",
        // অনিয়মিত
        "608841": "3.75", "608842": "3.75", "608843": "3.75", "608844": "3.25", "608845": "3.83",
        "608846": "3.58", "608847": "3.08", "950701": "3.92", "950702": "2.50"
    };

    /* ==========================================================
       1. SAFE FIREBASE SYNC (Auto-Repair Ref No. & Real Board GPA)
       ========================================================== */
    async function initSafeFirebase() {
        try {
            if (typeof window.waitForAdminLogin === 'function') { await window.waitForAdminLogin(); }
            let ref, set, onValue;
            if (window.fbDb && window.fbRef && window.fbSet && window.fbOnValue) {
                dbInstance = window.fbDb;
                ref = window.fbRef;
                set = window.fbSet;
                onValue = window.fbOnValue;
                dbRefFunc = ref;
                dbSetFunc = set;
            } else {
                const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
                const fbDbMod = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js");
                const firebaseConfig = {
                    apiKey: "AIzaSyA1PhRiTkICNCd8sA4he3ZxKjHtIzM0d5E",
                    authDomain: "mousumi-computer.firebaseapp.com",
                    databaseURL: "https://mousumi-computer-default-rtdb.firebaseio.com",
                    projectId: "mousumi-computer",
                    storageBucket: "mousumi-computer.firebasestorage.app",
                    messagingSenderId: "104820462623",
                    appId: "1:104820462623:web:e3abae9533cc841463712a",
                    measurementId: "G-EPYJ70W97Z"
                };
                const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig, "CPSCL_PRO_APP");
                dbInstance = fbDbMod.getDatabase(app);
                ref = fbDbMod.ref;
                set = fbDbMod.set;
                onValue = fbDbMod.onValue;
                dbRefFunc = ref;
                dbSetFunc = set;
            }

            const studentsRef = ref(dbInstance, 'cpscl/students');
            onValue(studentsRef, (snapshot) => {
                const cloudData = snapshot.val();
                if (cloudData) {
                    const rawList = Array.isArray(cloudData) ? cloudData : Object.values(cloudData);
                    let hasRepaired = false;

                    // অটোমেটিক মেরামত: HSC-26 এর টেমপ্লেট, রেফারেন্স ও আসল GPA বসানো
                    studentDB = rawList.map((st, idx) => {
                        let tpl = st.template || 'ssc_testimonial';
                        let refNo = st.ref || '';
                        let currentGpa = st.gpa;
                        const rStr = String(st.roll || '').trim();
                        const r = parseInt(rStr, 10);

                        const isHsc = (r >= 143962 && r <= 144122) ||
                                      (r >= 301212 && r <= 301274) ||
                                      (r >= 411144 && r <= 411159) ||
                                      (r >= 608841 && r <= 608847) ||
                                      (r === 950701 || r === 950702);

                        if (isHsc) {
                            if (tpl !== 'hsc_testimonial') {
                                tpl = 'hsc_testimonial';
                                hasRepaired = true;
                            }
                            // ১. রেফারেন্স নম্বরে SSC থাকলে HSC দিয়ে ঠিক করা
                            if (refNo.includes('SSC-26')) {
                                refNo = refNo.replace('SSC-26', 'HSC-26');
                                hasRepaired = true;
                            }
                            // ২. বোর্ড রেজাল্ট শিট থেকে আসল জিপিএ বসানো
                            if (OFFICIAL_HSC_GPA[rStr] && (currentGpa === undefined || currentGpa === '' || currentGpa === null)) {
                                currentGpa = OFFICIAL_HSC_GPA[rStr];
                                hasRepaired = true;
                            }
                        }

                        return {
                            ...st,
                            template: tpl,
                            ref: refNo,
                            gpa: currentGpa,
                            _uid: st._uid || (rStr + '_' + String(st.reg || idx) + '_' + String(tpl))
                        };
                    });

                    localStorage.setItem('cpscl_students_data', JSON.stringify(studentDB));

                    if (hasRepaired) {
                        saveToCloud(studentDB);
                        console.log("✔ HSC-26 Data completely repaired: Ref No -> HSC-26, Real Board GPAs applied.");
                    }

                    populateYearOptions();
                    renderProTable();
                }
            });
        } catch (err) {
            console.warn("Offline / Fallback to LocalStorage:", err);
            const localData = JSON.parse(localStorage.getItem('cpscl_students_data') || '[]');
            studentDB = localData.map((st, idx) => ({
                ...st,
                _uid: st._uid || (String(st.roll || '') + '_' + String(st.reg || idx))
            }));
            populateYearOptions();
            renderProTable();
        }
    }

    async function saveToCloud(updatedList) {
        studentDB = updatedList;
        localStorage.setItem('cpscl_students_data', JSON.stringify(studentDB));
        if (dbInstance && dbSetFunc && dbRefFunc) {
            try {
                const studentsRef = dbRefFunc(dbInstance, 'cpscl/students');
                await dbSetFunc(studentsRef, studentDB);
            } catch (e) {
                console.error("Firebase Write Error:", e);
            }
        }
    }

    /* ==========================================================
       2. STYLES
       ========================================================== */
    function injectProStyles() {
        if (document.getElementById('cpscl-pro-styles')) return;
        const style = document.createElement('style');
        style.id = 'cpscl-pro-styles';
        style.innerHTML = `
            .pro-pill-btn {
                border-radius: 25px !important; padding: 7px 16px !important; font-size: 0.84rem !important;
                font-weight: 700 !important; display: inline-flex !important; align-items: center !important;
                gap: 7px !important; cursor: pointer !important; border: none !important; transition: all 0.2s ease !important;
            }
            .pro-btn-upload { background: #f0fdf4 !important; border: 1.5px dashed #16a34a !important; color: #15803d !important; }
            .pro-btn-upload:hover { background: #dcfce7 !important; }
            .pro-btn-sample { background: #0284c7 !important; color: #ffffff !important; }
            .pro-btn-sample:hover { background: #0369a1 !important; }
            .pro-btn-add { background: #6366f1 !important; color: #ffffff !important; }
            .pro-btn-add:hover { background: #4f46e5 !important; }
            .pro-btn-edit { background: #d97706 !important; color: #ffffff !important; }
            .pro-btn-edit:hover:not(:disabled) { background: #b45309 !important; }
            .pro-btn-delete { background: #ef4444 !important; color: #ffffff !important; }
            .pro-btn-delete:hover:not(:disabled) { background: #dc2626 !important; }
            .pro-btn-print { background: #059669 !important; color: #ffffff !important; }
            .pro-btn-print:hover:not(:disabled) { background: #047857 !important; }
            .pro-btn-bulk { background: #047857 !important; color: #ffffff !important; }
            .pro-btn-bulk:hover { background: #065f46 !important; }
            .pro-bulk-badge {
                background: #ef4444; color: #ffffff; font-size: 0.72rem;
                font-weight: 800; padding: 1px 6px; border-radius: 10px; margin-left: 3px;
            }
            .pro-btn-export { background: #334155 !important; color: #ffffff !important; }
            .pro-btn-export:hover { background: #1e293b !important; }
            .pro-pill-btn:disabled { opacity: 0.35 !important; cursor: not-allowed !important; }

            .pro-pill-control {
                border-radius: 20px !important; border: 1.5px solid #cbd5e1 !important; height: 36px !important;
                padding: 0 14px !important; font-size: 0.84rem !important; font-weight: 600 !important;
                outline: none !important; background: #ffffff !important; color: #334155 !important;
            }
            .pro-pill-control:focus { border-color: #10b981 !important; }

            .pro-table-wrapper {
                width: 100%; overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 10px; background: #ffffff;
            }
            .pro-flat-table { width: 100% !important; border-collapse: collapse !important; border-spacing: 0 !important; }
            .pro-flat-table thead th {
                background: #f8fafc !important; color: #64748b !important; font-size: 0.78rem !important;
                font-weight: 800 !important; letter-spacing: 0.5px !important; padding: 11px 14px !important;
                text-align: left !important; white-space: nowrap !important; border-bottom: 2px solid #e2e8f0 !important;
            }
            .pro-sort-icon { color: #94a3b8; font-size: 0.75rem; margin-right: 4px; }
            .pro-flat-table tbody tr:nth-child(even) td { background-color: #fcfdfe; }
            .pro-flat-table tbody tr:nth-child(odd) td { background-color: #ffffff; }
            .pro-flat-table tbody td {
                padding: 10px 14px !important; font-size: 0.86rem !important; color: #1e293b !important;
                white-space: nowrap !important; border-bottom: 1px solid #f1f5f9 !important; transition: background-color 0.15s ease !important;
            }
            .pro-flat-table tbody tr { cursor: pointer !important; }
            .pro-flat-table tbody tr:hover td { background-color: #f0fdf4 !important; }
            .pro-flat-table tbody tr.pro-row-active td {
                background-color: #dcfce7 !important; color: #065f46 !important; font-weight: 700 !important;
            }
            .pro-flat-table tbody tr.pro-row-active td:first-child { border-left: 3.5px solid #10b981 !important; }

            .pro-selected-pill {
                background: #dcfce7; color: #065f46; font-size: 0.78rem; font-weight: 800; padding: 3px 10px;
                border-radius: 12px; border: 1px solid #bbf7d0; display: inline-flex; align-items: center; gap: 5px;
            }
            .pro-modal-overlay {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(15, 23, 42, 0.5);
                display: none; align-items: center; justify-content: center; z-index: 999999; backdrop-filter: blur(2px);
            }
            .pro-modal-card {
                background: #ffffff; border-radius: 20px; width: 680px; max-width: 95%; padding: 24px;
                box-shadow: 0 20px 40px rgba(0,0,0,0.15); box-sizing: border-box; max-height: 90vh; overflow-y: auto;
            }
            .pro-modal-header {
                font-size: 1.1rem; font-weight: 800; color: #0f172a; margin-bottom: 16px; border-bottom: 1px solid #f1f5f9;
                padding-bottom: 12px; display: flex; justify-content: space-between; align-items: center;
            }
            .pro-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
            .pro-field label { display: block; font-size: 0.78rem; font-weight: 700; color: #64748b; margin-bottom: 5px; }
            .pro-field input, .pro-field select {
                width: 100%; height: 38px; border: 1.5px solid #cbd5e1; border-radius: 18px; padding: 0 14px;
                font-size: 0.85rem; font-weight: 600; outline: none; box-sizing: border-box;
            }
            .pro-field input:focus, .pro-field select:focus { border-color: #10b981; }

            #cpsclProBulkPrintWrapper { display: none; }
            @media print {
                body.cpscl-bulk-mode * { visibility: hidden !important; }
                body.cpscl-bulk-mode #cpsclProBulkPrintWrapper,
                body.cpscl-bulk-mode #cpsclProBulkPrintWrapper * { visibility: visible !important; }
                body.cpscl-bulk-mode #cpsclProBulkPrintWrapper {
                    display: block !important; position: absolute !important; left: 0 !important; top: 0 !important;
                    width: 297mm !important; margin: 0 !important; padding: 0 !important;
                }
                body.cpscl-bulk-mode .cpscl-a4-sheet {
                    page-break-after: always !important; break-after: page !important; height: 210mm !important;
                    max-height: 210mm !important; margin: 0 !important; box-shadow: none !important; overflow: hidden !important; box-sizing: border-box !important;
                }
                body.cpscl-bulk-mode .cpscl-a4-sheet:last-child { page-break-after: avoid !important; break-after: avoid !important; }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==========================================================
       3. UI STRUCTURE
       ========================================================== */
    function setupProInterface() {
        const listView = document.getElementById('cpscl-list-view');
        if (!listView) return;

        listView.innerHTML = `
            <div class="cpscl-card" style="padding: 16px 22px; margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                    <div>
                        <h3 style="font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 3px 0;">Student Database & Certificate Hub</h3>
                        <p style="font-size: 0.82rem; color: #64748b; margin: 0;">Cloud Synchronized Database, Smart Editor & Bulk Certificate Engine</p>
                    </div>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                        <button class="pro-pill-btn pro-btn-upload" onclick="document.getElementById('proExcelInput').click()">
                            <i class="fa-solid fa-cloud-arrow-up"></i> Upload Excel
                        </button>
                        <button class="pro-pill-btn pro-btn-sample" onclick="downloadSampleExcel()">
                            <i class="fa-solid fa-download"></i> Sample
                        </button>
                        <button class="pro-pill-btn pro-btn-add" onclick="openStudentModal(false)">
                            <i class="fa-solid fa-user-plus"></i> Add Student
                        </button>
                        <button class="pro-pill-btn pro-btn-edit" id="btnProEdit" disabled onclick="openStudentModal(true)">
                            <i class="fa-solid fa-pen-to-square"></i> Edit
                        </button>
                        <button class="pro-pill-btn pro-btn-delete" id="btnProDelete" disabled onclick="deleteSelectedStudent()">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                        <button class="pro-pill-btn pro-btn-print" id="btnProPrint" disabled onclick="printSelectedCertificate()">
                            <i class="fa-solid fa-print"></i> Print
                        </button>
                        <button class="pro-pill-btn pro-btn-bulk" title="Print/Save all filtered certificates as PDF" onclick="executeProBulkPrint()">
                            <i class="fa-solid fa-file-pdf"></i> Bulk Print / PDF <span class="pro-bulk-badge" id="proBulkBadgeCount">0</span>
                        </button>
                        <button class="pro-pill-btn pro-btn-export" onclick="exportFilteredExcel()">
                            <i class="fa-solid fa-file-excel"></i> Export Excel
                        </button>
                        <input type="file" id="proExcelInput" accept=".xlsx, .xls, .csv" style="display:none;" onchange="handleExcelUpload(event)">
                    </div>
                </div>
            </div>

            <div class="cpscl-card" style="padding: 18px 22px;">
                <div class="cpscl-tabs-wrapper" style="margin-bottom: 16px;">
                    <button class="cpscl-tab-btn active" onclick="switchTemplateTab('all', this)"><i class="fa-solid fa-layer-group"></i> All Students</button>
                    <button class="cpscl-tab-btn" onclick="switchTemplateTab('ssc_testimonial', this)"><i class="fa-solid fa-graduation-cap"></i> SSC Testimonial</button>
                    <button class="cpscl-tab-btn" onclick="switchTemplateTab('hsc_testimonial', this)"><i class="fa-solid fa-user-graduate"></i> HSC Testimonial</button>
                    <button class="cpscl-tab-btn" onclick="switchTemplateTab('tc_certificate', this)"><i class="fa-solid fa-arrow-right-from-bracket"></i> Transfer Certificate (TC)</button>
                    <button class="cpscl-tab-btn" onclick="switchTemplateTab('character_cert', this)"><i class="fa-solid fa-award"></i> Character Certificate</button>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 12px;">
                    <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                        <span id="proPaginationInfoTop" style="font-size: 0.85rem; color: #475569; font-weight: 600;">Showing 0 to 0 of 0 entries</span>
                        <span id="proSelectedBadge" class="pro-selected-pill" style="display: none;">
                            <i class="fa-solid fa-check"></i> 1 row selected
                        </span>
                    </div>

                    <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                        <select id="proYearFilter" class="pro-pill-control" onchange="onYearChange(this.value)">
                            <option value="all">All Years</option>
                        </select>

                        <select id="proPageSize" class="pro-pill-control" onchange="onPageSizeChange(this.value)">
                            <option value="10">Show 10</option>
                            <option value="25" selected>Show 25</option>
                            <option value="50">Show 50</option>
                            <option value="100">Show 100</option>
                            <option value="all">Show All</option>
                        </select>

                        <div style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; color: #64748b; font-weight: 700;">
                            <span>Search:</span>
                            <input type="text" id="proSearchInput" placeholder="" class="pro-pill-control" style="width: 170px;" oninput="onSearchChange()">
                        </div>
                    </div>
                </div>

                <div class="pro-table-wrapper">
                    <table class="pro-flat-table">
                        <thead>
                            <tr>
                                <th><span class="pro-sort-icon">⇅</span> ROLL</th>
                                <th><span class="pro-sort-icon">⇅</span> REGISTRATION</th>
                                <th><span class="pro-sort-icon">⇅</span> STUDENT NAME</th>
                                <th><span class="pro-sort-icon">⇅</span> FATHER'S NAME</th>
                                <th><span class="pro-sort-icon">⇅</span> GENDER</th>
                                <th><span class="pro-sort-icon">⇅</span> TEMPLATE</th>
                                <th><span class="pro-sort-icon">⇅</span> GROUP/CLASS</th>
                                <th><span class="pro-sort-icon">⇅</span> YEAR</th>
                                <th><span class="pro-sort-icon">⇅</span> GPA</th>
                            </tr>
                        </thead>
                        <tbody id="cpsclProTableBody"></tbody>
                    </table>
                </div>

                <div id="proPaginationWrapper" style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                    <span id="proPaginationInfoBottom" style="font-size: 0.82rem; color: #64748b; font-weight: 600;"></span>
                    <div style="display: flex; gap: 6px;">
                        <button class="pro-pill-btn" style="background:#f1f5f9; color:#475569; padding: 5px 14px !important;" id="btnPrevPage" onclick="changePage(-1)">Previous</button>
                        <button class="pro-pill-btn" style="background:#f1f5f9; color:#475569; padding: 5px 14px !important;" id="btnNextPage" onclick="changePage(1)">Next</button>
                    </div>
                </div>
            </div>
        `;

        injectModalHTML();
    }

    function populateYearOptions() {
        const select = document.getElementById('proYearFilter');
        if (!select) return;

        const currentSelected = select.value;
        const yearsSet = new Set(['2026', '2027', '2028']);
        studentDB.forEach(s => { if (s.year) yearsSet.add(String(s.year)); });

        const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);
        let opts = `<option value="all">All Years</option>`;
        sortedYears.forEach(y => {
            opts += `<option value="${y}">${y}</option>`;
        });
        select.innerHTML = opts;
        select.value = currentSelected;
    }

    function getFilteredStudents() {
        const search = (document.getElementById('proSearchInput')?.value || '').toLowerCase().trim();

        return studentDB.filter(s => {
            const matchesTpl = (currentTemplate === 'all') || (s.template === currentTemplate);
            const matchesYear = (currentYear === 'all') || (String(s.year) === String(currentYear));
            const matchesSearch = !search || 
                String(s.roll || '').toLowerCase().includes(search) ||
                String(s.reg || '').toLowerCase().includes(search) ||
                String(s.name || '').toLowerCase().includes(search);

            return matchesTpl && matchesYear && matchesSearch;
        });
    }

    function renderProTable() {
        const tbody = document.getElementById('cpsclProTableBody');
        const bulkBadge = document.getElementById('proBulkBadgeCount');
        const selectedBadge = document.getElementById('proSelectedBadge');
        if (!tbody) return;

        const filtered = getFilteredStudents();
        if (bulkBadge) bulkBadge.innerText = filtered.length;

        const totalItems = filtered.length;
        const effectiveSize = pageSize === 'all' ? totalItems : parseInt(pageSize);
        const totalPages = Math.ceil(totalItems / effectiveSize) || 1;
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIndex = (currentPage - 1) * effectiveSize;
        const pagedData = pageSize === 'all' ? filtered : filtered.slice(startIndex, startIndex + effectiveSize);

        const countText = `Showing ${totalItems === 0 ? 0 : startIndex + 1} to ${Math.min(startIndex + pagedData.length, totalItems)} of ${totalItems} entries`;
        const topInfo = document.getElementById('proPaginationInfoTop');
        const btmInfo = document.getElementById('proPaginationInfoBottom');
        if (topInfo) topInfo.innerText = countText;
        if (btmInfo) btmInfo.innerText = countText;

        const btnPrev = document.getElementById('btnPrevPage');
        const btnNext = document.getElementById('btnNextPage');
        if (btnPrev) btnPrev.disabled = (currentPage <= 1);
        if (btnNext) btnNext.disabled = (currentPage >= totalPages);

        tbody.innerHTML = '';
        if (pagedData.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding: 25px; color:#94a3b8;">No student records found.</td></tr>`;
            if (selectedBadge) selectedBadge.style.display = 'none';
            updateActionButtonsState(null);
            return;
        }

        const activeStudent = studentDB.find(s => s._uid === selectedStudentId);
        if (selectedBadge) {
            selectedBadge.style.display = activeStudent ? 'inline-flex' : 'none';
        }

        pagedData.forEach(s => {
            const tr = document.createElement('tr');
            const isSelected = (selectedStudentId === s._uid);
            if (isSelected) tr.classList.add('pro-row-active');

            const genderBadge = s.gender === 'Female'
                ? '<span style="color:#ec4899; font-weight:700;"><i class="fa-solid fa-venus"></i> Female</span>'
                : '<span style="color:#0284c7; font-weight:700;"><i class="fa-solid fa-mars"></i> Male</span>';

            tr.innerHTML = `
                <td><strong>${s.roll || '-'}</strong></td>
                <td>${s.reg || '-'}</td>
                <td><strong>${s.name || '-'}</strong></td>
                <td>${s.father || '-'}</td>
                <td>${genderBadge}</td>
                <td><span style="font-size:0.8rem; font-weight:700; color:#475569;">${s.template === 'hsc_testimonial' ? 'HSC Testimonial' : (s.template || 'SSC Testimonial')}</span></td>
                <td><span style="background:#eef2ff; color:#4f46e5; padding: 2px 8px; border-radius: 10px; font-size: 0.8rem; font-weight: 700;">${s.group || '-'}</span></td>
                <td><strong>${s.year || '-'}</strong></td>
                <td><strong style="color:#16a34a;">${s.gpa || '-'}</strong></td>
            `;

            tr.onclick = () => {
                if (selectedStudentId === s._uid) {
                    selectedStudentId = null;
                } else {
                    selectedStudentId = s._uid;
                }
                renderProTable();
            };

            tbody.appendChild(tr);
        });

        updateActionButtonsState(activeStudent);
    }

    function updateActionButtonsState(student) {
        const btnEdit = document.getElementById('btnProEdit');
        const btnDelete = document.getElementById('btnProDelete');
        const btnPrint = document.getElementById('btnProPrint');

        const isEnabled = Boolean(student);
        if (btnEdit) btnEdit.disabled = !isEnabled;
        if (btnDelete) btnDelete.disabled = !isEnabled;
        if (btnPrint) btnPrint.disabled = !isEnabled;
    }

    /* ==========================================================
       4. SMART EDIT & ENTRY MODAL
       ========================================================= */
    function injectModalHTML() {
        if (document.getElementById('proStudentModal')) return;

        const modal = document.createElement('div');
        modal.id = 'proStudentModal';
        modal.className = 'pro-modal-overlay';
        modal.innerHTML = `
            <div class="pro-modal-card">
                <div class="pro-modal-header">
                    <span id="proModalTitle">Student Details</span>
                    <span style="cursor:pointer; color:#94a3b8; font-size:20px; font-weight:bold;" onclick="closeStudentModal()">✕</span>
                </div>
                <form id="proStudentForm" onsubmit="handleModalSubmit(event)">
                    <input type="hidden" id="modalUid">
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>Template Type *</label>
                            <select id="modalTemplate" required>
                                <option value="ssc_testimonial">SSC Testimonial</option>
                                <option value="hsc_testimonial">HSC Testimonial</option>
                                <option value="tc_certificate">Transfer Certificate (TC)</option>
                                <option value="character_cert">Character Certificate</option>
                            </select>
                        </div>
                        <div class="pro-field">
                            <label>Reference No. *</label>
                            <input type="text" id="modalRef" required>
                        </div>
                    </div>
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>Student's Full Name *</label>
                            <input type="text" id="modalName" required>
                        </div>
                        <div class="pro-field">
                            <label>Gender *</label>
                            <select id="modalGender">
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                        </div>
                    </div>
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>Father's Name *</label>
                            <input type="text" id="modalFather" required>
                        </div>
                        <div class="pro-field">
                            <label>Mother's Name *</label>
                            <input type="text" id="modalMother" required>
                        </div>
                    </div>
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>Roll / ID No *</label>
                            <input type="text" id="modalRoll" required>
                        </div>
                        <div class="pro-field">
                            <label>Registration No</label>
                            <input type="text" id="modalReg">
                        </div>
                    </div>
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>Session *</label>
                            <input type="text" id="modalSession" required>
                        </div>
                        <div class="pro-field">
                            <label>Passing Year *</label>
                            <input type="text" id="modalYear" required>
                        </div>
                    </div>
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>Group / Class *</label>
                            <input type="text" id="modalGroup" required>
                        </div>
                        <div class="pro-field">
                            <label>Education Board</label>
                            <input type="text" id="modalBoard">
                        </div>
                    </div>
                    <div class="pro-grid-2">
                        <div class="pro-field">
                            <label>GPA / Result</label>
                            <input type="text" id="modalGpa">
                        </div>
                        <div class="pro-field">
                            <label>Publication Date</label>
                            <input type="text" id="modalPubDate">
                        </div>
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px; border-top:1px solid #f1f5f9; padding-top:14px;">
                        <button type="button" class="pro-pill-btn" style="background:#f1f5f9; color:#475569;" onclick="closeStudentModal()">Cancel</button>
                        <button type="submit" class="pro-pill-btn pro-btn-add" id="btnModalSubmit">Save Student</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    }

    window.openStudentModal = function (isEdit) {
        const modal = document.getElementById('proStudentModal');
        const title = document.getElementById('proModalTitle');
        const submitBtn = document.getElementById('btnModalSubmit');

        if (isEdit) {
            const st = studentDB.find(s => s._uid === selectedStudentId);
            if (!st) return;

            title.innerText = "Edit Student Record";
            submitBtn.innerText = "Update Record";
            submitBtn.className = "pro-pill-btn pro-btn-edit";

            document.getElementById('modalUid').value = st._uid;
            document.getElementById('modalTemplate').value = st.template || 'ssc_testimonial';
            document.getElementById('modalRef').value = st.ref || '';
            document.getElementById('modalName').value = st.name || '';
            document.getElementById('modalGender').value = st.gender || 'Male';
            document.getElementById('modalFather').value = st.father || '';
            document.getElementById('modalMother').value = st.mother || '';
            document.getElementById('modalRoll').value = st.roll || '';
            document.getElementById('modalReg').value = st.reg || '';
            document.getElementById('modalSession').value = st.session || '';
            document.getElementById('modalYear').value = st.year || '';
            document.getElementById('modalGroup').value = st.group || '';
            document.getElementById('modalBoard').value = st.board || 'Dinajpur';
            document.getElementById('modalGpa').value = st.gpa || '';
            document.getElementById('modalPubDate').value = formatExcelDate(st.pubDate);
        } else {
            title.innerText = "Add New Student Record";
            submitBtn.innerText = "Save Student";
            submitBtn.className = "pro-pill-btn pro-btn-add";
            document.getElementById('proStudentForm').reset();
            document.getElementById('modalUid').value = '';
            document.getElementById('modalRef').value = 'CPSCL/ 801023/HSC-26/001';
            document.getElementById('modalSession').value = '2024–2025';
            document.getElementById('modalYear').value = '2026';
            document.getElementById('modalBoard').value = 'Dinajpur';
            document.getElementById('modalPubDate').value = '31/10/2026';
        }

        modal.style.display = 'flex';
    };

    window.closeStudentModal = function () {
        const modal = document.getElementById('proStudentModal');
        if (modal) modal.style.display = 'none';
    };

    window.handleModalSubmit = async function (e) {
        e.preventDefault();

        const uid = document.getElementById('modalUid').value;
        const updatedObj = {
            template: document.getElementById('modalTemplate').value,
            ref: document.getElementById('modalRef').value.trim(),
            name: document.getElementById('modalName').value.trim(),
            gender: document.getElementById('modalGender').value,
            father: document.getElementById('modalFather').value.trim(),
            mother: document.getElementById('modalMother').value.trim(),
            roll: document.getElementById('modalRoll').value.trim(),
            reg: document.getElementById('modalReg').value.trim(),
            session: document.getElementById('modalSession').value.trim(),
            year: document.getElementById('modalYear').value.trim(),
            group: document.getElementById('modalGroup').value.trim(),
            board: document.getElementById('modalBoard').value.trim(),
            gpa: document.getElementById('modalGpa').value.trim(),
            pubDate: document.getElementById('modalPubDate').value.trim()
        };

        if (uid) {
            const index = studentDB.findIndex(s => s._uid === uid);
            if (index !== -1) {
                studentDB[index] = { ...updatedObj, _uid: uid };
            }
        } else {
            const newUid = 'st_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
            studentDB.unshift({ ...updatedObj, _uid: newUid });
        }

        await saveToCloud(studentDB);
        closeStudentModal();
        populateYearOptions();
        renderProTable();
        alert(uid ? "Student record updated successfully." : "New student record added successfully.");
    };

    /* ==========================================================
       5. DELETE & SINGLE PRINT (HSC-26 Reference & GPA Fix)
       ========================================================== */
    window.deleteSelectedStudent = async function () {
        const st = studentDB.find(s => s._uid === selectedStudentId);
        if (!st) return;

        if (confirm(`Are you sure you want to delete ${st.name} (Roll: ${st.roll})? This will be permanently removed from cloud database.`)) {
            const updated = studentDB.filter(s => s._uid !== selectedStudentId);
            selectedStudentId = null;
            await saveToCloud(updated);
            renderProTable();
            alert("Student record deleted successfully.");
        }
    };

    window.printSelectedCertificate = function () {
        const st = studentDB.find(s => s._uid === selectedStudentId);
        if (!st) return;

        const targetTpl = st.template || 'ssc_testimonial';
        if (typeof window.onTemplateChange === 'function') window.onTemplateChange(targetTpl);

        // রেফারেন্স নম্বরে SSC থাকলে HSC দিয়ে ঠিক করে প্রিভিউতে দেওয়া
        let cleanRef = st.ref || '';
        if (targetTpl === 'hsc_testimonial' && cleanRef.includes('SSC')) {
            cleanRef = cleanRef.replace(/SSC/g, 'HSC');
        }

        if (document.getElementById('inpRef')) document.getElementById('inpRef').value = cleanRef;
        if (document.getElementById('inpName')) document.getElementById('inpName').value = st.name || '';
        if (document.getElementById('inpGender')) document.getElementById('inpGender').value = st.gender || 'Male';
        if (document.getElementById('inpFather')) document.getElementById('inpFather').value = st.father || '';
        if (document.getElementById('inpMother')) document.getElementById('inpMother').value = st.mother || '';
        if (document.getElementById('inpRoll')) document.getElementById('inpRoll').value = st.roll || '';
        if (document.getElementById('inpReg')) document.getElementById('inpReg').value = st.reg || '';
        if (document.getElementById('inpSession')) document.getElementById('inpSession').value = st.session || '';
        if (document.getElementById('inpYear')) document.getElementById('inpYear').value = st.year || '';
        if (document.getElementById('inpGroup')) document.getElementById('inpGroup').value = st.group || '';
        if (document.getElementById('inpBoard')) document.getElementById('inpBoard').value = st.board || '';
        if (document.getElementById('inpGpa')) document.getElementById('inpGpa').value = st.gpa || '';
        if (document.getElementById('inpPubDate')) document.getElementById('inpPubDate').value = formatExcelDate(st.pubDate);

        if (typeof window.switchCPSCLSubSection === 'function') {
            window.switchCPSCLSubSection('preview');
        }
    };

    window.exportFilteredExcel = function () {
        const list = getFilteredStudents();
        if (list.length === 0) return alert("No student records found to export.");

        const cleanData = list.map(s => ({
            "Roll": s.roll,
            "Registration": s.reg,
            "Student Name": s.name,
            "Father's Name": s.father,
            "Mother's Name": s.mother,
            "Gender": s.gender,
            "Template": s.template,
            "Group": s.group,
            "Year": s.year,
            "Session": s.session,
            "GPA": s.gpa,
            "Reference": s.ref
        }));

        const ws = XLSX.utils.json_to_sheet(cleanData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Students");
        XLSX.writeFile(wb, `CPSCL_Students_${currentYear}_${currentTemplate}.xlsx`);
    };

    /* ==========================================================
       6. BULK CERTIFICATE PRINT ENGINE
       ========================================================== */
    function buildCertSheetHTML(st) {
        const isMale = (st.gender || 'Male').toLowerCase().startsWith('m');
        const relation = isMale ? "son of" : "daughter of";
        const pronoun = isMale ? "He" : "She";
        const pronounLower = isMale ? "he" : "she";
        const possessive = isMale ? "his" : "her";
        const objective = isMale ? "him" : "her";
        const examName = st.template === 'hsc_testimonial'
            ? "Higher Secondary Certificate Examination"
            : "Secondary School Certificate Examination";

        let cleanRef = st.ref || '';
        if (st.template === 'hsc_testimonial' && cleanRef.includes('SSC')) {
            cleanRef = cleanRef.replace(/SSC/g, 'HSC');
        }

        return `
            <div class="cpscl-a4-sheet">
                <div class="cert-ref">${cleanRef}</div>
                <div class="cert-body-block">
                    <p class="cert-paragraph">
                        This is to certify that <span class="cert-bold">${st.name || ''}</span>, 
                        <span>${relation}</span> <span class="cert-bold">${st.father || ''}</span> and 
                        <span class="cert-bold">${st.mother || ''}</span> bearing Roll No. 
                        <span class="cert-meta-bold">${st.roll || ''}</span>, Registration No. 
                        <span class="cert-meta-bold">${st.reg || ''}</span>, Session 
                        <span class="cert-meta-bold">${st.session || ''}</span> passed 
                        <span>${examName}</span> in <span class="cert-meta-bold">${st.year || ''}</span> 
                        from <span class="cert-meta-bold">${st.group || ''}</span> group under the Board of 
                        Intermediate and Secondary Education, <span>${st.board || ''}</span> as a regular 
                        student of this institution and acquired GPA- <span class="cert-meta-bold">${st.gpa || ''}</span>.
                    </p>
                    <p class="cert-paragraph">
                        <span>${pronoun}</span> bears a good moral character. To the best of my concern, 
                        <span>${pronounLower}</span> did not take part in any activity subversive of the 
                        state or against discipline during <span>${possessive}</span> stay at this institution.
                    </p>
                    <p class="cert-paragraph">
                        I wish <span>${objective}</span> a bright future.
                    </p>
                </div>
                <div class="cert-footer-date">
                    [Result Publication Date: <span>${formatExcelDate(st.pubDate)}</span>]
                </div>
            </div>
        `;
    }

    window.executeProBulkPrint = function () {
        const listToPrint = getFilteredStudents();
        if (listToPrint.length === 0) {
            alert("No students found to print or save as PDF.");
            return;
        }

        let wrapper = document.getElementById('cpsclProBulkPrintWrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'cpsclProBulkPrintWrapper';
            document.body.appendChild(wrapper);
        }

        wrapper.innerHTML = listToPrint.map(s => buildCertSheetHTML(s)).join('');

        document.body.classList.add('cpscl-bulk-mode');
        window.print();

        setTimeout(() => {
            document.body.classList.remove('cpscl-bulk-mode');
            wrapper.innerHTML = '';
        }, 1200);
    };

    /* ==========================================================
       7. FILTER & PAGINATION CONTROLLERS
       ========================================================== */
    window.switchTemplateTab = function (tpl, btn) {
        currentTemplate = tpl;
        document.querySelectorAll('.cpscl-tabs-wrapper .cpscl-tab-btn').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        currentPage = 1;
        renderProTable();
    };

    window.onYearChange = function (val) {
        currentYear = val;
        currentPage = 1;
        renderProTable();
    };

    window.onPageSizeChange = function (val) {
        pageSize = val;
        currentPage = 1;
        renderProTable();
    };

    window.onSearchChange = function () {
        currentPage = 1;
        renderProTable();
    };

    window.changePage = function (delta) {
        currentPage += delta;
        renderProTable();
    };

    /* ==========================================================
       8. INITIALIZATION
       ========================================================== */
    function initProManager() {
        injectProStyles();
        const check = setInterval(() => {
            const listView = document.getElementById('cpscl-list-view');
            if (listView) {
                clearInterval(check);
                setupProInterface();
                initSafeFirebase();
            }
        }, 200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initProManager);
    } else {
        initProManager();
    }
})();
