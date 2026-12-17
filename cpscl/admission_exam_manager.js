/* ==========================================================================
   MODULE: CPSCL Academic ERP
   SUB-SECTION: Admission Exam Management Suite
   Path: cpscl/admission_exam_manager.js
   Architecture: 100% Direct Firebase Cloud REST | Linked with CPSCL_MASTER
   Features:
     - Tab 1: Applicant Directory & Safe Auto-Merge Ingestion
     - Tab 2: Dynamic Full Marks & Searchable Teacher Duty Roster
     - Tab 3: Direct Marks Entry & Corrections (Super Admin Live Override with Zero-Guard)
     - Tab 4: Auto-Calculated 80% Merit Tabulation & Results Station (Class Isolated)
     - Tab 5: Clean Vector Notice Board & Official Print & Synchronized Excel with Headers/Signatures
     - Tab 6: Dynamic Authority Signatures & Official Print Settings
   Language: 100% Pure Corporate English | Zero Hardcoding
   ========================================================================== */

(function () {
    "use strict";

    console.log("Loading CPSCL Admission Exam Suite (Production Master with Zero-Guard)...");

    const FIREBASE_BASE_URL = "https://mousumi-computer-default-rtdb.firebaseio.com";

    function loadSheetJS() {
        return new Promise((resolve, reject) => {
            if (window.XLSX) return resolve(window.XLSX);
            const script = document.createElement('script');
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
            script.onload = () => resolve(window.XLSX);
            script.onerror = () => reject(new Error("SheetJS failed to load. Please check internet connection."));
            document.head.appendChild(script);
        });
    }

    function showToast(message, type = 'success') {
        if (typeof window.cpsclShowToast === 'function') {
            window.cpsclShowToast(message, type);
            return;
        }
        alert(message);
    }

    // Dynamic Subject Detector based on Official CPSCL Syllabus (Class 2 to 9: 100 Marks Written + 20 Viva)
    function getSubjectsForClass(className, version) {
        const c = String(className || '').toLowerCase().trim();
        // Group 1: Nursery, KG, Class 1 / One -> Only Viva
        if (c.includes('nursery') || c.includes('kg') || c.includes('one') || c === '1' || c === '01' || c.endsWith(' 1') || c.endsWith(' 01')) {
            return ['Viva'];
        }
        // Group 2: Class 2 to Class 9 -> Bangla (25), English (25), Math (25), Science (25), Viva (20)
        return ['Bangla', 'English', 'Math', 'Science', 'Viva'];
    }

    let admissionData = {
        year: '2027',
        examTitle: 'Admission Result-2027',
        examDate: '12 Dec 2026',
        sheets: {},
        totalStudents: 0
    };
    let activeSheetFilter = 'all';

    let admissionSettings = {
        institutionName: 'CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT',
        institutionSub: 'ESTB: 2014',
        examHeading: 'ADMISSION RESULT - 2027',
        signatures: [
            { id: 1, title: 'Committee' },
            { id: 2, title: 'VP (School)' },
            { id: 3, title: 'Principal' }
        ]
    };

    function injectAdmissionStyles() {
        if (document.getElementById('cpscl-admission-style')) return;
        const style = document.createElement('style');
        style.id = 'cpscl-admission-style';
        style.innerHTML = `
            .adm-wrapper { padding: 15px 5px; font-family: 'Plus Jakarta Sans', sans-serif; }
            .adm-header { background: #ffffff; border: 1.5px solid #e2e8f0; padding: 18px 25px; border-radius: 50px !important; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.03); }
            .adm-header h1 { font-size: 1.3rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 10px; margin: 0; }
            .adm-header h1 i { color: #2563eb; }
            .adm-badge { background: #eff6ff; color: #2563eb; font-weight: 700; font-size: 0.82rem; padding: 6px 16px; border-radius: 50px !important; border: 1px solid #bfdbfe; }
            .adm-nav-tabs { display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
            .adm-tab-btn { background: #ffffff; border: 1.5px solid #cbd5e1; color: #64748b; padding: 9px 18px; border-radius: 50px !important; font-weight: 700; font-size: 0.82rem; cursor: pointer; transition: 0.2s; display: inline-flex; align-items: center; gap: 7px; user-select: none; white-space: nowrap; }
            .adm-tab-btn:hover { border-color: #2563eb; color: #2563eb; }
            .adm-tab-btn.active { background: #2563eb !important; color: #ffffff !important; border-color: #2563eb !important; box-shadow: 0 4px 12px rgba(37,99,235,0.25); }
            .adm-tab-content { display: none; }
            .adm-tab-content.active { display: block; }
            .adm-card { background: #ffffff; border-radius: 16px; border: 1.5px solid #cbd5e1; padding: 22px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
            .adm-card-title { font-size: 1.05rem; font-weight: 800; color: #0f172a; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
            .adm-control { width: 100%; height: 42px; border: 1.5px solid #cbd5e1; border-radius: 50px !important; padding: 0 18px; font-size: 0.9rem; outline: none; background: #ffffff; color: #0f172a; transition: 0.2s; }
            .adm-control:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
            .adm-dropzone { border: 2.5px dashed #3b82f6; background: #f8fafc; border-radius: 20px; padding: 35px 20px; text-align: center; cursor: pointer; transition: 0.25s; position: relative; }
            .adm-dropzone:hover, .adm-dropzone.dragover { background: #eff6ff; border-color: #1d4ed8; transform: translateY(-1px); }
            .adm-pill { display: inline-flex; align-items: center; gap: 6px; background: #ffffff; color: #475569; border: 1.5px solid #cbd5e1; padding: 6px 16px; border-radius: 50px !important; font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
            .adm-pill:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff; }
            .adm-pill.active { background: #2563eb !important; color: #ffffff !important; border-color: #2563eb !important; box-shadow: 0 2px 8px rgba(37,99,235,0.25); }
            .adm-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .adm-table th { background: #ffffff; color: #64748b; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; padding: 12px 14px; border-bottom: 1.5px solid #eef2f5; text-align: left; }
            .adm-table tbody td { color: #334155; font-size: 0.88rem; font-weight: 500; padding: 10px 14px; border-bottom: 1px solid #eef2f5; }
            .adm-table tbody tr:hover { background-color: #f8fafc; }
            .adm-btn-submit { background: #059669 !important; color: #fff !important; border: none; height: 44px; border-radius: 50px !important; font-size: 0.9rem; font-weight: 800; cursor: pointer; transition: 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 22px; box-shadow: 0 4px 12px rgba(5,150,105,0.25); }
            .adm-btn-submit:hover { background: #047857 !important; }
        `;
        document.head.appendChild(style);
    }

    function injectAdmissionSidebar() {
        const subList = document.getElementById('trust-exam-submenu-items');
        if (!subList) {
            setTimeout(injectAdmissionSidebar, 200);
            return;
        }
        if (document.getElementById('sub-link-admission-exam')) return;
        const li = document.createElement('li');
        li.innerHTML = `
            <a class="trust-sub-link" id="sub-link-admission-exam" onclick="window.openAdmissionExamView(this)">
                <span class="trust-sub-indicator"></span>
                <span>Admission Exam</span>
            </a>
        `;
        subList.appendChild(li);
    }

    window.openAdmissionExamView = function (element) {
        document.querySelectorAll('.trust-sub-link').forEach(link => link.classList.remove('active'));
        if (element) element.classList.add('active');
        document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
        const topTitle = document.getElementById('top-title');
        if (topTitle) topTitle.innerText = "CPSCL - Admission Exam Management Suite";
        renderAdmissionUI();
    };

    async function parseAdmissionWorkbook(file) {
        await loadSheetJS();

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = window.XLSX.read(data, { type: 'array' });

                    const parsedResult = {
                        year: '2027',
                        examTitle: 'Admission Result-2027',
                        examDate: '12 Dec 2026',
                        sheets: {},
                        totalStudents: 0
                    };

                    const fnYearMatch = file.name.match(/20\d{2}/);
                    if (fnYearMatch) parsedResult.year = fnYearMatch[0];

                    workbook.SheetNames.forEach(sheetName => {
                        const ws = workbook.Sheets[sheetName];
                        if (!ws) return;

                        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                        if (!rows || rows.length < 5) return;

                        let detectedClass = '';
                        let detectedVersion = 'Bangla';
                        let headerRowIndex = -1;
                        let indexCol = -1;
                        let nameCol = -1;
                        let mobileCol = -1;
                        let serCol = -1;

                        for (let r = 0; r < Math.min(rows.length, 10); r++) {
                            const row = rows[r];
                            row.forEach(cell => {
                                const str = String(cell || '').trim();
                                if (/Class:\s*(.+)/i.test(str)) detectedClass = str.match(/Class:\s*(.+)/i)[1].trim();
                                if (/Version:\s*(.+)/i.test(str)) detectedVersion = str.match(/Version:\s*(.+)/i)[1].trim();
                                if (/Admission\s*Result\s*[-–]?\s*(20\d{2})/i.test(str)) parsedResult.year = str.match(/Admission\s*Result\s*[-–]?\s*(20\d{2})/i)[1];
                            });

                            const rStr = row.map(c => String(c).toLowerCase().trim());
                            const foundIndex = rStr.findIndex(c => c.includes('index') || c === 'roll');
                            const foundName = rStr.findIndex(c => c.includes('name'));

                            if (foundIndex !== -1 && foundName !== -1) {
                                headerRowIndex = r;
                                indexCol = foundIndex;
                                nameCol = foundName;
                                mobileCol = rStr.findIndex(c => c.includes('mobile') || c.includes('phone') || c.includes('contact'));
                                serCol = rStr.findIndex(c => c === 'ser' || c === 'sl' || c.includes('serial'));
                            }
                        }

                        if (!detectedClass) {
                            if (/nursery/i.test(sheetName)) detectedClass = 'Nursery';
                            else if (/class\s*0?(\d+)/i.test(sheetName)) detectedClass = 'Class ' + sheetName.match(/class\s*0?(\d+)/i)[1];
                            else detectedClass = sheetName.replace(/_/g, ' ');
                        }
                        if (/english/i.test(sheetName)) detectedVersion = 'English';
                        else if (/bangla/i.test(sheetName)) detectedVersion = 'Bangla';

                        if (headerRowIndex === -1 || indexCol === -1 || nameCol === -1) return;

                        const students = [];
                        for (let r = headerRowIndex + 1; r < rows.length; r++) {
                            const row = rows[r];
                            if (!row || row.length === 0) continue;

                            const idxVal = String(row[indexCol] || '').trim();
                            const nameVal = String(row[nameCol] || '').trim();
                            if (!idxVal || isNaN(Number(idxVal)) || !nameVal) continue;

                            const mobVal = (mobileCol !== -1 && row[mobileCol]) ? String(row[mobileCol]).trim() : '';
                            const serVal = (serCol !== -1 && row[serCol]) ? String(row[serCol]).trim() : (students.length + 1);

                            students.push({
                                sl: serVal,
                                indexNo: idxVal,
                                name: nameVal,
                                mobile: mobVal,
                                class: detectedClass,
                                version: detectedVersion,
                                sheetName: sheetName
                            });
                        }

                        if (students.length > 0) {
                            const sheetKey = sheetName.toLowerCase().replace(/[^a-z0-9]/g, '_');
                            parsedResult.sheets[sheetKey] = {
                                sheetName: sheetName,
                                className: detectedClass,
                                version: detectedVersion,
                                students: students
                            };
                            parsedResult.totalStudents += students.length;
                        }
                    });

                    resolve(parsedResult);
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error("File reading error"));
            reader.readAsArrayBuffer(file);
        });
    }

    async function renderAdmissionUI() {
        const mainWrapper = document.querySelector('.main-wrapper');
        if (!mainWrapper) return;

        let panel = document.getElementById('cpscl-admission-main-view');
        if (!panel) {
            panel = document.createElement('div');
            panel.className = 'view-panel active';
            panel.id = 'cpscl-admission-main-view';
            mainWrapper.appendChild(panel);
        }
        panel.classList.add('active');

        panel.innerHTML = `
            <div class="adm-wrapper">
                <div class="adm-header">
                    <h1><i class="fa-solid fa-graduation-cap"></i> Admission Exam Management Suite</h1>
                    <div class="adm-badge"><i class="fa-solid fa-shield-halved"></i> Zero-Guard Active</div>
                </div>

                <!-- 6 NAV TABS -->
                <div class="adm-nav-tabs">
                    <button type="button" class="adm-tab-btn active" id="admTabBtn1" onclick="window.switchAdmissionTab('tab1')">
                        <i class="fa-solid fa-file-excel"></i> 1. Applicant Directory
                    </button>
                    <button type="button" class="adm-tab-btn" id="admTabBtn2" onclick="window.switchAdmissionTab('tab2')">
                        <i class="fa-solid fa-user-check"></i> 2. Teacher Duty Assignment
                    </button>
                    <button type="button" class="adm-tab-btn" id="admTabBtn3" onclick="window.switchAdmissionTab('tab3')">
                        <i class="fa-solid fa-pen-to-square"></i> 3. Direct Marks Entry (Admin)
                    </button>
                    <button type="button" class="adm-tab-btn" id="admTabBtn4" onclick="window.switchAdmissionTab('tab4')">
                        <i class="fa-solid fa-square-poll-vertical"></i> 4. Merit Tabulation
                    </button>
                    <button type="button" class="adm-tab-btn" id="admTabBtn5" onclick="window.switchAdmissionTab('tab5')">
                        <i class="fa-solid fa-print"></i> 5. Result Station &amp; Notice Board
                    </button>
                    <button type="button" class="adm-tab-btn" id="admTabBtn6" onclick="window.switchAdmissionTab('tab6')">
                        <i class="fa-solid fa-signature"></i> 6. Settings &amp; Signatures
                    </button>
                    <button type="button" class="adm-tab-btn" id="admTabBtn7" onclick="window.switchAdmissionTab('tab7')">
                        <i class="fa-solid fa-lock"></i> 7. Exam &amp; Class Lock Station
                    </button>
                </div>

                <!-- TAB 1: UPLOAD & DIRECTORY -->
                <div class="adm-tab-content active" id="admTabContent1">
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <span><i class="fa-solid fa-cloud-arrow-up" style="color:#2563eb;"></i> Intelligent Multi-Sheet Workbook Ingestion</span>
                            <span id="admSessionBadge" style="font-size:0.82rem; font-weight:700; color:#2563eb; background:#eff6ff; padding:4px 14px; border-radius:50px; border:1px solid #bfdbfe;">Session: 2027</span>
                        </div>
                        <div class="adm-dropzone" id="admDropzone" onclick="document.getElementById('admExcelInput').click()">
                            <input type="file" id="admExcelInput" accept=".xlsx, .xls" style="display:none;" onchange="window.handleAdmissionFileSelect(event)">
                            <div style="font-size: 2.5rem; color: #3b82f6; margin-bottom: 10px;"><i class="fa-solid fa-file-excel"></i></div>
                            <div style="font-size: 1.1rem; font-weight: 800; color: #0f172a; margin-bottom: 6px;">Drag &amp; Drop Master Admission Workbook (.xlsx) Here</div>
                            <div style="font-size: 0.85rem; color: #64748b; font-weight: 600;">Auto-detects all class tracks, Index No, Name, Mobile &amp; Subjects</div>
                        </div>
                        <div id="admParseSummary" style="display:none; margin-top:20px; background:#eff6ff; border:1.5px solid #bfdbfe; border-radius:14px; padding:16px 20px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                                <div>
                                    <span style="font-size:1.05rem; font-weight:800; color:#1d4ed8;" id="admSummaryTitle"></span>
                                    <div style="font-size:0.85rem; color:#475569; font-weight:600; margin-top:3px;" id="admSummarySubtitle"></div>
                                </div>
                                <button type="button" class="adm-btn-submit" id="admSaveCloudBtn" onclick="window.saveAdmissionCandidatesToCloud()">
                                    <i class="fa-solid fa-floppy-disk"></i> Save Applicants to Cloud
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-users" style="color:#2563eb;"></i> Registered Admission Candidates</span>
                                <span style="font-size:0.8rem; color:#64748b; font-weight:600; margin-left:8px;" id="admCandidateCountBadge">(0 Candidates)</span>
                            </div>
                            <!-- Action Bar -->
                            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                                <button type="button" class="adm-btn-submit" onclick="window.openNewCandidateModal()" style="height:36px; padding:0 18px; font-size:0.82rem; background:#059669 !important;">
                                    <i class="fa-solid fa-user-plus"></i> + Add New Candidate
                                </button>
                                <div style="width: 230px;">
                                    <input type="text" id="admSearchInput" class="adm-control" style="height:36px; font-size:0.85rem;" placeholder="Search candidate..." oninput="window.filterAdmissionTable()">
                                </div>
                            </div>
                        </div>
                        <div style="font-size:0.78rem; color:#64748b; margin-top:-8px; margin-bottom:12px; font-weight:600;">
                            <i class="fa-solid fa-circle-info" style="color:#2563eb;"></i> <strong>Quick Action:</strong> Click on any candidate's <strong>Index No</strong> or <strong>Action</strong> button to edit details, transfer class, or delete.
                        </div>
                        <div style="margin-bottom: 14px; display: flex; gap: 8px; flex-wrap: wrap;" id="admClassPillsContainer">
                            <button type="button" class="adm-pill active" onclick="window.setAdmissionSheetFilter('all')">All Classes</button>
                        </div>
                        <div style="overflow-x: auto; border: 1.5px solid #eef2f5; border-radius: 12px;">
                            <table class="adm-table">
                                <thead>
                                    <tr>
                                        <th style="width: 70px;">SER</th>
                                        <th style="width: 130px;">INDEX NO</th>
                                        <th>CANDIDATE NAME</th>
                                        <th>MOBILE NUMBER</th>
                                        <th>CLASS &amp; TRACK</th>
                                        <th style="width: 110px; text-align:center;">ACTION</th>
                                    </tr>
                                </thead>
                                <tbody id="admStudentTableTbody">
                                    <tr><td colspan="5" style="text-align:center; padding:35px; color:#94a3b8;">No candidates loaded yet. Upload workbook above.</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- TAB 2: TEACHER ASSIGNMENT & DUTY ROSTER -->
                <div class="adm-tab-content" id="admTabContent2">
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-user-check" style="color:#2563eb;"></i> Teacher Assignment &amp; Duty Roster</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Assign designated teachers and configure full marks (Default Viva: 20, Written: 25 each)
                                </div>
                            </div>
                            <button type="button" class="adm-btn-submit" id="admSaveDutiesBtn" onclick="window.saveAdmissionDutyAssignments()">
                                <i class="fa-solid fa-cloud-arrow-up"></i> Publish Duties to Teachers
                            </button>
                        </div>

                        <!-- Dynamic Coordinator Box -->
                        <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:14px; padding:14px 18px; margin-top:14px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
                            <div>
                                <strong style="color:#0f172a; font-size:0.95rem; display:flex; align-items:center; gap:8px;">
                                    <i class="fa-solid fa-tower-broadcast" style="color:#2563eb;"></i> সার্বিক পরীক্ষা মনিটরিং ইন-চার্জ (Monitoring In-Charge)
                                </strong>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    মনোনীত শিক্ষক তাঁর শিক্ষক পোর্টাল থেকে সকল বিষয়ের খাতা ও লাইভ অগ্রগতি মনিটরিং করতে পারবেন।
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:6px; min-width:320px;">
                                <input type="text" list="adm-teachers-global-datalist" id="admCoordinatorSearch" class="adm-control" placeholder="Select Teacher by Name / ID..." style="height:38px; font-size:0.85rem;" oninput="window.onCoordinatorSearch(this)" onchange="window.onCoordinatorSearch(this)">
                                <input type="hidden" id="admCoordinatorTid" value="">
                                <button type="button" onclick="window.clearCoordinatorTeacher()" title="Clear selection" style="width:34px; height:34px; border-radius:50%; border:1px solid #cbd5e1; background:#fff; cursor:pointer; color:#94a3b8; display:flex; align-items:center; justify-content:center;">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        </div>

                        <div style="overflow-x:auto; border:1.5px solid #eef2f5; border-radius:12px;">
                            <table class="adm-table">
                                <thead>
                                    <tr>
                                        <th>CLASS &amp; TRACK</th>
                                        <th style="width:120px; text-align:center;">APPLICANTS</th>
                                        <th>SUBJECTS &amp; FULL MARKS</th>
                                        <th style="min-width:280px;">ASSIGNED TEACHER (SEARCH BY NAME/ID)</th>
                                        <th style="width:120px; text-align:center;">STATUS</th>
                                    </tr>
                                </thead>
                                <tbody id="admDutyTableTbody">
                                    <tr><td colspan="5" style="text-align:center; padding:30px; color:#94a3b8;">Upload workbook in Tab 1 first.</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- TAB 3: DIRECT MARKS ENTRY & LIVE OVERRIDE (SUPER ADMIN - ZERO GUARD) -->
                <div class="adm-tab-content" id="admTabContent3">
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-pen-to-square" style="color:#2563eb;"></i> Super Admin Direct Mark Entry &amp; Live Override</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Full Super Admin power to enter or correct marks. Zero (0) is 100% protected and will never delete data.
                                </div>
                            </div>
                            <button type="button" class="adm-btn-submit" id="admSaveDirectMarksBtn" onclick="window.saveDirectAdminMarks()">
                                <i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Sync Marks to Cloud
                            </button>
                        </div>

                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px; margin-bottom:18px;">
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Select Class Track *</label>
                                <select id="admDirectClassSelect" class="adm-control" onchange="window.onDirectAdminClassChange()"></select>
                            </div>
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Search Candidate (Name / Index)</label>
                                <input type="text" id="admDirectSearchInput" class="adm-control" placeholder="Search candidate..." oninput="window.filterDirectMarksTable()">
                            </div>
                        </div>

                        <div style="overflow-x:auto; border:1.5px solid #eef2f5; border-radius:12px; -webkit-overflow-scrolling:touch;">
                            <table class="adm-table" id="admDirectMarksTable">
                                <thead id="admDirectMarksThead"></thead>
                                <tbody id="admDirectMarksTbody">
                                    <tr><td colspan="10" style="text-align:center; padding:35px; color:#94a3b8;">Select a class track above to view candidates.</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- TAB 4: MERIT TABULATION & RESULT STATION -->
                <div class="adm-tab-content" id="admTabContent4">
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-square-poll-vertical" style="color:#2563eb;"></i> Merit Tabulation &amp; Result Station</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Auto-calculated Grand Total, 80% written weightage, and class-isolated ranking
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <div style="width:240px;">
                                    <input type="text" id="admTabSearchInput" class="adm-control" style="height:38px; font-size:0.85rem;" placeholder="Search candidate..." oninput="window.filterAdmissionTabulationTable()">
                                </div>
                                <button type="button" class="adm-btn-submit" onclick="window.refreshAdmissionTabulation()" style="height:38px; padding:0 18px; font-size:0.85rem;">
                                    <i class="fa-solid fa-rotate"></i> Refresh Marks
                                </button>
                                <button type="button" class="adm-btn-submit" onclick="window.exportAdmissionTabulationToExcel()" style="height:38px; padding:0 18px; font-size:0.85rem; background:#0284c7 !important;">
                                    <i class="fa-solid fa-file-excel"></i> Export Excel
                                </button>
                            </div>
                        </div>
                        <div id="admTabulationPillsContainer" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:16px;"></div>
                        <div style="overflow-x:auto; border:1.5px solid #eef2f5; border-radius:12px; -webkit-overflow-scrolling:touch;">
                            <table class="adm-table" id="admTabulationTable">
                                <thead id="admTabulationThead"></thead>
                                <tbody id="admTabulationTbody">
                                    <tr><td colspan="10" style="text-align:center; padding:35px; color:#94a3b8;">Select a class track to view merit tabulation.</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- TAB 5: CLEAN VECTOR PRINT STATION & NOTICE BOARD (SPACIOUS FULL WIDTH) -->
                <div class="adm-tab-content" id="admTabContent5">
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-print" style="color:#2563eb;"></i> Official Notice, Print &amp; Synchronized Excel Station</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Clean vector A4 sheets and synchronized Excel files with institutional headers and signatures
                                </div>
                            </div>
                            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                                <button type="button" class="adm-btn-submit" onclick="window.exportAdmissionPrintExcel()" style="height:42px; padding:0 22px; font-size:0.88rem; background:#0284c7 !important;">
                                    <i class="fa-solid fa-file-excel"></i> Export Official Excel (.xlsx)
                                </button>
                                <button type="button" class="adm-btn-submit" onclick="window.executeAdmissionPrint()" style="height:42px; padding:0 24px; font-size:0.88rem; box-shadow:0 4px 14px rgba(5,150,105,0.3);">
                                    <i class="fa-solid fa-print"></i> Print Official Clean Vector A4 Sheet
                                </button>
                            </div>
                        </div>

                        <!-- Batch Printing & Multi-Sheet Excel Suite -->
                        <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 14px; padding: 14px 18px; margin-bottom: 16px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 10px;">
                                <div>
                                    <strong style="color: #0f172a; font-size: 0.95rem; display: flex; align-items: center; gap: 8px;">
                                        <i class="fa-solid fa-copy" style="color: #2563eb;"></i> Batch Print &amp; Multi-Sheet Excel Suite
                                    </strong>
                                    <div style="font-size: 0.78rem; color: #64748b; font-weight: 600; margin-top: 2px;">
                                        Print multiple classes in one print command (auto page-break) or export all classes into a multi-tab Excel workbook
                                    </div>
                                </div>
                                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                                    <button type="button" class="adm-pill active" onclick="window.toggleAllBatchClasses(true)">Select All</button>
                                    <button type="button" class="adm-pill" onclick="window.toggleAllBatchClasses(false)">Deselect All</button>
                                    <button type="button" class="adm-btn-submit" onclick="window.executeBatchAdmissionPrint()" style="height: 38px; padding: 0 18px; font-size: 0.82rem; background: #059669 !important;">
                                        <i class="fa-solid fa-print"></i> Batch Print Selected
                                    </button>
                                    <button type="button" class="adm-btn-submit" onclick="window.exportBatchAdmissionExcel()" style="height: 38px; padding: 0 18px; font-size: 0.82rem; background: #0284c7 !important;">
                                        <i class="fa-solid fa-file-excel"></i> Batch Excel (Multi-Sheet)
                                    </button>
                                </div>
                            </div>
                            <div id="admBatchClassCheckboxes" style="display: flex; flex-wrap: wrap; gap: 8px; padding-top: 6px;"></div>
                        </div>

                        <!-- Top Horizontal Filter Controls -->
                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:16px; margin-top:10px;">
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Select Class Track (Single Preview) *</label>
                                <select id="admPrintClassSelect" class="adm-control" onchange="window.onAdmissionPrintConfigChange()"></select>
                            </div>
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Document Format *</label>
                                <select id="admPrintTypeSelect" class="adm-control" onchange="window.onAdmissionPrintConfigChange()">
    <option value="tabulation_blank" selected>Complete Tabulation Sheet (All Subject Marks — Blank Remarks for Authority)</option>
    <option value="blank_remarks">Official Review Sheet - Summary (Blank Remarks — For Authority Review)</option>
    <option value="public_notice">Official Public Notice (Ser, Index, Candidate Name, Remarks — Qualified &amp; Waiting Only)</option>
    <option value="merit">Official Merit List (With Marks, Mobile &amp; Absents — Notice Board)</option>
    <option value="tabulation">Complete Tabulation Sheet (All Subject Marks &amp; Auto Remarks)</option>
</select>
                            </div>
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Candidate Filter</label>
                                <select id="admPrintFilterSelect" class="adm-control" onchange="window.onAdmissionPrintConfigChange()">
                                    <option value="evaluated">Evaluated Candidates Only (With Entered Marks)</option>
                                    <option value="all">All Registered Candidates (Include Pending)</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- Live Preview Card -->
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <span><i class="fa-solid fa-eye" style="color:#2563eb;"></i> Live Notice Board Tabulation Preview</span>
                        </div>
                        <div id="admPrintPreviewBox" style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:12px; padding:24px; min-height:350px; font-size:0.85rem; color:#1e293b; overflow-x:auto;">
                            <p style="text-align:center; margin-top:80px; color:#94a3b8;"><i class="fa-solid fa-file-invoice fa-2x"></i><br><br>Select a class track above to preview the official sheet.</p>
                        </div>
                    </div>
                </div>

                <!-- TAB 6: DYNAMIC SETTINGS & SIGNATURES -->
                <div class="adm-tab-content" id="admTabContent6">
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-sliders" style="color:#2563eb;"></i> Official Notice Header &amp; Signatures Configuration</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Super Admin Authority: Customize institutional headers, date, and official signatories
                                </div>
                            </div>
                            <button type="button" class="adm-btn-submit" onclick="window.saveAdmissionSettingsToCloud()">
                                <i class="fa-solid fa-cloud-arrow-up"></i> Save Settings to Cloud
                            </button>
                        </div>

                        <!-- Header Metadata -->
                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:20px;">
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Institution Official Name</label>
                                <input type="text" id="admSettingInstName" class="adm-control" value="CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT">
                            </div>
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Subtitle / Established Line</label>
                                <input type="text" id="admSettingInstSub" class="adm-control" value="ESTB: 2014">
                            </div>
                            <div>
                                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:5px;">Exam Header Heading</label>
                                <input type="text" id="admSettingExamHeading" class="adm-control" value="ADMISSION RESULT - 2027">
                            </div>
                        </div>

                        <!-- Signatures Editor -->
                        <div style="border-top:1.5px solid #f1f5f9; padding-top:16px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                                <strong style="color:#0f172a; font-size:0.95rem;"><i class="fa-solid fa-signature"></i> Official Signatories (Centered Footer)</strong>
                                <button type="button" class="adm-pill active" onclick="window.addAdmissionSignatureRow()">
                                    <i class="fa-solid fa-plus"></i> Add Signatory
                                </button>
                            </div>
                            <div id="admSignaturesListContainer" style="display:flex; flex-direction:column; gap:10px;"></div>
                        </div>
                    </div>
                </div>

                <!-- TAB 7: EXAM & CLASS-WISE LOCK STATION -->
                <div class="adm-tab-content" id="admTabContent7">
                    <!-- Master Exam Lock Card -->
                    <div class="adm-card" style="border: 2px solid #cbd5e1; background:#ffffff;">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-shield-halved" style="color:#dc2626;"></i> Master Exam Lock Control</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Emergency / Finalize: Lock or unlock the entire admission evaluation in one click
                                </div>
                            </div>
                            <div id="admMasterLockBtnContainer"></div>
                        </div>
                        <div id="admMasterLockStatusBanner" style="padding:14px 18px; border-radius:12px; font-weight:700; font-size:0.9rem; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;"></div>
                    </div>

                    <!-- Class-Wise Granular Lock Roster -->
                    <div class="adm-card">
                        <div class="adm-card-title">
                            <div>
                                <span><i class="fa-solid fa-layer-group" style="color:#2563eb;"></i> Class-Wise Independent Lock Station</span>
                                <div style="font-size:0.8rem; color:#64748b; font-weight:600; margin-top:3px;">
                                    Granular Security: Freeze finished classes to protect finalized marks while leaving active classes open
                                </div>
                            </div>
                            <button type="button" class="adm-pill active" onclick="window.renderAdmissionLockView()">
                                <i class="fa-solid fa-rotate"></i> Refresh Status
                            </button>
                        </div>
                        <div style="overflow-x:auto; border:1.5px solid #eef2f5; border-radius:12px;">
                            <table class="adm-table">
                                <thead>
                                    <tr>
                                        <th>CLASS &amp; TRACK</th>
                                        <th style="width:110px; text-align:center;">APPLICANTS</th>
                                        <th style="width:150px; text-align:center;">CURRENT STATUS</th>
                                        <th style="min-width:200px; text-align:center;">LOCK / UNLOCK ACTION</th>
                                    </tr>
                                </thead>
                                <tbody id="admClassLockTableTbody">
                                    <tr><td colspan="4" style="text-align:center; padding:30px; color:#94a3b8;">Loading classes...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

            </div>
        `;

        setupDropzone();
        await loadExistingCloudCandidates();
        await loadAdmissionSettings();
    }

    function setupDropzone() {
        const dropzone = document.getElementById('admDropzone');
        if (!dropzone) return;

        ['dragenter', 'dragover'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('dragover');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('dragover');
            }, false);
        });

        dropzone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files && files.length > 0) processAdmissionFile(files[0]);
        });
    }

    window.handleAdmissionFileSelect = function (e) {
        const files = e.target.files;
        if (files && files.length > 0) processAdmissionFile(files[0]);
    };

    async function processAdmissionFile(file) {
        showToast("Reading workbook, please wait...", "info");

        try {
            const result = await parseAdmissionWorkbook(file);
            let newlyAddedCount = 0;
            const existingSheets = admissionData.sheets || {};

            Object.keys(result.sheets).forEach(shKey => {
                const newSheet = result.sheets[shKey];
                if (!existingSheets[shKey]) {
                    existingSheets[shKey] = newSheet;
                    newlyAddedCount += (newSheet.students || []).length;
                } else {
                    const currentList = existingSheets[shKey].students || [];
                    const existingIndexSet = new Set(currentList.map(s => String(s.indexNo).trim()));

                    (newSheet.students || []).forEach(newStudent => {
                        const idx = String(newStudent.indexNo).trim();
                        if (!existingIndexSet.has(idx)) {
                            newStudent.sl = currentList.length + 1;
                            currentList.push(newStudent);
                            existingIndexSet.add(idx);
                            newlyAddedCount++;
                        }
                    });
                    existingSheets[shKey].students = currentList;
                }
            });

            admissionData.sheets = existingSheets;
            admissionData.year = result.year || admissionData.year;
            admissionData.examTitle = result.examTitle || admissionData.examTitle;

            let total = 0;
            Object.values(existingSheets).forEach(sh => {
                total += (sh.students || []).length;
            });
            admissionData.totalStudents = total;

            document.getElementById('admSessionBadge').innerText = `Session: ${admissionData.year}`;
            const summaryBox = document.getElementById('admParseSummary');
            summaryBox.style.display = 'block';

            const sheetCount = Object.keys(admissionData.sheets).length;
            document.getElementById('admSummaryTitle').innerHTML = `<i class="fa-solid fa-circle-check" style="color:#059669;"></i> ${file.name} Parsed &amp; Merged!`;
            document.getElementById('admSummarySubtitle').innerText = `Found ${newlyAddedCount} new candidate(s). Total ${admissionData.totalStudents} candidates secured across ${sheetCount} classes.`;

            renderClassPills();
            renderAdmissionTable();
            showToast(`Safe Merge Complete! Added ${newlyAddedCount} new candidates. Total: ${admissionData.totalStudents}`, "success");

        } catch (err) {
            showToast("Failed to parse workbook: " + err.message, "error");
            console.error(err);
        }
    }

    function renderClassPills() {
        const container = document.getElementById('admClassPillsContainer');
        if (!container) return;

        let html = `<button type="button" class="adm-pill ${activeSheetFilter === 'all' ? 'active' : ''}" onclick="window.setAdmissionSheetFilter('all')">All Classes (${admissionData.totalStudents})</button>`;

        Object.keys(admissionData.sheets).forEach(k => {
            const sh = admissionData.sheets[k];
            const isActive = activeSheetFilter === k;
            html += `<button type="button" class="adm-pill ${isActive ? 'active' : ''}" onclick="window.setAdmissionSheetFilter('${k}')">${sh.className} - ${sh.version} (${sh.students.length})</button>`;
        });

        container.innerHTML = html;
    }

    window.setAdmissionSheetFilter = function (key) {
        activeSheetFilter = key;
        renderClassPills();
        renderAdmissionTable();
    };

    window.filterAdmissionTable = function () {
        renderAdmissionTable();
    };

    function renderAdmissionTable() {
        const tbody = document.getElementById('admStudentTableTbody');
        const badge = document.getElementById('admCandidateCountBadge');
        if (!tbody) return;

        let list = [];
        const sheets = admissionData.sheets || {};
        if (activeSheetFilter === 'all') {
            Object.keys(sheets).forEach(shKey => {
                const sh = sheets[shKey];
                (sh.students || []).forEach(st => {
                    list.push({ ...st, sheetKey: shKey });
                });
            });
        } else if (sheets[activeSheetFilter]) {
            const sh = sheets[activeSheetFilter];
            list = (sh.students || []).map(st => ({ ...st, sheetKey: activeSheetFilter }));
        }

        const q = (document.getElementById('admSearchInput')?.value || '').trim().toLowerCase();
        if (q) {
            list = list.filter(st => st.name.toLowerCase().includes(q) || String(st.indexNo).includes(q) || String(st.mobile).includes(q));
        }

        if (badge) badge.innerText = `(${list.length} Candidates)`;

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:25px; color:#94a3b8;">No candidates found matching criteria.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map(st => `
            <tr>
                <td><strong>${st.sl}</strong></td>
                <td>
                    <span onclick="window.openAdmissionCandidateModal('${st.sheetKey}', '${st.indexNo}')" title="Click to Edit / Change Class" style="font-weight:700; color:#2563eb; background:#eff6ff; padding:3px 12px; border-radius:50px; border:1px solid #bfdbfe; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
                        <i class="fa-solid fa-pen-to-square" style="font-size:0.75rem;"></i> ${st.indexNo}
                    </span>
                </td>
                <td><strong style="color:#0f172a; cursor:pointer;" onclick="window.openAdmissionCandidateModal('${st.sheetKey}', '${st.indexNo}')">${st.name}</strong></td>
                <td><span style="color:#475569; font-weight:600;">${st.mobile || '—'}</span></td>
                <td><span style="background:#f1f5f9; color:#334155; font-size:0.78rem; font-weight:700; padding:3px 10px; border-radius:50px; border:1px solid #cbd5e1;">${st.class} (${st.version})</span></td>
                <td style="text-align:center;">
                    <button type="button" onclick="window.openAdmissionCandidateModal('${st.sheetKey}', '${st.indexNo}')" class="adm-pill" style="padding:4px 12px; font-size:0.75rem; background:#fff;">
                        <i class="fa-solid fa-pen"></i> Edit
                    </button>
                </td>
            </tr>
        `).join('');
    }

    // ========================================================
    // CANDIDATE EDIT, CLASS TRANSFER & DELETE MODAL SYSTEM
    // ========================================================
    window.closeCandidateModal = function() {
        const modal = document.getElementById('admCandidateActionModal');
        if (modal) modal.remove();
    };

    window.openAdmissionCandidateModal = function(sheetKey, indexNo) {
        window.closeCandidateModal();

        const sh = (admissionData.sheets || {})[sheetKey];
        if (!sh) return;
        const student = (sh.students || []).find(s => String(s.indexNo || s.id || s.roll || '').trim() === String(indexNo).trim());
        if (!student) return;

        // গ্লোবাল ভ্যারিয়েবলে কারেন্ট এডিট ব্যাকআপ রাখা
        window._curEditSheetKey = sheetKey;
        window._curEditOrigIndex = String(student.indexNo || student.roll || student.id || '').trim();

        const curIndex = String(student.indexNo || student.roll || student.id || student.student_id || '').trim();
        const curName = String(student.name || student.studentName || student.student_name || student.candidateName || student.Name || '').trim();
        const curMobile = String(student.mobile || student.phone || student.contact || '').trim();

        const allSheets = admissionData.sheets || {};
        const classOptions = Object.keys(allSheets).map(k => {
            const s = allSheets[k];
            const isSel = k === sheetKey ? 'selected' : '';
            return `<option value="${k}" ${isSel}>${s.className} (${s.version})</option>`;
        }).join('');

        const modal = document.createElement('div');
        modal.id = 'admCandidateActionModal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.6); backdrop-filter:blur(3px); z-index:99999; display:flex; align-items:center; justify-content:center; padding:15px;';
        modal.onclick = (e) => { if (e.target === modal) window.closeCandidateModal(); };

        modal.innerHTML = `
            <div style="background:#ffffff; border-radius:20px; width:100%; max-width:480px; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.2);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1.5px solid #f1f5f9; padding-bottom:10px;">
                    <div style="font-size:1.1rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-user-pen" style="color:#2563eb;"></i> Candidate Profile &amp; Transfer
                    </div>
                    <button type="button" onclick="window.closeCandidateModal()" style="border:none; background:#f1f5f9; width:32px; height:32px; border-radius:50%; cursor:pointer; color:#64748b;">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div style="margin-bottom:14px;">
                    <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Class &amp; Track (Change here to transfer class) *</label>
                    <select id="modalTargetSheetKey" class="adm-control" style="font-weight:700;">
                        ${classOptions}
                    </select>
                </div>

                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:14px;">
                    <div>
                        <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Index No / Roll *</label>
                        <input type="text" id="modalIndexNo" class="adm-control" placeholder="Roll No">
                    </div>
                    <div>
                        <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Mobile Number</label>
                        <input type="text" id="modalMobile" class="adm-control" placeholder="Mobile">
                    </div>
                </div>

                <div style="margin-bottom:20px;">
                    <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Candidate Full Name *</label>
                    <input type="text" id="modalName" class="adm-control" placeholder="Full Name">
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; border-top:1.5px solid #f1f5f9; padding-top:16px;">
                    <button type="button" onclick="window.deleteAdmissionCandidate()" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:50px; padding:9px 18px; font-weight:800; font-size:0.85rem; cursor:pointer;">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                    <div style="display:flex; gap:8px;">
                        <button type="button" onclick="window.closeCandidateModal()" class="adm-pill">Cancel</button>
                        <button type="button" onclick="window.saveCandidateModalChanges()" class="adm-btn-submit" style="height:40px; padding:0 20px;">
                            <i class="fa-solid fa-floppy-disk"></i> Save Changes
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // নিরাপদ DOM সরাসরি ভ্যালু সেট (কোনো বিশেষ চিহ্নে কাটবে না)
        const inpIdx = document.getElementById('modalIndexNo');
        const inpNm = document.getElementById('modalName');
        const inpMob = document.getElementById('modalMobile');
        if (inpIdx) inpIdx.value = curIndex;
        if (inpNm) inpNm.value = curName;
        if (inpMob) inpMob.value = curMobile;
    };

    window.saveCandidateModalChanges = async function() {
        const currentSheetKey = window._curEditSheetKey;
        const origIndexNo = window._curEditOrigIndex;

        const targetSheetKey = document.getElementById('modalTargetSheetKey').value;
        const newIndex = document.getElementById('modalIndexNo').value.trim();
        const newName = document.getElementById('modalName').value.trim();
        const newMobile = document.getElementById('modalMobile').value.trim();

        if (!newIndex || !newName) {
            showToast("Index No and Name cannot be empty!", "error");
            return;
        }

        const sheets = admissionData.sheets || {};
        const srcSheet = sheets[currentSheetKey];
        if (!srcSheet) return;

        const stuIdx = (srcSheet.students || []).findIndex(s => String(s.indexNo || s.id || s.roll || '').trim() === String(origIndexNo).trim());
        if (stuIdx === -1) {
            showToast("Candidate not found in current class!", "error");
            return;
        }

        const student = srcSheet.students[stuIdx];

        // শ্রেণি পরিবর্তন (Transfer to Another Class)
        if (targetSheetKey !== currentSheetKey) {
            const destSheet = sheets[targetSheetKey];
            if (!destSheet) return;

            // আগের শ্রেণি থেকে মুছে ফেলা
            srcSheet.students.splice(stuIdx, 1);
            srcSheet.students.forEach((s, i) => s.sl = i + 1);

            // নতুন শ্রেণিতে স্থানান্তর
            student.indexNo = newIndex;
            student.name = newName;
            student.mobile = newMobile;
            student.class = destSheet.className;
            student.version = destSheet.version;
            student.sheetName = destSheet.sheetName;
            student.sl = (destSheet.students || []).length + 1;

            if (!destSheet.students) destSheet.students = [];
            destSheet.students.push(student);
            showToast(`Moved ${newName} to ${destSheet.className} successfully!`, "success");
        } else {
            // একই ক্লাসের তথ্য আপডেট
            student.indexNo = newIndex;
            student.name = newName;
            student.mobile = newMobile;
            showToast("Candidate information updated!", "success");
        }

        let total = 0;
        Object.values(sheets).forEach(sh => { total += (sh.students || []).length; });
        admissionData.totalStudents = total;

        window.closeCandidateModal();
        renderClassPills();
        renderAdmissionTable();

        const year = admissionData.year || '2027';
        await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_candidates/${year}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(admissionData.sheets)
        }).catch(() => {});
    };

    window.deleteAdmissionCandidate = async function() {
        const currentSheetKey = window._curEditSheetKey;
        const origIndexNo = window._curEditOrigIndex;

        const sh = (admissionData.sheets || {})[currentSheetKey];
        if (!sh) return;
        const student = (sh.students || []).find(s => String(s.indexNo || s.id || s.roll || '').trim() === String(origIndexNo).trim());
        if (!student) return;

        if (!confirm(`Are you sure you want to permanently delete candidate "${student.name}" (Roll: ${student.indexNo})?`)) {
            return;
        }

        const stuIdx = sh.students.findIndex(s => String(s.indexNo || s.id || s.roll || '').trim() === String(origIndexNo).trim());
        if (stuIdx !== -1) {
            sh.students.splice(stuIdx, 1);
            sh.students.forEach((s, i) => s.sl = i + 1);
        }

        let total = 0;
        Object.values(admissionData.sheets || {}).forEach(s => { total += (s.students || []).length; });
        admissionData.totalStudents = total;

        window.closeCandidateModal();
        renderClassPills();
        renderAdmissionTable();
        showToast("Candidate deleted successfully!", "error");

        const year = admissionData.year || '2027';
        await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_candidates/${year}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(admissionData.sheets)
        }).catch(() => {});
    };

    // + ADD NEW CANDIDATE MODAL SYSTEM
    // ========================================================
    window.openNewCandidateModal = function() {
        window.closeCandidateModal();

        const allSheets = admissionData.sheets || {};
        const sheetKeys = Object.keys(allSheets);
        if (sheetKeys.length === 0) {
            showToast("Please upload class workbook first!", "error");
            return;
        }

        const classOptions = sheetKeys.map(k => {
            const s = allSheets[k];
            return `<option value="${k}">${s.className} (${s.version})</option>`;
        }).join('');

        const modal = document.createElement('div');
        modal.id = 'admCandidateActionModal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.6); backdrop-filter:blur(3px); z-index:99999; display:flex; align-items:center; justify-content:center; padding:15px;';
        modal.onclick = (e) => { if (e.target === modal) window.closeCandidateModal(); };

        modal.innerHTML = `
            <div style="background:#ffffff; border-radius:20px; width:100%; max-width:480px; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.2);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1.5px solid #f1f5f9; padding-bottom:10px;">
                    <div style="font-size:1.1rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-user-plus" style="color:#059669;"></i> Add New Candidate Directly
                    </div>
                    <button type="button" onclick="window.closeCandidateModal()" style="border:none; background:#f1f5f9; width:32px; height:32px; border-radius:50%; cursor:pointer; color:#64748b;">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div style="margin-bottom:14px;">
                    <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Target Class &amp; Track *</label>
                    <select id="modalNewTargetSheetKey" class="adm-control" style="font-weight:700;">
                        ${classOptions}
                    </select>
                </div>

                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:14px;">
                    <div>
                        <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Index No / Roll *</label>
                        <input type="text" id="modalNewIndexNo" class="adm-control" placeholder="e.g. 105">
                    </div>
                    <div>
                        <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Mobile Number</label>
                        <input type="text" id="modalNewMobile" class="adm-control" placeholder="01XXXXXXXXX">
                    </div>
                </div>

                <div style="margin-bottom:20px;">
                    <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Candidate Full Name *</label>
                    <input type="text" id="modalNewName" class="adm-control" placeholder="Enter full name">
                </div>

                <div style="display:flex; justify-content:flex-end; gap:8px; border-top:1.5px solid #f1f5f9; padding-top:16px;">
                    <button type="button" onclick="window.closeCandidateModal()" class="adm-pill">Cancel</button>
                    <button type="button" onclick="window.submitNewCandidate()" class="adm-btn-submit" style="height:40px; padding:0 22px;">
                        <i class="fa-solid fa-check"></i> Add Candidate to Cloud
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    };

    window.submitNewCandidate = async function() {
        const targetSheetKey = document.getElementById('modalNewTargetSheetKey').value;
        const newIndex = document.getElementById('modalNewIndexNo').value.trim();
        const newName = document.getElementById('modalNewName').value.trim();
        const newMobile = document.getElementById('modalNewMobile').value.trim();

        if (!newIndex || !newName) {
            showToast("Index No and Name are required!", "error");
            return;
        }

        const sheets = admissionData.sheets || {};
        const destSheet = sheets[targetSheetKey];
        if (!destSheet) return;

        if (!destSheet.students) destSheet.students = [];

        // ডুপ্লিকেট রোল চেক
        const exists = destSheet.students.some(s => String(s.indexNo).trim() === newIndex);
        if (exists) {
            showToast(`Candidate with Roll ${newIndex} already exists in ${destSheet.className}!`, "error");
            return;
        }

        const newStudent = {
            sl: destSheet.students.length + 1,
            indexNo: newIndex,
            name: newName,
            mobile: newMobile,
            class: destSheet.className,
            version: destSheet.version,
            sheetName: destSheet.sheetName
        };

        destSheet.students.push(newStudent);

        let total = 0;
        Object.values(sheets).forEach(sh => { total += (sh.students || []).length; });
        admissionData.totalStudents = total;

        window.closeCandidateModal();
        renderClassPills();
        renderAdmissionTable();
        showToast(`Added ${newName} to ${destSheet.className} successfully!`, "success");

        const year = admissionData.year || '2027';
        await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_candidates/${year}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(admissionData.sheets)
        }).catch(() => {});
    };

    window.saveAdmissionCandidatesToCloud = async function () {
        const btn = document.getElementById('admSaveCloudBtn');
        if (!admissionData.totalStudents || admissionData.totalStudents === 0) {
            showToast("No candidates available to save!", "error");
            return;
        }

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Saving to Cloud...`;

        try {
            const year = admissionData.year || '2027';
            const examMeta = {
                year: year,
                examTitle: admissionData.examTitle || `Admission Result-${year}`,
                totalStudents: admissionData.totalStudents,
                updatedAt: new Date().toISOString()
            };

            await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_exams/${year}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(examMeta)
            });

            await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_candidates/${year}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(admissionData.sheets)
            });

            showToast(`Success! ${admissionData.totalStudents} candidates saved securely to Firebase Cloud.`, "success");

        } catch (err) {
            showToast("Cloud sync failed: " + err.message, "error");
        } finally {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Save Applicants to Cloud`;
        }
    };

    async function loadExistingCloudCandidates() {
        try {
            const year = admissionData.year || '2027';
            const res = await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_candidates/${year}.json`);
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data === 'object') {
                    admissionData.sheets = data;
                    let total = 0;
                    Object.values(data).forEach(sh => {
                        total += (sh.students || []).length;
                    });
                    admissionData.totalStudents = total;

                    if (total > 0) {
                        const summaryBox = document.getElementById('admParseSummary');
                        if (summaryBox) {
                            summaryBox.style.display = 'block';
                            document.getElementById('admSummaryTitle').innerHTML = `<i class="fa-solid fa-cloud-check" style="color:#059669;"></i> Active Cloud Roster Loaded`;
                            document.getElementById('admSummarySubtitle').innerText = `${total} candidates currently registered across ${Object.keys(data).length} class tracks.`;
                        }
                        renderClassPills();
                        renderAdmissionTable();
                    }
                }
            }
        } catch (e) {
            console.warn("Existing candidates fetch note:", e);
        }
    }

    // TAB 2 ENGINE
    let admTeacherCache = [];
    let admDutyAssignments = {};

    async function loadAdmissionTeachers() {
        if (admTeacherCache.length > 0) return admTeacherCache;
        try {
            const ts = Date.now();
            const [res1, res2] = await Promise.all([
                fetch(`${FIREBASE_BASE_URL}/cpscl_teachers.json?t=${ts}`).catch(() => null),
                fetch(`${FIREBASE_BASE_URL}/teachers.json?t=${ts}`).catch(() => null)
            ]);
            const tMap = new Map();
            const process = (raw) => {
                if (!raw) return;
                const list = Array.isArray(raw) ? raw : Object.values(raw);
                list.forEach(t => {
                    if (!t || t.status === 'Inactive') return;
                    const tid = String(t.emp_id || t.empId || t.id || t.teacher_id || '').trim();
                    const name = String(t.name || t.teacher_name || t.Name || '').trim();
                    const mobile = String(t.mobile || t.phone || t.contact || '').trim();
                    if (tid && name && !tMap.has(tid)) {
                        tMap.set(tid, { tid, name, mobile });
                    }
                });
            };
            if (res1 && res1.ok) process(await res1.json());
            if (res2 && res2.ok) process(await res2.json());
            admTeacherCache = Array.from(tMap.values()).sort((a,b) => a.name.localeCompare(b.name));
        } catch (e) {
            console.warn("Error fetching teachers:", e);
        }
        return admTeacherCache;
    }

    async function renderAdmissionDutyTable() {
        const tbody = document.getElementById('admDutyTableTbody');
        if (!tbody) return;

        const sheets = admissionData.sheets || {};
        const sheetKeys = Object.keys(sheets);

        if (sheetKeys.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:#94a3b8;">No class sheets found. Ingest workbook in Tab 1 first.</td></tr>`;
            return;
        }

        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:25px; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Loading teachers and assigned duties...</td></tr>`;

        const teachers = await loadAdmissionTeachers();
        await loadExistingAdmissionDuties();



                // লোড করা ডিউটি থেকে সরাসরি ইন-চার্জ বের করে বসানো
        const savedCoord = (admDutyAssignments && admDutyAssignments._coordinator) ? admDutyAssignments._coordinator : null;
        const cInp = document.getElementById('admCoordinatorSearch');
        const cHid = document.getElementById('admCoordinatorTid');

        if (savedCoord && savedCoord.teacherId && cInp && cHid) {
            const cTeacher = teachers.find(t => t.tid === savedCoord.teacherId);
            cInp.value = cTeacher ? `${cTeacher.name} (${cTeacher.tid})` : `${savedCoord.teacherName} (${savedCoord.teacherId})`;
            cHid.value = savedCoord.teacherId;
        }

        window.onCoordinatorSearch = function(inputEl) {
            const val = inputEl.value.trim();
            const hiddenIdEl = document.getElementById('admCoordinatorTid');
            if (!hiddenIdEl) return;
            const teachers = admTeacherCache || [];
            let matched = teachers.find(t => `${t.name} (${t.tid})`.toLowerCase() === val.toLowerCase() || t.tid.toLowerCase() === val.toLowerCase() || t.name.toLowerCase() === val.toLowerCase());
            if (!matched && val.includes('(') && val.includes(')')) {
                const idInside = val.match(/\(([^)]+)\)/);
                if (idInside) {
                    const parsedId = idInside[1].trim();
                    matched = teachers.find(t => t.tid.toLowerCase() === parsedId.toLowerCase());
                }
            }
            if (matched) {
                hiddenIdEl.value = matched.tid;
                inputEl.value = `${matched.name} (${matched.tid})`;
            } else if (!val) {
                hiddenIdEl.value = '';
            }
        };

        window.clearCoordinatorTeacher = function() {
            const cInp = document.getElementById('admCoordinatorSearch');
            const cHid = document.getElementById('admCoordinatorTid');
            if (cInp) cInp.value = '';
            if (cHid) cHid.value = '';
            if (admDutyAssignments) delete admDutyAssignments._coordinator;
        };

        let datalistEl = document.getElementById('adm-teachers-global-datalist');
        if (!datalistEl) {
            datalistEl = document.createElement('datalist');
            datalistEl.id = 'adm-teachers-global-datalist';
            document.body.appendChild(datalistEl);
        }
        datalistEl.innerHTML = teachers.map(t => `<option value="${t.name} (${t.tid})"></option>`).join('');

        tbody.innerHTML = sheetKeys.map(k => {
            const sh = sheets[k];
            const currentDuty = admDutyAssignments[k] || {};
            const assignedId = currentDuty.teacherId || '';
            const assignedTeacher = teachers.find(t => t.tid === assignedId);
            const initialSearchVal = assignedTeacher ? `${assignedTeacher.name} (${assignedTeacher.tid})` : (currentDuty.teacherName ? `${currentDuty.teacherName} (${assignedId})` : '');
            const count = (sh.students || []).length;

            const subList = getSubjectsForClass(sh.className, sh.version);

            const subHtml = subList.map(s => {
                const defMark = s.toLowerCase() === 'viva' ? 20 : 25;
                let savedMark = (currentDuty.marksConfig && currentDuty.marksConfig[s]);
                if (!savedMark || (s.toLowerCase() !== 'viva' && savedMark === 20)) {
                    savedMark = defMark;
                }
                return `
                    <div style="display:inline-flex; align-items:center; background:#f1f5f9; border:1.5px solid #cbd5e1; border-radius:50px; padding:3px 10px; margin:2px;">
                        <span style="font-weight:700; color:#334155; font-size:0.75rem; margin-right:5px;">${s}:</span>
                        <input type="number" class="adm-sub-mark" data-sheet="${k}" data-subject="${s}" value="${savedMark}" min="1" max="100" style="width:42px; height:24px; text-align:center; border:1px solid #94a3b8; border-radius:6px; font-weight:800; font-size:0.75rem; background:#fff; outline:none;">
                    </div>
                `;
            }).join(' ');

            const isAssigned = Boolean(assignedId);
            const statusBadge = isAssigned
                ? `<span style="background:#dcfce7; color:#15803d; font-weight:800; font-size:0.76rem; padding:4px 12px; border-radius:50px; border:1px solid #bbf7d0;">Assigned</span>`
                : `<span style="background:#fef2f2; color:#dc2626; font-weight:800; font-size:0.76rem; padding:4px 12px; border-radius:50px; border:1px solid #fca5a5;">Unassigned</span>`;

            return `
                <tr>
                    <td>
                        <strong style="color:#0f172a; font-size:0.92rem;">${sh.className}</strong><br>
                        <span style="font-size:0.78rem; color:#64748b; font-weight:700;">Track: ${sh.version} (${sh.sheetName})</span>
                    </td>
                    <td style="text-align:center;">
                        <span style="font-weight:800; color:#2563eb; background:#eff6ff; padding:3px 12px; border-radius:50px; border:1px solid #bfdbfe;">${count}</span>
                    </td>
                    <td>
                        <div style="display:flex; flex-wrap:wrap; gap:4px; align-items:center;">
                            ${subHtml}
                        </div>
                    </td>
                    <td>
                        <div style="display:flex; align-items:center; gap:6px;">
                            <input type="text" list="adm-teachers-global-datalist" class="adm-control adm-duty-search" data-sheet="${k}" placeholder="Type Name or ID to search..." value="${initialSearchVal}" style="height:38px; font-size:0.85rem;" oninput="window.onDutyTeacherSearch(this, '${k}')" onchange="window.onDutyTeacherSearch(this, '${k}')">
                            <input type="hidden" id="duty-tid-${k}" value="${assignedId}">
                            <button type="button" onclick="window.clearDutyTeacher('${k}')" title="Clear selection" style="width:34px; height:34px; border-radius:50%; border:1px solid #cbd5e1; background:#fff; cursor:pointer; color:#94a3b8; display:flex; align-items:center; justify-content:center;">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </td>
                    <td style="text-align:center;" id="duty-status-${k}">${statusBadge}</td>
                </tr>
            `;
        }).join('');
    }

    window.onDutyTeacherSearch = function(inputEl, sheetKey) {
        const val = inputEl.value.trim();
        const hiddenIdEl = document.getElementById(`duty-tid-${sheetKey}`);
        const statusEl = document.getElementById(`duty-status-${sheetKey}`);
        if (!hiddenIdEl || !statusEl) return;

        const teachers = admTeacherCache || [];
        const matched = teachers.find(t => `${t.name} (${t.tid})`.toLowerCase() === val.toLowerCase() || t.tid.toLowerCase() === val.toLowerCase() || t.name.toLowerCase() === val.toLowerCase());

        if (matched) {
            hiddenIdEl.value = matched.tid;
            statusEl.innerHTML = `<span style="background:#fef3c7; color:#b45309; font-weight:800; font-size:0.76rem; padding:4px 12px; border-radius:50px; border:1px solid #fde68a;">Pending Save</span>`;
        } else if (!val) {
            hiddenIdEl.value = '';
            statusEl.innerHTML = `<span style="background:#fef2f2; color:#dc2626; font-weight:800; font-size:0.76rem; padding:4px 12px; border-radius:50px; border:1px solid #fca5a5;">Unassigned</span>`;
        }
    };

    window.clearDutyTeacher = function(sheetKey) {
        const searchInput = document.querySelector(`.adm-duty-search[data-sheet="${sheetKey}"]`);
        const hiddenIdEl = document.getElementById(`duty-tid-${sheetKey}`);
        const statusEl = document.getElementById(`duty-status-${sheetKey}`);
        if (searchInput) searchInput.value = '';
        if (hiddenIdEl) hiddenIdEl.value = '';
        if (statusEl) statusEl.innerHTML = `<span style="background:#fef2f2; color:#dc2626; font-weight:800; font-size:0.76rem; padding:4px 12px; border-radius:50px; border:1px solid #fca5a5;">Unassigned</span>`;
    };

    window.saveAdmissionDutyAssignments = async function () {
        const btn = document.getElementById('admSaveDutiesBtn');
        const year = admissionData.year || '2027';
        const examId = `ADMISSION_${year}`;
        const dutyPayload = {};
        const examTeacherAssignments = {};
        const teachers = admTeacherCache || [];

        const sheets = admissionData.sheets || {};
        Object.keys(sheets).forEach(sheetKey => {
            const hiddenIdEl = document.getElementById(`duty-tid-${sheetKey}`);
            const tid = hiddenIdEl ? hiddenIdEl.value.trim() : '';

            if (tid) {
                const sh = sheets[sheetKey] || {};
                const teacherObj = teachers.find(t => t.tid === tid) || {};
                const tName = teacherObj.name || '';
                const tMob = teacherObj.mobile || '';

                const subList = getSubjectsForClass(sh.className, sh.version);

                const marksConfig = {};
                subList.forEach(sub => {
                    const markInp = document.querySelector(`.adm-sub-mark[data-sheet="${sheetKey}"][data-subject="${sub}"]`);
                    const val = markInp ? parseInt(markInp.value) : null;
                    const def = sub.toLowerCase() === 'viva' ? 20 : 25;
                    marksConfig[sub] = (val && !isNaN(val) && val > 0) ? val : def;
                });

                dutyPayload[sheetKey] = {
                    sheetKey,
                    sheetName: sh.sheetName || sheetKey,
                    className: sh.className || sheetKey,
                    version: sh.version || 'Bangla',
                    teacherId: tid,
                    teacherName: tName,
                    teacherMobile: tMob,
                    subjects: subList,
                    marksConfig: marksConfig,
                    assignedAt: new Date().toISOString()
                };

                subList.forEach(sub => {
                    const safeKey = sub.toLowerCase().replace(/[^a-z0-9]/g, '_');
                    const dutyKey = `${sheetKey}_${safeKey}`;
                    const subFullMark = marksConfig[sub] || 20;

                    examTeacherAssignments[dutyKey] = {
                        id: dutyKey,
                        dutyKey: dutyKey,
                        markKey: `${sheetKey}_${safeKey}`,
                        examId: examId,
                        subject: sub,
                        fullMark: subFullMark,
                        group: `${sh.className} (${sh.version})`,
                        sheetKey: sheetKey,
                        teacherId: tid,
                        teacherName: tName,
                        teacherMobile: tMob,
                        isAdmission: true,
                        assignedAt: new Date().toISOString()
                    };
                });
            }
        });

        if (Object.keys(dutyPayload).length === 0) {
            showToast("Please assign at least one teacher before publishing!", "error");
            return;
        }

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Publishing to Cloud...`;

        try {
                        // Save Coordinator directly inside the authorized assignments payload
            let coordTid = document.getElementById('admCoordinatorTid')?.value.trim();
            const coordInpVal = document.getElementById('admCoordinatorSearch')?.value.trim() || '';

            if (!coordTid && coordInpVal.includes('(')) {
                const idMatch = coordInpVal.match(/\(([^)]+)\)/);
                if (idMatch) coordTid = idMatch[1].trim();
            }
            if (!coordTid && coordInpVal) {
                const matched = (admTeacherCache || []).find(t => t.name.toLowerCase() === coordInpVal.toLowerCase() || t.tid.toLowerCase() === coordInpVal.toLowerCase());
                if (matched) coordTid = matched.tid;
            }

            const coordTeacher = (admTeacherCache || []).find(t => t.tid === coordTid);
            const coordPayload = coordTid ? {
                teacherId: coordTid,
                teacherName: coordTeacher?.name || (coordInpVal ? coordInpVal.replace(/\([^)]*\)/, '').trim() : ''),
                teacherMobile: coordTeacher?.mobile || '',
                assignedAt: new Date().toISOString()
            } : null;

            if (coordPayload) {
                dutyPayload['_coordinator'] = coordPayload;
                examTeacherAssignments['_coordinator'] = coordPayload;
            }

            await fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dutyPayload)
            });

            // Save Designated Monitoring In-Charge directly to admission_coordinator
            if (coordPayload) {
                await fetch(`${FIREBASE_BASE_URL}/admission_coordinator/${year}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(coordPayload)
                }).catch(() => {});
            }

            const examMeta = {
                id: examId,
                name: `Admission Test - ${year}`,
                class: 'Nursery to Class 9',
                date: admissionData.examDate || '12 Dec 2026',
                isAdmission: true,
                year: year,
                status: 'Active',
                createdAt: new Date().toISOString()
            };
            await fetch(`${FIREBASE_BASE_URL}/cpscl_exams/${examId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(examMeta)
            });

            await fetch(`${FIREBASE_BASE_URL}/exam_teacher_assignments/${examId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(examTeacherAssignments)
            });

            admDutyAssignments = dutyPayload;
            renderAdmissionDutyTable();
            showToast(`Success! Published duties for ${Object.keys(dutyPayload).length} classes.`, "success");
        } catch (err) {
            showToast("Failed to publish duties: " + err.message, "error");
        } finally {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> Publish Duties to Teachers`;
        }
    };

    async function loadExistingAdmissionDuties() {
        try {
            const year = admissionData.year || '2027';
            const res = await fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}.json`);
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data === 'object') {
                    admDutyAssignments = data;
                }
            }
        } catch (e) {
            console.warn("Duty fetch note:", e);
        }
    }

    // TAB 3: DIRECT MARKS ENTRY & LIVE OVERRIDE (SUPER ADMIN - ZERO-GUARD PROTECTED)
    let currentDirectSheetKey = '';
    let currentDirectStudents = [];
    let currentDirectMarks = {};

    function renderAdminMarksEntryView() {
        const sel = document.getElementById('admDirectClassSelect');
        if (!sel) return;
        const sheets = admissionData.sheets || {};
        const sheetKeys = Object.keys(sheets);
        sel.innerHTML = '';
        if (sheetKeys.length === 0) {
            sel.innerHTML = '<option value="">-- No Class Tracks Found --</option>';
            return;
        }
        sheetKeys.forEach(k => {
            const sh = sheets[k];
            sel.innerHTML += `<option value="${k}">${sh.className} (${sh.version}) — ${(sh.students || []).length} Candidates</option>`;
        });
        window.onDirectAdminClassChange();
    }

    window.onDirectAdminClassChange = async function() {
        const sel = document.getElementById('admDirectClassSelect');
        const thead = document.getElementById('admDirectMarksThead');
        const tbody = document.getElementById('admDirectMarksTbody');
        if (!sel || !sel.value || !thead || !tbody) return;

        currentDirectSheetKey = sel.value;
        const sh = (admissionData.sheets || {})[currentDirectSheetKey];
        if (!sh) return;

        tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:30px; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Loading candidates and existing marks...</td></tr>';

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasWritten = writtenSubs.length > 0;

        const year = admissionData.year || '2027';
        const examId = `ADMISSION_${year}`;
        currentDirectMarks = {};

        await Promise.all(subList.map(async sub => {
            const safeKey = sub.toLowerCase().replace(/[^a-z0-9]/g, '_');
            const dutyKey = `${currentDirectSheetKey}_${safeKey}`;
            try {
                const [r1, r2, r3, rGlobal1, rGlobal2] = await Promise.all([
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${currentDirectSheetKey}_${safeKey}.json`).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${currentDirectSheetKey}_${encodeURIComponent(sub)}.json`).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${dutyKey}.json`).catch(() => null),
                                                        ]);
                let d = null;
                if (r1 && r1.ok) d = await r1.json();
                if (!d && r2 && r2.ok) d = await r2.json();
                if (!d && r3 && r3.ok) d = await r3.json();
                if (!d && rGlobal1 && rGlobal1.ok) d = await rGlobal1.json();
                if (!d && rGlobal2 && rGlobal2.ok) d = await rGlobal2.json();
                currentDirectMarks[sub] = d || {};
            } catch (e) {
                currentDirectMarks[sub] = {};
            }
        }));

        currentDirectStudents = sh.students || [];

        let th = `<tr>
            <th style="width:60px; text-align:center;">Ser</th>
            <th style="width:110px;">Index No</th>
            <th>Candidate Name</th>`;
        subList.forEach(s => {
            const max = s.toLowerCase() === 'viva' ? 20 : 25;
            th += `<th style="width:115px; text-align:center;">${s.toUpperCase()} <span style="font-size:0.7rem; color:#94a3b8; font-weight:normal;">(Max ${max})</span></th>`;
        });
        if (hasWritten) {
            th += `<th style="width:90px; text-align:center; background:#f8fafc;">80% Total</th>`;
        }
        th += `<th style="width:110px; text-align:center; background:#ecfdf5; color:#059669; font-weight:800;">Grand Total</th>
        </tr>`;
        thead.innerHTML = th;

        renderDirectMarksRows();
    };

    function renderDirectMarksRows() {
        const tbody = document.getElementById('admDirectMarksTbody');
        if (!tbody) return;

        const sh = (admissionData.sheets || {})[currentDirectSheetKey];
        if (!sh) return;

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasViva = subList.includes('Viva');
        const hasWritten = writtenSubs.length > 0;

        let list = currentDirectStudents || [];
        const q = (document.getElementById('admDirectSearchInput')?.value || '').trim().toLowerCase();
        if (q) {
            list = list.filter(st => st.name.toLowerCase().includes(q) || String(st.indexNo).includes(q));
        }

        if (list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:30px; color:#94a3b8;">No candidates found matching criteria.</td></tr>';
            return;
        }

        tbody.innerHTML = list.map((st, idx) => {
            const sid = String(st.indexNo).trim();
            let writtenSum = 0;
            let anyWritten = false;
            let vivaScore = null;

            const subInputsHtml = subList.map(s => {
                const rec = currentDirectMarks[s]?.[sid];
                // ZERO-GUARD: Check explicitly for null/undefined, 0 is fully valid!
                let markVal = '';
                if (rec != null) {
                    if (typeof rec === 'object' && rec.rawMark != null && rec.rawMark !== '') {
                        markVal = Number(rec.rawMark);
                    } else if (typeof rec === 'number') {
                        markVal = rec;
                    }
                }

                if (markVal !== '' && !isNaN(markVal)) {
                    if (s.toLowerCase() === 'viva') {
                        vivaScore = markVal;
                    } else {
                        writtenSum += markVal;
                        anyWritten = true;
                    }
                }

                const max = s.toLowerCase() === 'viva' ? 20 : 25;
                return `
                    <td style="text-align:center;">
                        <input type="number" 
                               class="adm-direct-mark-input adm-control" 
                               data-sid="${sid}" 
                               data-subject="${s}" 
                               value="${markVal !== '' ? markVal : ''}" 
                               min="0" 
                               max="${max}" 
                               step="any"
                               placeholder="0-${max}"
                               style="width:85px; height:34px; text-align:center; font-weight:700; font-size:0.85rem; margin:auto;"
                               oninput="window.onDirectMarkCellInput('${sid}')">
                    </td>
                `;
            }).join('');

            const eightyPct = anyWritten ? Math.round(writtenSum * 0.8 * 10) / 10 : null;
            let grandTotal = null;
            if (hasWritten && eightyPct != null) grandTotal = (grandTotal || 0) + eightyPct;
            if (hasViva && vivaScore != null) grandTotal = (grandTotal || 0) + vivaScore;
            else if (!hasWritten && vivaScore != null) grandTotal = vivaScore;

            if (grandTotal != null) grandTotal = Math.round(grandTotal * 10) / 10;

            return `
                <tr id="direct-row-${sid}">
                    <td style="text-align:center; font-weight:700; color:#64748b;">${idx + 1}</td>
                    <td><strong style="color:#0f172a;">${st.indexNo}</strong></td>
                    <td><strong style="color:#1e293b;">${st.name}</strong></td>
                    ${subInputsHtml}
                    ${hasWritten ? `<td style="text-align:center; font-weight:800; color:#2563eb; background:#f8fafc;" id="direct-80-${sid}">${eightyPct != null ? eightyPct.toFixed(1) : '—'}</td>` : ''}
                    <td style="text-align:center; font-weight:800; color:#059669; font-size:0.95rem; background:#f0fdf4;" id="direct-grand-${sid}">${grandTotal != null ? grandTotal.toFixed(1) : '—'}</td>
                </tr>
            `;
        }).join('');
    }

    window.filterDirectMarksTable = function() {
        renderDirectMarksRows();
    };

    window.onDirectMarkCellInput = function(sid) {
        const sh = (admissionData.sheets || {})[currentDirectSheetKey];
        if (!sh) return;

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasViva = subList.includes('Viva');
        const hasWritten = writtenSubs.length > 0;

        let writtenSum = 0;
        let anyWritten = false;
        let vivaScore = null;

        subList.forEach(s => {
            const inp = document.querySelector(`.adm-direct-mark-input[data-sid="${sid}"][data-subject="${s}"]`);
            if (inp && inp.value.trim() !== '') {
                const v = Number(inp.value.trim());
                // ZERO-GUARD: v >= 0 includes 0!
                if (!isNaN(v) && v >= 0) {
                    if (s.toLowerCase() === 'viva') vivaScore = v;
                    else {
                        writtenSum += v;
                        anyWritten = true;
                    }
                }
            }
        });

        const eightyPct = anyWritten ? Math.round(writtenSum * 0.8 * 10) / 10 : null;
        let grandTotal = null;
        if (hasWritten && eightyPct != null) grandTotal = (grandTotal || 0) + eightyPct;
        if (hasViva && vivaScore != null) grandTotal = (grandTotal || 0) + vivaScore;
        else if (!hasWritten && vivaScore != null) grandTotal = vivaScore;

        if (grandTotal != null) grandTotal = Math.round(grandTotal * 10) / 10;

        const eightyEl = document.getElementById(`direct-80-${sid}`);
        const grandEl = document.getElementById(`direct-grand-${sid}`);
        if (eightyEl) eightyEl.innerText = eightyPct != null ? eightyPct.toFixed(1) : '—';
        if (grandEl) grandEl.innerText = grandTotal != null ? grandTotal.toFixed(1) : '—';
    };

    window.saveDirectAdminMarks = async function() {
        const btn = document.getElementById('admSaveDirectMarksBtn');
        if (!currentDirectSheetKey) {
            showToast("Please select a class first!", "error");
            return;
        }

        const sh = (admissionData.sheets || {})[currentDirectSheetKey];
        if (!sh) return;

        const subList = getSubjectsForClass(sh.className, sh.version);
        const year = admissionData.year || '2027';
        const examId = `ADMISSION_${year}`;

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Saving Marks with Zero-Guard...`;

        try {
            await Promise.all(subList.map(async sub => {
                const safeKey = sub.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const dutyKey = `${currentDirectSheetKey}_${safeKey}`;

                const subjectMarks = {};
                currentDirectStudents.forEach(st => {
                    const sid = String(st.indexNo).trim();
                    const inp = document.querySelector(`.adm-direct-mark-input[data-sid="${sid}"][data-subject="${sub}"]`);
                    if (inp) {
                        const valStr = inp.value.trim();
                        if (valStr !== '') {
                            const v = Number(valStr);
                            // ZERO-GUARD: 0 is completely valid!
                            if (!isNaN(v) && v >= 0) {
                                subjectMarks[sid] = {
                                    rawMark: v,
                                    indexNo: sid,
                                    name: st.name,
                                    studentName: st.name,
                                    sheetKey: currentDirectSheetKey,
                                    class: sh.className,
                                    updatedBy: 'SuperAdmin',
                                    updatedAt: new Date().toISOString()
                                };
                            }
                        } else {
                            // ঘর ফাঁকা করলে ডাটাবেজ থেকেও নম্বর স্থায়ীভাবে মুছে ফেলা
                            subjectMarks[sid] = null;
                        }
                    }
                });

                if (Object.keys(subjectMarks).length > 0) {
                    const saveReqs = [
                        fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${currentDirectSheetKey}_${safeKey}.json`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subjectMarks) }),
                        fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${dutyKey}.json`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subjectMarks) })
                    ];
                    const writeResults = await Promise.all(saveReqs);
                    for (const wr of writeResults) {
                        if (!wr.ok) {
                            const errBody = await wr.text();
                            throw new Error(`Firebase write rejected (${wr.status}): ${errBody}`);
                        }
                    }
                }
            }));

            showToast(`Success! Marks saved safely for ${sh.className}. Zero-guard active.`, "success");
            await window.onDirectAdminClassChange();
        } catch (err) {
            showToast("Failed to save marks: " + err.message, "error");
        } finally {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Sync Marks to Cloud`;
        }
    };

    // TAB 4 MERIT TABULATION ENGINE (WITH AUTO-REMARKS & AUTHORITY OVERRIDE)
    // ========================================================
    let activeTabulationSheetKey = '';
    let currentTabulationData = [];
    let admRemarksOverrides = {};

    function isPrimaryClass(className) {
        const c = String(className || '').toLowerCase().trim();
        return c.includes('nursery') || c.includes('kg') || c.includes('one') || c.includes('two') ||
               c.includes('three') || c.includes('four') || c.includes('five') ||
               c === '1' || c === '01' || c === '2' || c === '02' || c === '3' || c === '03' ||
               c === '4' || c === '04' || c === '5' || c === '05' ||
               c.endsWith(' 1') || c.endsWith(' 2') || c.endsWith(' 3') || c.endsWith(' 4') || c.endsWith(' 5');
    }

    async function loadAdmissionRemarksOverrides() {
        const year = admissionData.year || '2027';
        try {
            const res = await fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}/_remarksOverride.json`).catch(() => null);
            admRemarksOverrides = (res && res.ok) ? ((await res.json()) || {}) : {};
        } catch (e) {
            admRemarksOverrides = {};
        }
    }

    async function renderAdmissionTabulationView() {
        const pillsContainer = document.getElementById('admTabulationPillsContainer');
        if (!pillsContainer) return;

        const sheets = admissionData.sheets || {};
        const sheetKeys = Object.keys(sheets);

        if (sheetKeys.length === 0) {
            pillsContainer.innerHTML = '<span style="font-size:0.85rem; color:#94a3b8;">No applicant sheets available. Ingest workbook in Tab 1 first.</span>';
            document.getElementById('admTabulationTbody').innerHTML = '<tr><td colspan="10" style="text-align:center; padding:30px; color:#94a3b8;">No data loaded.</td></tr>';
            return;
        }

        if (!activeTabulationSheetKey || !sheets[activeTabulationSheetKey]) {
            activeTabulationSheetKey = sheetKeys[0];
        }

        pillsContainer.innerHTML = sheetKeys.map(k => {
            const sh = sheets[k];
            const isActive = k === activeTabulationSheetKey;
            return `
                <button type="button" class="adm-pill ${isActive ? 'active' : ''}" onclick="window.setAdmissionTabulationSheet('${k}')">
                    ${sh.className} (${sh.version}) [${(sh.students || []).length}]
                </button>
            `;
        }).join('');

        await loadAdmissionRemarksOverrides();
        await loadAndRenderTabulationSheet(activeTabulationSheetKey);
    }

    window.setAdmissionTabulationSheet = async function(key) {
        activeTabulationSheetKey = key;
        renderAdmissionTabulationView();
    };

    window.refreshAdmissionTabulation = async function() {
        if (activeTabulationSheetKey) {
            await loadAdmissionRemarksOverrides();
            await loadAndRenderTabulationSheet(activeTabulationSheetKey);
            showToast("Marks and remarks refreshed.", "info");
        }
    };

    async function loadAndRenderTabulationSheet(sheetKey) {
        const thead = document.getElementById('admTabulationThead');
        const tbody = document.getElementById('admTabulationTbody');
        if (!thead || !tbody) return;

        const sh = (admissionData.sheets || {})[sheetKey];
        if (!sh) return;

        tbody.innerHTML = '<tr><td colspan="12" style="text-align:center; padding:30px; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Calculating merit tabulation and fetching marks...</td></tr>';

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasViva = subList.includes('Viva');
        const hasWritten = writtenSubs.length > 0;

        const year = admissionData.year || '2027';
        const examId = `ADMISSION_${year}`;
        const marksBySubject = {};

        await Promise.all(subList.map(async sub => {
            const safeKey = sub.toLowerCase().replace(/[^a-z0-9]/g, '_');
            const dutyKey = `${sheetKey}_${safeKey}`;
            try {
                const [r1, r2, r3] = await Promise.all([
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${sheetKey}_${safeKey}.json`).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${sheetKey}_${encodeURIComponent(sub)}.json`).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${dutyKey}.json`).catch(() => null)
                ]);
                let d = null;
                if (r1 && r1.ok) d = await r1.json();
                if (!d && r2 && r2.ok) d = await r2.json();
                if (!d && r3 && r3.ok) d = await r3.json();
                marksBySubject[sub] = d || {};
            } catch (e) {
                marksBySubject[sub] = {};
            }
        }));

        const isPrimary = isPrimaryClass(sh.className);
        const classOverrides = (admRemarksOverrides && admRemarksOverrides[sheetKey]) || {};

        const students = sh.students || [];
        const tabulated = students.map((st, origIdx) => {
            const sid = String(st.indexNo).trim();
            const scores = {};
            let writtenSum = 0;
            let anyWrittenMark = false;

            writtenSubs.forEach(sub => {
                const rec = marksBySubject[sub]?.[sid];
                const rawVal = (rec && rec.rawMark != null && rec.rawMark !== '') 
                    ? Number(rec.rawMark) 
                    : (rec != null && typeof rec === 'number' ? rec : null);
                
                scores[sub] = rawVal;
                if (rawVal != null && !isNaN(rawVal) && rawVal >= 0) {
                    writtenSum += rawVal;
                    anyWrittenMark = true;
                }
            });

            const eightyPct = anyWrittenMark ? Math.round(writtenSum * 0.8 * 10) / 10 : null;

            let vivaScore = null;
            if (hasViva) {
                const vRec = marksBySubject['Viva']?.[sid];
                vivaScore = (vRec && vRec.rawMark != null && vRec.rawMark !== '') 
                    ? Number(vRec.rawMark) 
                    : (vRec != null && typeof vRec === 'number' ? vRec : null);
            }

            let grandTotal = 0;
            let hasAnyScore = false;

            if (hasWritten && eightyPct != null) {
                grandTotal += eightyPct;
                hasAnyScore = true;
            }
            if (hasViva && vivaScore != null && !isNaN(vivaScore) && vivaScore >= 0) {
                grandTotal += vivaScore;
                hasAnyScore = true;
            } else if (!hasWritten && vivaScore != null && !isNaN(vivaScore) && vivaScore >= 0) {
                grandTotal = vivaScore;
                hasAnyScore = true;
            }

            grandTotal = hasAnyScore ? Math.round(grandTotal * 10) / 10 : null;

            // এবসেন্ট ডিটেকশন: ফাঁকা অথবা মোট নম্বর ০ হলে এবসেন্ট
            const isAbsent = !hasAnyScore || grandTotal === null || grandTotal <= 0;

            // অটো রিমার্কস ক্যালকুলেশন:
            // ১. শুধুমাত্র যাদের ভাইভা (Nursery, KG, Class 1 -> hasWritten নেই) উপস্থিত সবাই Qualified
            // ২. যাদের লিখিত + ভাইভা (Class 2 থেকে 9 -> hasWritten আছে) ২৫ বা বেশি Qualified, ৫-২৫ Waiting, ৫ এর নিচে Disqualified
            let autoRemark = 'Absent';
            if (!isAbsent) {
                if (!hasWritten) {
                    autoRemark = 'Qualified';
                } else {
                    if (grandTotal >= 25) {
                        autoRemark = 'Qualified';
                    } else if (grandTotal >= 5) {
                        autoRemark = 'Waiting';
                    } else {
                        autoRemark = 'Disqualified';
                    }
                }
            }

            // সুপার এডমিন স্পেশাল ওভাররাইড চেক
            const manualOverride = classOverrides[sid] || 'Auto';
            const finalRemark = (manualOverride && manualOverride !== 'Auto') ? manualOverride : autoRemark;

            return {
                origIndex: origIdx + 1,
                indexNo: sid,
                name: st.name,
                mobile: st.mobile || '',
                scores,
                writtenSum: anyWrittenMark ? writtenSum : null,
                eightyPct,
                vivaScore,
                grandTotal: grandTotal != null ? grandTotal : -1,
                hasScore: hasAnyScore,
                isAbsent,
                autoRemark,
                manualOverride,
                finalRemark
            };
        });

        // সর্টিং: যাদের নম্বর আছে তারা উপরে, তারপর মোট নম্বর অনুযায়ী
        tabulated.sort((a, b) => {
            if (a.isAbsent && !b.isAbsent) return 1;
            if (!a.isAbsent && b.isAbsent) return -1;
            if (b.grandTotal !== a.grandTotal) return b.grandTotal - a.grandTotal;
            return a.indexNo.localeCompare(b.indexNo, undefined, { numeric: true });
        });

        let currentRank = 1;
        tabulated.forEach(st => {
            if (!st.isAbsent && st.grandTotal > 0) {
                st.rank = currentRank++;
            } else {
                st.rank = '—';
            }
        });

        currentTabulationData = tabulated;

        let thHtml = `<tr>
            <th style="width:60px; text-align:center;">Ser</th>
            <th style="width:110px;">Index No</th>
            <th>Candidate Name</th>`;
        
        writtenSubs.forEach(s => {
            thHtml += `<th style="text-align:center;">${s.toUpperCase()} (25)</th>`;
        });

        if (hasWritten) {
            thHtml += `
                <th style="text-align:center; background:#f8fafc;">Written (100)</th>
                <th style="text-align:center; background:#f8fafc;">80%</th>`;
        }
        if (hasViva) {
            thHtml += '<th style="text-align:center;">Viva (20)</th>';
        }
        thHtml += `
            <th style="text-align:center; background:#ecfdf5; color:#059669; font-weight:800;">Grand Total (${hasWritten ? '100' : '20'})</th>
            <th style="text-align:center; min-width:140px;">Remarks / Authority Override</th>
        </tr>`;
        thead.innerHTML = thHtml;

        renderTabulationRows(tabulated, writtenSubs, hasWritten, hasViva, sheetKey);
    }

    function renderTabulationRows(dataList, writtenSubs, hasWritten, hasViva, sheetKey) {
        const tbody = document.getElementById('admTabulationTbody');
        if (!tbody) return;

        if (dataList.length === 0) {
            tbody.innerHTML = '<tr><td colspan="14" style="text-align:center; padding:30px; color:#94a3b8;">No candidates found.</td></tr>';
            return;
        }

        tbody.innerHTML = dataList.map(st => {
            const cleanRank = String(st.rank || '').replace(/^#/, '');
            const rankBadge = cleanRank !== '—'
                ? `<span style="font-weight:800; color:#1d4ed8; background:#eff6ff; padding:3px 10px; border-radius:50px; border:1px solid #bfdbfe;">${cleanRank}</span>`
                : '<span style="color:#94a3b8; font-weight:700;">Absent</span>';

            let rowHtml = `
                <tr style="${st.isAbsent ? 'opacity:0.6; background:#fafafa;' : ''}">
                    <td style="text-align:center;">${rankBadge}</td>
                    <td><strong style="color:#0f172a;">${st.indexNo}</strong></td>
                    <td><span style="font-weight:700; color:#1e293b;">${st.name}</span></td>`;

            writtenSubs.forEach(s => {
                const val = st.scores[s];
                rowHtml += `<td style="text-align:center; font-weight:700;">${val != null ? val : '<span style="color:#cbd5e1;">—</span>'}</td>`;
            });

            if (hasWritten) {
                rowHtml += `
                    <td style="text-align:center; font-weight:800; background:#f8fafc;">${st.writtenSum != null ? st.writtenSum : '—'}</td>
                    <td style="text-align:center; font-weight:800; color:#2563eb; background:#f8fafc;">${st.eightyPct != null ? st.eightyPct.toFixed(1) : '—'}</td>`;
            }
            if (hasViva) {
                rowHtml += `<td style="text-align:center; font-weight:800;">${st.vivaScore != null ? st.vivaScore : '<span style="color:#cbd5e1;">—</span>'}</td>`;
            }

            const grandDisplay = (!st.isAbsent && st.grandTotal > 0)
                ? `<span style="font-size:0.95rem; font-weight:800; color:#059669;">${st.grandTotal.toFixed(1)}</span>`
                : '<span style="color:#ef4444; font-weight:700;">0 (Absent)</span>';

            // কালার ব্যাজ নির্ধারণ
            let badgeBg = '#ecfdf5', badgeColor = '#059669', badgeBorder = '#a7f3d0';
            if (st.finalRemark === 'Waiting') {
                badgeBg = '#fffbeb'; badgeColor = '#b45309'; badgeBorder = '#fde68a';
            } else if (st.finalRemark === 'Disqualified') {
                badgeBg = '#fef2f2'; badgeColor = '#dc2626'; badgeBorder = '#fca5a5';
            } else if (st.finalRemark === 'Absent') {
                badgeBg = '#f1f5f9'; badgeColor = '#64748b'; badgeBorder = '#cbd5e1';
            }

            const overrideSelect = `
                <select onchange="window.updateAdmissionRemarkOverride('${sheetKey}', '${st.indexNo}', this.value)" style="height:30px; font-size:0.75rem; font-weight:800; border-radius:50px; padding:0 10px; background:${badgeBg}; color:${badgeColor}; border:1.5px solid ${badgeBorder}; outline:none; cursor:pointer;">
                    <option value="Auto" ${st.manualOverride === 'Auto' || !st.manualOverride ? 'selected' : ''}>Auto (${st.autoRemark})</option>
                    <option value="Qualified" ${st.manualOverride === 'Qualified' ? 'selected' : ''}>★ Qualified</option>
                    <option value="Waiting" ${st.manualOverride === 'Waiting' ? 'selected' : ''}>⏳ Waiting</option>
                    <option value="Disqualified" ${st.manualOverride === 'Disqualified' ? 'selected' : ''}>✕ Disqualified</option>
                </select>
            `;

            rowHtml += `
                <td style="text-align:center; background:#f0fdf4;">${grandDisplay}</td>
                <td style="text-align:center;">${overrideSelect}</td>
            </tr>`;
            return rowHtml;
        }).join('');
    }

    window.updateAdmissionRemarkOverride = async function(sheetKey, indexNo, overrideValue) {
        if (!admRemarksOverrides[sheetKey]) admRemarksOverrides[sheetKey] = {};
        
        if (overrideValue === 'Auto') {
            delete admRemarksOverrides[sheetKey][indexNo];
        } else {
            admRemarksOverrides[sheetKey][indexNo] = overrideValue;
        }

        const year = admissionData.year || '2027';
        try {
            await fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}/_remarksOverride/${sheetKey}/${indexNo}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(overrideValue === 'Auto' ? null : overrideValue)
            });
            showToast(`Status updated to "${overrideValue}"!`, "success");
            await loadAndRenderTabulationSheet(sheetKey);
        } catch (e) {
            showToast("Failed to save override: " + e.message, "error");
        }
    };

    window.filterAdmissionTabulationTable = function() {
        const q = (document.getElementById('admTabSearchInput')?.value || '').trim().toLowerCase();
        if (!currentTabulationData || currentTabulationData.length === 0) return;

        const filtered = currentTabulationData.filter(st => 
            st.name.toLowerCase().includes(q) || String(st.indexNo).includes(q) || String(st.mobile).includes(q)
        );

        const sh = (admissionData.sheets || {})[activeTabulationSheetKey] || {};
        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        renderTabulationRows(filtered, writtenSubs, writtenSubs.length > 0, subList.includes('Viva'), activeTabulationSheetKey);
    };

    window.exportAdmissionTabulationToExcel = async function() {
        if (!currentTabulationData || currentTabulationData.length === 0) {
            showToast("No tabulation data to export!", "error");
            return;
        }
        await loadSheetJS();

        const sh = (admissionData.sheets || {})[activeTabulationSheetKey] || {};
        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasWritten = writtenSubs.length > 0;
        const hasViva = subList.includes('Viva');

        const rows = currentTabulationData.map(st => {
            const cleanRank = String(st.rank || '').replace(/^#/, '');
            const r = {
                "Ser": cleanRank !== '—' ? (Number(cleanRank) || cleanRank) : 'Absent',
                "Index No": st.indexNo,
                "Candidate Name": st.name,
                "Mobile": st.mobile || ''
            };
            writtenSubs.forEach(s => {
                r[s + " (25)"] = st.scores[s] != null ? st.scores[s] : '';
            });
            if (hasWritten) {
                r["Written Total (100)"] = st.writtenSum != null ? st.writtenSum : '';
                r["80% of Written"] = st.eightyPct != null ? st.eightyPct : '';
            }
            if (hasViva) {
                r["Viva (20)"] = st.vivaScore != null ? st.vivaScore : '';
            }
            r["Grand Total (100)"] = (!st.isAbsent && st.grandTotal > 0) ? st.grandTotal : 0;
            r["Remarks"] = st.finalRemark;
            return r;
        });

        const ws = window.XLSX.utils.json_to_sheet(rows);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "Merit_Tabulation");
        window.XLSX.writeFile(wb, `Admission_Tabulation_${sh.className || 'Result'}_${admissionData.year || '2027'}.xlsx`);
        showToast("Tabulation exported to Excel successfully!", "success");
    };

    // ========================================================
    // TAB 5 PRINT STATION & SYNCHRONIZED EXCEL ENGINE (ABSENTS EXCLUDED)
    // ========================================================
    function renderAdmissionPrintView() {
        const sel = document.getElementById('admPrintClassSelect');
        const chkContainer = document.getElementById('admBatchClassCheckboxes');
        if (!sel) return;

        const sheets = admissionData.sheets || {};
        const sheetKeys = Object.keys(sheets);

        sel.innerHTML = '';
        if (sheetKeys.length === 0) {
            sel.innerHTML = '<option value="">-- No Class Tracks Found --</option>';
            if (chkContainer) chkContainer.innerHTML = '<span style="font-size:0.8rem; color:#94a3b8;">No classes available for batch actions.</span>';
            return;
        }

        sheetKeys.forEach(k => {
            const sh = sheets[k];
            sel.innerHTML += `<option value="${k}">${sh.className} (${sh.version}) — ${(sh.students || []).length} Candidates</option>`;
        });

        if (chkContainer) {
            chkContainer.innerHTML = sheetKeys.map(k => {
                const sh = sheets[k];
                return `
                    <label style="display:inline-flex; align-items:center; gap:6px; background:#fff; border:1.5px solid #cbd5e1; border-radius:50px; padding:4px 14px; font-size:0.8rem; font-weight:700; color:#334155; cursor:pointer;">
                        <input type="checkbox" class="adm-batch-chk" value="${k}" checked style="cursor:pointer; width:15px; height:15px; accent-color:#2563eb;">
                        <span>${sh.className} (${sh.version})</span>
                    </label>
                `;
            }).join('');
        }

        window.onAdmissionPrintConfigChange();
    }

    window.toggleAllBatchClasses = function(checkState) {
        document.querySelectorAll('.adm-batch-chk').forEach(chk => {
            chk.checked = checkState;
        });
    };

    window.getSelectedBatchSheetKeys = function() {
        const keys = [];
        document.querySelectorAll('.adm-batch-chk:checked').forEach(chk => {
            keys.push(chk.value);
        });
        return keys;
    };

    window.fetchTabulatedDataForSheet = async function(sheetKey) {
        const sh = (admissionData.sheets || {})[sheetKey];
        if (!sh) return null;

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasViva = subList.includes('Viva');
        const hasWritten = writtenSubs.length > 0;
        const grandTotalLabel = hasWritten ? 'Grand Total (100)' : 'Grand Total (20)';

        const year = admissionData.year || '2027';
        const examId = `ADMISSION_${year}`;
        const marksBySubject = {};

        await Promise.all(subList.map(async sub => {
            const safeKey = sub.toLowerCase().replace(/[^a-z0-9]/g, '_');
            const dutyKey = `${sheetKey}_${safeKey}`;
            try {
                const [r1, r2, r3] = await Promise.all([
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${sheetKey}_${safeKey}.json`).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${sheetKey}_${encodeURIComponent(sub)}.json`).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${examId}_${dutyKey}.json`).catch(() => null)
                ]);
                let d = null;
                if (r1 && r1.ok) d = await r1.json();
                if (!d && r2 && r2.ok) d = await r2.json();
                if (!d && r3 && r3.ok) d = await r3.json();
                marksBySubject[sub] = d || {};
            } catch (e) {
                marksBySubject[sub] = {};
            }
        }));

        const classOverrides = (admRemarksOverrides && admRemarksOverrides[sheetKey]) || {};
        const students = sh.students || [];

        const tabulated = students.map((st, origIdx) => {
            const sid = String(st.indexNo).trim();
            const scores = {};
            let writtenSum = 0;
            let anyWrittenMark = false;

            writtenSubs.forEach(sub => {
                const rec = marksBySubject[sub]?.[sid];
                const rawVal = (rec && rec.rawMark != null && rec.rawMark !== '') 
                    ? Number(rec.rawMark) 
                    : (rec != null && typeof rec === 'number' ? rec : null);
                scores[sub] = rawVal;
                if (rawVal != null && !isNaN(rawVal) && rawVal >= 0) {
                    writtenSum += rawVal;
                    anyWrittenMark = true;
                }
            });

            const eightyPct = anyWrittenMark ? Math.round(writtenSum * 0.8 * 10) / 10 : null;

            let vivaScore = null;
            if (hasViva) {
                const vRec = marksBySubject['Viva']?.[sid];
                vivaScore = (vRec && vRec.rawMark != null && vRec.rawMark !== '') 
                    ? Number(vRec.rawMark) 
                    : (vRec != null && typeof vRec === 'number' ? vRec : null);
            }

            let grandTotal = 0;
            let hasAnyScore = false;

            if (hasWritten && eightyPct != null) {
                grandTotal += eightyPct;
                hasAnyScore = true;
            }
            if (hasViva && vivaScore != null && !isNaN(vivaScore) && vivaScore >= 0) {
                grandTotal += vivaScore;
                hasAnyScore = true;
            } else if (!hasWritten && vivaScore != null && !isNaN(vivaScore) && vivaScore >= 0) {
                grandTotal = vivaScore;
                hasAnyScore = true;
            }

            grandTotal = hasAnyScore ? Math.round(grandTotal * 10) / 10 : null;
            const isAbsent = !hasAnyScore || grandTotal === null || grandTotal <= 0;

            let autoRemark = 'Absent';
            if (!isAbsent) {
                if (!hasWritten) {
                    autoRemark = 'Qualified';
                } else {
                    if (grandTotal >= 25) autoRemark = 'Qualified';
                    else if (grandTotal >= 5) autoRemark = 'Waiting';
                    else autoRemark = 'Disqualified';
                }
            }

            const manualOverride = classOverrides[sid] || 'Auto';
            const finalRemark = (manualOverride && manualOverride !== 'Auto') ? manualOverride : autoRemark;

            return {
                origIndex: origIdx + 1,
                indexNo: sid,
                name: st.name,
                mobile: st.mobile || '',
                scores,
                writtenSum: anyWrittenMark ? writtenSum : null,
                eightyPct,
                vivaScore,
                grandTotal: grandTotal != null ? grandTotal : -1,
                hasScore: hasAnyScore,
                isAbsent,
                autoRemark,
                manualOverride,
                finalRemark
            };
        });

        tabulated.sort((a, b) => {
            if (a.isAbsent && !b.isAbsent) return 1;
            if (!a.isAbsent && b.isAbsent) return -1;
            if (b.grandTotal !== a.grandTotal) return b.grandTotal - a.grandTotal;
            return a.indexNo.localeCompare(b.indexNo, undefined, { numeric: true });
        });

        return {
            sh,
            tabulated,
            subList,
            writtenSubs,
            hasWritten,
            hasViva,
            grandTotalLabel
        };
    };

    window.onAdmissionPrintConfigChange = async function() {
        const sel = document.getElementById('admPrintClassSelect');
        const previewBox = document.getElementById('admPrintPreviewBox');
        if (!sel || !previewBox || !sel.value) return;

        const sheetKey = sel.value;
        const sh = (admissionData.sheets || {})[sheetKey];
        if (!sh) return;

        previewBox.innerHTML = '<p style="text-align:center; padding:30px; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Preparing print preview...</p>';

        await loadAdmissionRemarksOverrides();
        await loadAndRenderTabulationSheet(sheetKey);
        const printType = document.getElementById('admPrintTypeSelect')?.value || 'tabulation_blank';

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasWritten = writtenSubs.length > 0;
        const hasViva = subList.includes('Viva');
        const grandTotalLabel = hasWritten ? 'Grand Total (100)' : 'Grand Total (20)';

        // সুনির্দিষ্ট লজিক ডিটেকশন
        const isTabulationStyle = printType.includes('tabulation');
        const isBlankRemarks = printType.includes('blank');

        const instName = admissionSettings.institutionName || 'CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT';
        const examHeading = admissionSettings.examHeading || `ADMISSION RESULT - ${admissionData.year || '2027'}`;
        const examDate = admissionData.examDate || '12 Dec 2026';

        let list = [...currentTabulationData];

        // ১. Public Notice
        if (printType === 'public_notice') {
            list = list.filter(st => st.finalRemark === 'Qualified' || st.finalRemark === 'Waiting');
            list.forEach((st, idx) => { st.printSer = idx + 1; });

            let previewHtml = `
                <div style="border-bottom:1.5px solid #0f172a; padding-bottom:8px; margin-bottom:14px;">
                    <div style="text-align:center; font-size:1.05rem; font-weight:800; color:#0f172a; text-transform:uppercase;">${instName}</div>
                    <div style="text-align:center; font-size:0.78rem; font-weight:700; color:#64748b; margin-top:2px;">ESTB: 2014</div>
                    <div style="text-align:right; font-size:0.78rem; font-weight:700; color:#334155; margin-top:-14px;">Date: ${examDate}</div>
                    <div style="text-align:center; font-size:0.95rem; font-weight:800; color:#059669; text-transform:uppercase; margin-top:4px;">${examHeading}</div>
                    <div style="text-align:center; font-size:0.8rem; font-weight:700; color:#475569; margin-top:2px;">LIST OF QUALIFIED &amp; WAITING CANDIDATES (OFFICIAL PUBLICATION)</div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; border:1px solid #cbd5e1; padding:6px 14px; border-radius:8px; margin-bottom:12px; font-size:0.82rem; font-weight:700;">
                    <div>Class: <strong>${sh.className}</strong></div>
                    <div>Version: <strong>${sh.version}</strong></div>
                    <div>Selected Candidates: <strong>${list.length}</strong></div>
                </div>
                <table class="adm-table" style="font-size:0.85rem;">
                    <thead>
                        <tr>
                            <th style="width:10%; text-align:center;">SER</th>
                            <th style="width:20%; text-align:center;">INDEX NO</th>
                            <th style="text-align:left; padding-left:16px;">CANDIDATE NAME</th>
                            <th style="width:22%; text-align:center;">REMARKS</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${list.map(st => `
                            <tr>
                                <td style="text-align:center; font-weight:700; color:#0f172a;">${st.printSer}</td>
                                <td style="text-align:center; font-weight:800; color:#0f172a;">${st.indexNo}</td>
                                <td style="text-align:left; padding-left:16px; font-weight:700; color:#1e293b;">${st.name}</td>
                                <td style="text-align:center;">
                                    <span style="background:${st.finalRemark === 'Qualified' ? '#ecfdf5' : '#fffbeb'}; color:${st.finalRemark === 'Qualified' ? '#059669' : '#b45309'}; font-weight:800; font-size:0.78rem; padding:4px 14px; border-radius:50px; border:1px solid ${st.finalRemark === 'Qualified' ? '#a7f3d0' : '#fde68a'};">
                                        ${st.finalRemark}
                                    </span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:50px; padding:0 25px; text-align:center;">
                    <div style="width:170px;"><div style="border-top:1.5px solid #000; margin-bottom:4px;"></div><strong style="font-size:0.8rem;">Committee</strong></div>
                    <div style="width:170px;"><div style="border-top:1.5px solid #000; margin-bottom:4px;"></div><strong style="font-size:0.8rem;">VP (School)</strong></div>
                    <div style="width:170px;"><div style="border-top:1.5px solid #000; margin-bottom:4px;"></div><strong style="font-size:0.8rem;">Principal</strong></div>
                </div>
            `;
            previewBox.innerHTML = previewHtml;
            return;
        }

        // ২. বাকি সব রিপোর্ট
        list.forEach((st, idx) => { st.printSer = idx + 1; });

        let reportSubTitle = '';
        if (printType === 'tabulation_blank') reportSubTitle = 'COMPLETE TABULATION SHEET (ALL SUBJECT MARKS — BLANK REMARKS FOR AUTHORITY REVIEW)';
        else if (printType === 'blank_remarks') reportSubTitle = 'OFFICIAL REVIEW SHEET - SUMMARY (BLANK REMARKS FOR MANUAL REVIEW)';
        else if (printType === 'tabulation') reportSubTitle = 'COMPLETE TABULATION SHEET (ALL SUBJECT MARKS &amp; AUTO REMARKS)';
        else if (printType === 'merit') reportSubTitle = 'OFFICIAL MERIT LIST (WITH MARKS &amp; AUTO REMARKS)';

        let previewHtml = `
            <div style="border-bottom:1.5px solid #0f172a; padding-bottom:8px; margin-bottom:14px;">
                <div style="text-align:center; font-size:1.05rem; font-weight:800; color:#0f172a; text-transform:uppercase;">${instName}</div>
                <div style="text-align:center; font-size:0.78rem; font-weight:700; color:#64748b; margin-top:2px;">ESTB: 2014</div>
                <div style="text-align:right; font-size:0.78rem; font-weight:700; color:#334155; margin-top:-14px;">Date: ${examDate}</div>
                <div style="text-align:center; font-size:0.92rem; font-weight:800; color:#059669; text-transform:uppercase; margin-top:4px;">${examHeading}</div>
                <div style="text-align:center; font-size:0.8rem; font-weight:700; color:#475569; margin-top:2px;">${reportSubTitle}</div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; border:1px solid #cbd5e1; padding:6px 14px; border-radius:8px; margin-bottom:12px; font-size:0.82rem; font-weight:700;">
                <div>Class: <strong>${sh.className}</strong></div>
                <div>Version: <strong>${sh.version}</strong></div>
                <div>Total Candidates: <strong>${list.length}</strong> (Includes Absents)</div>
            </div>
            <table class="adm-table" style="font-size:0.82rem;">
                <thead>
                    <tr>
                        <th style="width:50px; text-align:center;">SER</th>
                        <th style="width:100px;">INDEX NO</th>
                        <th>CANDIDATE NAME</th>
                        <th>MOBILE</th>
                        ${isTabulationStyle ? writtenSubs.map(s => `<th style="text-align:center;">${s.toUpperCase()} (25)</th>`).join('') : ''}
                        ${isTabulationStyle && hasWritten ? '<th style="text-align:center;">Written (100)</th><th style="text-align:center;">80%</th>' : ''}
                        ${!isTabulationStyle && hasWritten ? '<th style="text-align:center;">Written (80%)</th>' : ''}
                        ${hasViva ? '<th style="text-align:center;">Viva (20)</th>' : ''}
                        <th style="text-align:center; font-weight:800; color:#059669;">${grandTotalLabel}</th>
                        <th style="text-align:center; width:${isBlankRemarks ? '120px' : '95px'};">REMARKS</th>
                    </tr>
                </thead>
                <tbody>
                    ${list.map(st => {
                        const writtenDisplay = st.isAbsent ? '—' : (st.eightyPct != null ? st.eightyPct.toFixed(1) : (st.writtenSum != null ? st.writtenSum : '—'));
                        const vivaDisplay = st.isAbsent ? '—' : (st.vivaScore != null ? st.vivaScore : '—');
                        const grandDisplay = st.isAbsent ? '<span style="color:#ef4444; font-weight:700;">Absent</span>' : st.grandTotal.toFixed(1);

                        let remarkCell = '';
                        if (isBlankRemarks) {
                            remarkCell = '';
                        } else {
                            let remarkColor = '#059669', remarkBg = '#ecfdf5', remarkBorder = '#a7f3d0';
                            if (st.finalRemark === 'Waiting') {
                                remarkColor = '#b45309'; remarkBg = '#fffbeb'; remarkBorder = '#fde68a';
                            } else if (st.finalRemark === 'Disqualified') {
                                remarkColor = '#dc2626'; remarkBg = '#fef2f2'; remarkBorder = '#fca5a5';
                            } else if (st.finalRemark === 'Absent') {
                                remarkColor = '#64748b'; remarkBg = '#f1f5f9'; remarkBorder = '#cbd5e1';
                            }
                            remarkCell = `<span style="background:${remarkBg}; color:${remarkColor}; font-weight:800; font-size:0.75rem; padding:3px 10px; border-radius:50px; border:1px solid ${remarkBorder};">${st.finalRemark}</span>`;
                        }

                        return `
                        <tr>
                            <td style="text-align:center; font-weight:700; color:#0f172a;">${st.printSer}</td>
                            <td><strong>${st.indexNo}</strong></td>
                            <td><strong style="color:#0f172a;">${st.name}</strong></td>
                            <td><span style="color:#64748b; font-weight:600;">${st.mobile || '—'}</span></td>
                            ${isTabulationStyle ? writtenSubs.map(s => `<td style="text-align:center; font-weight:700;">${st.scores[s] != null ? st.scores[s] : '—'}</td>`).join('') : ''}
                            ${isTabulationStyle && hasWritten ? `<td style="text-align:center; font-weight:800;">${st.writtenSum != null ? st.writtenSum : '—'}</td><td style="text-align:center; font-weight:800; color:#2563eb;">${st.eightyPct != null ? st.eightyPct.toFixed(1) : '—'}</td>` : ''}
                            ${!isTabulationStyle && hasWritten ? `<td style="text-align:center; font-weight:700;">${writtenDisplay}</td>` : ''}
                            ${hasViva ? `<td style="text-align:center; font-weight:800;">${vivaDisplay}</td>` : ''}
                            <td style="text-align:center; font-weight:800; color:#059669; font-size:0.95rem;">${grandDisplay}</td>
                            <td style="text-align:center;">${remarkCell}</td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
            <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:50px; padding:0 25px; text-align:center;">
                <div style="width:170px;"><div style="border-top:1.5px solid #000; margin-bottom:4px;"></div><strong style="font-size:0.8rem;">Committee</strong></div>
                <div style="width:170px;"><div style="border-top:1.5px solid #000; margin-bottom:4px;"></div><strong style="font-size:0.8rem;">VP (School)</strong></div>
                <div style="width:170px;"><div style="border-top:1.5px solid #000; margin-bottom:4px;"></div><strong style="font-size:0.8rem;">Principal</strong></div>
            </div>
        `;
        previewBox.innerHTML = previewHtml;
    };

    window.exportAdmissionPrintExcel = async function() {
        const sel = document.getElementById('admPrintClassSelect');
        if (!sel || !sel.value) {
            showToast("Please select a class track to export!", "error");
            return;
        }

        const sheetKey = sel.value;
        const sh = (admissionData.sheets || {})[sheetKey];
        if (!sh) return;

        await loadSheetJS();
        const printType = document.getElementById('admPrintTypeSelect')?.value || 'tabulation_blank';

        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasWritten = writtenSubs.length > 0;
        const hasViva = subList.includes('Viva');
        const grandTotalLabel = hasWritten ? 'Grand Total (100)' : 'Grand Total (20)';

        const isTabulationStyle = printType.includes('tabulation');
        const isBlankRemarks = printType.includes('blank');

        let list = [...currentTabulationData];

        if (printType === 'public_notice') {
            list = list.filter(st => st.finalRemark === 'Qualified' || st.finalRemark === 'Waiting');
        }
        list.forEach((st, idx) => { st.printSer = idx + 1; });

        if (list.length === 0) {
            showToast("No candidates found to export!", "error");
            return;
        }

        const instName = admissionSettings.institutionName || 'CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT';
        const instSub = admissionSettings.institutionSub || 'ESTB: 2014';
        const examHeading = admissionSettings.examHeading || `ADMISSION RESULT - ${admissionData.year || '2027'}`;
        const examDate = admissionData.examDate || '12 Dec 2026';

        const aoa = [];
        aoa.push([instName]);
        aoa.push([instSub, "", "", `Date: ${examDate}`]);
        aoa.push([examHeading]);
        aoa.push([`Class: ${sh.className}`, `Version: ${sh.version}`, `Total Candidates: ${list.length}`]);
        aoa.push([]);

        if (printType === 'public_notice') {
            const headers = ["Ser", "Index No", "Candidate Name", "Remarks"];
            aoa.push(headers);
            list.forEach(st => {
                aoa.push([st.printSer, st.indexNo, st.name, st.finalRemark]);
            });
        } else {
            const headers = ["Ser", "Index No", "Candidate Name", "Mobile"];
            if (isTabulationStyle) {
                writtenSubs.forEach(s => headers.push(s.toUpperCase() + " (25)"));
                if (hasWritten) {
                    headers.push("Written Total (100)");
                    headers.push("80% of Written");
                }
            } else {
                if (hasWritten) headers.push("Written (80%)");
            }
            if (hasViva) headers.push("Viva (20)");
            headers.push(grandTotalLabel);
            headers.push("Remarks");
            aoa.push(headers);

            list.forEach(st => {
                const writtenDisplay = st.isAbsent ? '' : (st.eightyPct != null ? st.eightyPct : (st.writtenSum != null ? st.writtenSum : ''));
                const vivaDisplay = st.isAbsent ? '' : (st.vivaScore != null ? st.vivaScore : '');
                const grandVal = st.isAbsent ? 'Absent' : st.grandTotal;
                const remVal = isBlankRemarks ? '' : st.finalRemark;

                const row = [st.printSer, st.indexNo, st.name, st.mobile || ''];
                if (isTabulationStyle) {
                    writtenSubs.forEach(s => { row.push(st.scores[s] != null ? st.scores[s] : ''); });
                    if (hasWritten) {
                        row.push(st.isAbsent ? '' : (st.writtenSum != null ? st.writtenSum : ''));
                        row.push(writtenDisplay);
                    }
                } else {
                    if (hasWritten) row.push(writtenDisplay);
                }
                if (hasViva) row.push(vivaDisplay);
                row.push(grandVal);
                row.push(remVal);
                aoa.push(row);
            });
        }

        aoa.push([]);
        aoa.push([]);

        const sigs = admissionSettings.signatures || [{ title: 'Committee' }, { title: 'VP (School)' }, { title: 'Principal' }];
        const totalCols = aoa[5] ? aoa[5].length : 5;
        const sigLineRow = new Array(totalCols).fill("");
        const sigTitleRow = new Array(totalCols).fill("");
        const midCol = Math.floor(totalCols / 2);

        sigLineRow[0] = "__________________________";
        sigTitleRow[0] = sigs[0] ? sigs[0].title : "Committee";
        sigLineRow[midCol] = "__________________________";
        sigTitleRow[midCol] = sigs[1] ? sigs[1].title : "VP (School)";
        sigLineRow[totalCols - 1] = "__________________________";
        sigTitleRow[totalCols - 1] = sigs[2] ? sigs[2].title : "Principal";

        aoa.push(sigLineRow);
        aoa.push(sigTitleRow);

        const ws = window.XLSX.utils.aoa_to_sheet(aoa);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(totalCols - 1, 3) } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: Math.max(totalCols - 1, 3) } }
        ];

        ws['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 28 }, { wch: 16 }];
        for (let c = 4; c < totalCols; c++) ws['!cols'].push({ wch: 13 });

        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "Result");
        window.XLSX.writeFile(wb, `Admission_${sh.className || 'Class'}_${printType}_${admissionData.year || '2027'}.xlsx`);
        showToast("Official Excel exported successfully!", "success");
    };

    window.executeAdmissionPrint = function() {
        const sel = document.getElementById('admPrintClassSelect');
        if (!sel || !sel.value) {
            showToast("Please select a class track to print!", "error");
            return;
        }

        const sheetKey = sel.value;
        const sh = (admissionData.sheets || {})[sheetKey];
        if (!sh) return;

        const printType = document.getElementById('admPrintTypeSelect')?.value || 'tabulation_blank';
        const subList = getSubjectsForClass(sh.className, sh.version);
        const writtenSubs = subList.filter(s => s.toLowerCase() !== 'viva');
        const hasWritten = writtenSubs.length > 0;
        const hasViva = subList.includes('Viva');
        const grandTotalLabel = hasWritten ? 'Grand Total (100)' : 'Grand Total (20)';

        // সুনির্দিষ্ট লজিক ডিটেকশন
        const isTabulationStyle = printType.includes('tabulation');
        const isBlankRemarks = printType.includes('blank');

        let list = [...currentTabulationData];

        if (printType === 'public_notice') {
            list = list.filter(st => st.finalRemark === 'Qualified' || st.finalRemark === 'Waiting');
        }
        list.forEach((st, idx) => { st.printSer = idx + 1; });

        if (list.length === 0) {
            showToast("No candidates found to print!", "error");
            return;
        }

        const oldIframe = document.getElementById('adm-print-frame');
        if (oldIframe) oldIframe.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'adm-print-frame';
        iframe.style.cssText = 'position:fixed; left:-9999px; top:-9999px; width:210mm; height:297mm; border:none;';
        document.body.appendChild(iframe);

        let rowsHtml = '';
        if (printType === 'public_notice') {
            list.forEach(st => {
                rowsHtml += `
                    <tr>
                        <td style="text-align:center; font-weight:bold;">${st.printSer}</td>
                        <td style="text-align:center; font-weight:bold;">${st.indexNo}</td>
                        <td style="text-align:left; padding-left:16px; font-weight:bold;">${st.name}</td>
                        <td style="text-align:center; font-weight:bold;">${st.finalRemark}</td>
                    </tr>
                `;
            });
        } else {
            list.forEach(st => {
                const writtenDisplay = st.isAbsent ? '—' : (st.eightyPct != null ? st.eightyPct.toFixed(1) : (st.writtenSum != null ? st.writtenSum : '—'));
                const vivaDisplay = st.isAbsent ? '—' : (st.vivaScore != null ? st.vivaScore : '—');
                const grandDisplay = st.isAbsent ? 'Absent' : st.grandTotal.toFixed(1);
                const remDisplay = isBlankRemarks ? '' : st.finalRemark;

                rowsHtml += `
                    <tr>
                        <td style="text-align:center; font-weight:bold;">${st.printSer}</td>
                        <td style="text-align:center; font-weight:bold;">${st.indexNo}</td>
                        <td style="text-align:left; padding-left:12px; font-weight:600;">${st.name}</td>
                        <td style="text-align:center;">${st.mobile || '—'}</td>
                        ${isTabulationStyle ? writtenSubs.map(s => `<td style="text-align:center;">${st.scores[s] != null ? st.scores[s] : '—'}</td>`).join('') : ''}
                        ${isTabulationStyle && hasWritten ? `<td style="text-align:center; font-weight:bold;">${st.writtenSum != null ? st.writtenSum : '—'}</td><td style="text-align:center; font-weight:bold;">${st.eightyPct != null ? st.eightyPct.toFixed(1) : '—'}</td>` : ''}
                        ${!isTabulationStyle && hasWritten ? `<td style="text-align:center; font-weight:bold;">${writtenDisplay}</td>` : ''}
                        ${hasViva ? `<td style="text-align:center; font-weight:bold;">${vivaDisplay}</td>` : ''}
                        <td style="text-align:center; font-weight:bold; font-size:12px;">${grandDisplay}</td>
                        <td style="text-align:center; font-weight:bold; min-width:85px; height:24px;">${remDisplay}</td>
                    </tr>
                `;
            });
        }

        const instName = admissionSettings.institutionName || 'CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT';
        const examHeading = admissionSettings.examHeading || `ADMISSION RESULT - ${admissionData.year || '2027'}`;
        const examDate = admissionData.examDate || '12 Dec 2026';

        const sigs = admissionSettings.signatures || [{ title: 'Committee' }, { title: 'VP (School)' }, { title: 'Principal' }];
        const sigsHtml = sigs.map(s => `
            <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-title">${s.title}</div>
            </div>
        `).join('');

        let docSubtitle = examHeading;
        if (printType === 'tabulation_blank') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">COMPLETE TABULATION SHEET (ALL SUBJECT MARKS — BLANK REMARKS FOR AUTHORITY REVIEW)</span>';
        else if (printType === 'blank_remarks') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">OFFICIAL REVIEW SHEET - SUMMARY (BLANK REMARKS FOR MANUAL REVIEW)</span>';
        else if (printType === 'public_notice') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">LIST OF QUALIFIED &amp; WAITING CANDIDATES (OFFICIAL PUBLICATION)</span>';
        else if (printType === 'tabulation') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">COMPLETE TABULATION SHEET (ALL SUBJECT MARKS &amp; AUTO REMARKS)</span>';

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Admission Result - ${sh.className} (${sh.version})</title>
                <style>
                    @page { size: ${isTabulationStyle ? 'A4 landscape' : 'A4 portrait'}; margin: 8mm 8mm 12mm 8mm; }
                    * { box-sizing: border-box; }
                    body { font-family: Arial, sans-serif; color: #000; margin: 0; padding: 0; }
                    .header { margin-bottom: 8px; border-bottom: 1.5px solid #000; padding-bottom: 5px; }
                    .header h2 { font-size: 15px; font-weight: bold; margin: 0 0 2px; text-transform: uppercase; text-align: center; }
                    .header .estb-line { font-size: 11px; font-weight: bold; text-align: center; margin: 2px 0; }
                    .header .date-line { font-size: 11px; font-weight: bold; text-align: right; margin-top: -15px; }
                    .header h3 { font-size: 13px; font-weight: bold; margin: 5px 0 2px; text-transform: uppercase; text-align: center; }
                    .meta-bar { display: flex; justify-content: space-between; font-size: 11px; font-weight: bold; border: 1.2px solid #000; padding: 4px 10px; background: #f8fafc; margin-bottom: 8px; }
                    table { width: 100%; border-collapse: collapse; table-layout: auto; }
                    th, td { border: 1.2px solid #000; padding: ${isTabulationStyle ? '4px 3px' : '5px 6px'}; font-size: ${isTabulationStyle ? '10px' : '11px'}; text-align: center; }
                    th { background-color: #f1f5f9; font-weight: bold; text-transform: uppercase; }
                    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 55px; padding: 0 25px; text-align: center; page-break-inside: avoid; }
                    .sig-block { text-align: center; width: 180px; }
                    .sig-line { width: 100%; border-top: 1.2px solid #000; margin-bottom: 4px; }
                    .sig-title { font-size: 11px; font-weight: bold; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>${instName}</h2>
                    <div class="estb-line">ESTB: 2014</div>
                    <div class="date-line">Date: ${examDate}</div>
                    <h3>${docSubtitle}</h3>
                </div>
                <div class="meta-bar">
                    <div>Class: ${sh.className}</div>
                    <div>Version: ${sh.version}</div>
                    <div>Total Candidates: ${list.length}</div>
                </div>
                <table>
                    <thead>
                        ${printType === 'public_notice' ? `
                            <tr>
                                <th style="width:10%; text-align:center;">SER</th>
                                <th style="width:20%; text-align:center;">INDEX NO</th>
                                <th style="text-align:left; padding-left:16px;">CANDIDATE NAME</th>
                                <th style="width:22%; text-align:center;">REMARKS</th>
                            </tr>
                        ` : `
                            <tr>
                                <th style="width:7%;">Ser</th>
                                <th style="width:12%;">Index No</th>
                                <th style="text-align:left; padding-left:12px;">Candidate Name</th>
                                <th style="width:14%;">Mobile</th>
                                ${isTabulationStyle ? writtenSubs.map(s => `<th>${s.toUpperCase()} (25)</th>`).join('') : ''}
                                ${isTabulationStyle && hasWritten ? '<th>Written (100)</th><th>80%</th>' : ''}
                                ${!isTabulationStyle && hasWritten ? '<th style="width:12%;">Written (80%)</th>' : ''}
                                ${hasViva ? '<th style="width:10%;">Viva (20)</th>' : ''}
                                <th style="${!isTabulationStyle ? 'width:13%;' : ''}">${grandTotalLabel}</th>
                                <th style="width:${isBlankRemarks ? '14%' : '11%'};">Remarks</th>
                            </tr>
                        `}
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
                <div class="footer">${sigsHtml}</div>
            </body>
            </html>
        `);
        doc.close();

        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        }, 400);
    };

    window.executeBatchAdmissionPrint = async function() {
        const selectedKeys = window.getSelectedBatchSheetKeys();
        if (selectedKeys.length === 0) {
            showToast("Please select at least one class for batch printing!", "error");
            return;
        }

        showToast(`Preparing batch print for ${selectedKeys.length} class(es)...`, "info");
        await loadAdmissionRemarksOverrides();

        const printType = document.getElementById('admPrintTypeSelect')?.value || 'tabulation_blank';
        const isTabulationStyle = printType.includes('tabulation');
        const isBlankRemarks = printType.includes('blank');

        const instName = admissionSettings.institutionName || 'CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT';
        const examHeading = admissionSettings.examHeading || `ADMISSION RESULT - ${admissionData.year || '2027'}`;
        const examDate = admissionData.examDate || '12 Dec 2026';

        const sigs = admissionSettings.signatures || [{ title: 'Committee' }, { title: 'VP (School)' }, { title: 'Principal' }];
        const sigsHtml = sigs.map(s => `
            <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-title">${s.title}</div>
            </div>
        `).join('');

        let batchHtmlPages = '';

        for (const sheetKey of selectedKeys) {
            const data = await window.fetchTabulatedDataForSheet(sheetKey);
            if (!data) continue;

            let list = [...data.tabulated];
            if (printType === 'public_notice') {
                list = list.filter(st => st.finalRemark === 'Qualified' || st.finalRemark === 'Waiting');
            }
            list.forEach((st, idx) => { st.printSer = idx + 1; });

            if (list.length === 0) continue;

            let rowsHtml = '';
            if (printType === 'public_notice') {
                list.forEach(st => {
                    rowsHtml += `
                        <tr>
                            <td style="text-align:center; font-weight:bold;">${st.printSer}</td>
                            <td style="text-align:center; font-weight:bold;">${st.indexNo}</td>
                            <td style="text-align:left; padding-left:16px; font-weight:bold;">${st.name}</td>
                            <td style="text-align:center; font-weight:bold;">${st.finalRemark}</td>
                        </tr>
                    `;
                });
            } else {
                list.forEach(st => {
                    const writtenDisplay = st.isAbsent ? '—' : (st.eightyPct != null ? st.eightyPct.toFixed(1) : (st.writtenSum != null ? st.writtenSum : '—'));
                    const vivaDisplay = st.isAbsent ? '—' : (st.vivaScore != null ? st.vivaScore : '—');
                    const grandDisplay = st.isAbsent ? 'Absent' : st.grandTotal.toFixed(1);
                    const remDisplay = isBlankRemarks ? '' : st.finalRemark;

                    rowsHtml += `
                        <tr>
                            <td style="text-align:center; font-weight:bold;">${st.printSer}</td>
                            <td style="text-align:center; font-weight:bold;">${st.indexNo}</td>
                            <td style="text-align:left; padding-left:12px; font-weight:600;">${st.name}</td>
                            <td style="text-align:center;">${st.mobile || '—'}</td>
                            ${isTabulationStyle ? data.writtenSubs.map(s => `<td style="text-align:center;">${st.scores[s] != null ? st.scores[s] : '—'}</td>`).join('') : ''}
                            ${isTabulationStyle && data.hasWritten ? `<td style="text-align:center; font-weight:bold;">${st.writtenSum != null ? st.writtenSum : '—'}</td><td style="text-align:center; font-weight:bold;">${st.eightyPct != null ? st.eightyPct.toFixed(1) : '—'}</td>` : ''}
                            ${!isTabulationStyle && data.hasWritten ? `<td style="text-align:center; font-weight:bold;">${writtenDisplay}</td>` : ''}
                            ${data.hasViva ? `<td style="text-align:center; font-weight:bold;">${vivaDisplay}</td>` : ''}
                            <td style="text-align:center; font-weight:bold; font-size:12px;">${grandDisplay}</td>
                            <td style="text-align:center; font-weight:bold; min-width:85px; height:24px;">${remDisplay}</td>
                        </tr>
                    `;
                });
            }

            let docSubtitle = examHeading;
            if (printType === 'tabulation_blank') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">COMPLETE TABULATION SHEET (ALL SUBJECT MARKS — BLANK REMARKS FOR AUTHORITY REVIEW)</span>';
            else if (printType === 'blank_remarks') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">OFFICIAL REVIEW SHEET - SUMMARY (BLANK REMARKS FOR MANUAL REVIEW)</span>';
            else if (printType === 'public_notice') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">LIST OF QUALIFIED &amp; WAITING CANDIDATES (OFFICIAL PUBLICATION)</span>';
            else if (printType === 'tabulation') docSubtitle += '<br><span style="font-size:11px; font-weight:bold;">COMPLETE TABULATION SHEET (ALL SUBJECT MARKS &amp; AUTO REMARKS)</span>';

            const tableTheadHtml = (printType === 'public_notice') ? `
                <tr>
                    <th style="width:10%; text-align:center;">SER</th>
                    <th style="width:20%; text-align:center;">INDEX NO</th>
                    <th style="text-align:left; padding-left:16px;">CANDIDATE NAME</th>
                    <th style="width:22%; text-align:center;">REMARKS</th>
                </tr>
            ` : `
                <tr>
                    <th style="width:7%;">Ser</th>
                    <th style="width:12%;">Index No</th>
                    <th style="text-align:left; padding-left:12px;">Candidate Name</th>
                    <th style="width:14%;">Mobile</th>
                    ${isTabulationStyle ? data.writtenSubs.map(s => `<th>${s.toUpperCase()} (25)</th>`).join('') : ''}
                    ${isTabulationStyle && data.hasWritten ? '<th>Written (100)</th><th>80%</th>' : ''}
                    ${!isTabulationStyle && data.hasWritten ? '<th style="width:12%;">Written (80%)</th>' : ''}
                    ${data.hasViva ? '<th style="width:10%;">Viva (20)</th>' : ''}
                    <th style="${!isTabulationStyle ? 'width:13%;' : ''}">${data.grandTotalLabel}</th>
                    <th style="width:${isBlankRemarks ? '14%' : '11%'};">Remarks</th>
                </tr>
            `;

            batchHtmlPages += `
                <div class="class-section-page">
                    <div class="header">
                        <h2>${instName}</h2>
                        <div class="estb-line">ESTB: 2014</div>
                        <div class="date-line">Date: ${examDate}</div>
                        <h3>${docSubtitle}</h3>
                    </div>
                    <div class="meta-bar">
                        <div>Class: <strong>${data.sh.className}</strong></div>
                        <div>Version: <strong>${data.sh.version}</strong></div>
                        <div>Total Candidates: <strong>${list.length}</strong></div>
                    </div>
                    <table>
                        <thead>${tableTheadHtml}</thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                    <div class="footer">${sigsHtml}</div>
                </div>
            `;
        }

        if (!batchHtmlPages) {
            showToast("No printable candidates found in selected classes!", "error");
            return;
        }

        const oldIframe = document.getElementById('adm-print-frame');
        if (oldIframe) oldIframe.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'adm-print-frame';
        iframe.style.cssText = 'position:fixed; left:-9999px; top:-9999px; width:210mm; height:297mm; border:none;';
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Batch Print - ${examHeading}</title>
                <style>
                    @page { size: ${isTabulationStyle ? 'A4 landscape' : 'A4 portrait'}; margin: 8mm 8mm 12mm 8mm; }
                    * { box-sizing: border-box; }
                    body { font-family: Arial, sans-serif; color: #000; margin: 0; padding: 0; }
                    .class-section-page { page-break-after: always; break-after: page; }
                    .class-section-page:last-child { page-break-after: auto; break-after: auto; }
                    .header { margin-bottom: 8px; border-bottom: 1.5px solid #000; padding-bottom: 5px; }
                    .header h2 { font-size: 15px; font-weight: bold; margin: 0 0 2px; text-transform: uppercase; text-align: center; }
                    .header .estb-line { font-size: 11px; font-weight: bold; text-align: center; margin: 2px 0; }
                    .header .date-line { font-size: 11px; font-weight: bold; text-align: right; margin-top: -15px; }
                    .header h3 { font-size: 13px; font-weight: bold; margin: 5px 0 2px; text-transform: uppercase; text-align: center; }
                    .meta-bar { display: flex; justify-content: space-between; font-size: 11px; font-weight: bold; border: 1.2px solid #000; padding: 4px 10px; background: #f8fafc; margin-bottom: 8px; }
                    table { width: 100%; border-collapse: collapse; table-layout: auto; }
                    th, td { border: 1.2px solid #000; padding: ${isTabulationStyle ? '4px 3px' : '5px 6px'}; font-size: ${isTabulationStyle ? '10px' : '11px'}; text-align: center; }
                    th { background-color: #f1f5f9; font-weight: bold; text-transform: uppercase; }
                    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 50px; padding: 0 25px; text-align: center; page-break-inside: avoid; }
                    .sig-block { text-align: center; width: 180px; }
                    .sig-line { width: 100%; border-top: 1.2px solid #000; margin-bottom: 4px; }
                    .sig-title { font-size: 11px; font-weight: bold; }
                </style>
            </head>
            <body>
                ${batchHtmlPages}
            </body>
            </html>
        `);
        doc.close();

        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        }, 500);
    };

    window.exportBatchAdmissionExcel = async function() {
        const selectedKeys = window.getSelectedBatchSheetKeys();
        if (selectedKeys.length === 0) {
            showToast("Please select at least one class for batch Excel export!", "error");
            return;
        }

        await loadSheetJS();
        await loadAdmissionRemarksOverrides();

        showToast(`Generating multi-sheet Excel for ${selectedKeys.length} class(es)...`, "info");

        const printType = document.getElementById('admPrintTypeSelect')?.value || 'tabulation_blank';
        const isTabulationStyle = printType.includes('tabulation');
        const isBlankRemarks = printType.includes('blank');

        const instName = admissionSettings.institutionName || 'CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT';
        const instSub = admissionSettings.institutionSub || 'ESTB: 2014';
        const examHeading = admissionSettings.examHeading || `ADMISSION RESULT - ${admissionData.year || '2027'}`;
        const examDate = admissionData.examDate || '12 Dec 2026';

        const wb = window.XLSX.utils.book_new();
        let addedSheetsCount = 0;

        for (const sheetKey of selectedKeys) {
            const data = await window.fetchTabulatedDataForSheet(sheetKey);
            if (!data) continue;

            let list = [...data.tabulated];
            if (printType === 'public_notice') {
                list = list.filter(st => st.finalRemark === 'Qualified' || st.finalRemark === 'Waiting');
            }
            list.forEach((st, idx) => { st.printSer = idx + 1; });

            if (list.length === 0) continue;

            const aoa = [];
            aoa.push([instName]);
            aoa.push([instSub, "", "", `Date: ${examDate}`]);
            aoa.push([examHeading]);
            aoa.push([`Class: ${data.sh.className}`, `Version: ${data.sh.version}`, `Total Candidates: ${list.length}`]);
            aoa.push([]);

            if (printType === 'public_notice') {
                const headers = ["Ser", "Index No", "Candidate Name", "Remarks"];
                aoa.push(headers);
                list.forEach(st => {
                    aoa.push([st.printSer, st.indexNo, st.name, st.finalRemark]);
                });
            } else {
                const headers = ["Ser", "Index No", "Candidate Name", "Mobile"];
                if (isTabulationStyle) {
                    data.writtenSubs.forEach(s => headers.push(s.toUpperCase() + " (25)"));
                    if (data.hasWritten) {
                        headers.push("Written Total (100)");
                        headers.push("80% of Written");
                    }
                } else {
                    if (data.hasWritten) headers.push("Written (80%)");
                }
                if (data.hasViva) headers.push("Viva (20)");
                headers.push(data.grandTotalLabel);
                headers.push("Remarks");
                aoa.push(headers);

                list.forEach(st => {
                    const writtenDisplay = st.isAbsent ? '' : (st.eightyPct != null ? st.eightyPct : (st.writtenSum != null ? st.writtenSum : ''));
                    const vivaDisplay = st.isAbsent ? '' : (st.vivaScore != null ? st.vivaScore : '');
                    const grandVal = st.isAbsent ? 'Absent' : st.grandTotal;
                    const remVal = isBlankRemarks ? '' : st.finalRemark;

                    const row = [st.printSer, st.indexNo, st.name, st.mobile || ''];
                    if (isTabulationStyle) {
                        data.writtenSubs.forEach(s => { row.push(st.scores[s] != null ? st.scores[s] : ''); });
                        if (data.hasWritten) {
                            row.push(st.isAbsent ? '' : (st.writtenSum != null ? st.writtenSum : ''));
                            row.push(writtenDisplay);
                        }
                    } else {
                        if (data.hasWritten) row.push(writtenDisplay);
                    }
                    if (data.hasViva) row.push(vivaDisplay);
                    row.push(grandVal);
                    row.push(remVal);
                    aoa.push(row);
                });
            }

            aoa.push([]);
            aoa.push([]);

            const sigs = admissionSettings.signatures || [{ title: 'Committee' }, { title: 'VP (School)' }, { title: 'Principal' }];
            const totalCols = aoa[5] ? aoa[5].length : 5;
            const sigLineRow = new Array(totalCols).fill("");
            const sigTitleRow = new Array(totalCols).fill("");
            const midCol = Math.floor(totalCols / 2);

            sigLineRow[0] = "__________________________";
            sigTitleRow[0] = sigs[0] ? sigs[0].title : "Committee";
            sigLineRow[midCol] = "__________________________";
            sigTitleRow[midCol] = sigs[1] ? sigs[1].title : "VP (School)";
            sigLineRow[totalCols - 1] = "__________________________";
            sigTitleRow[totalCols - 1] = sigs[2] ? sigs[2].title : "Principal";

            aoa.push(sigLineRow);
            aoa.push(sigTitleRow);

            const ws = window.XLSX.utils.aoa_to_sheet(aoa);
            ws['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(totalCols - 1, 3) } },
                { s: { r: 2, c: 0 }, e: { r: 2, c: Math.max(totalCols - 1, 3) } }
            ];

            ws['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 28 }, { wch: 16 }];
            for (let c = 4; c < totalCols; c++) ws['!cols'].push({ wch: 13 });

            const tabName = (data.sh.className + " " + (data.sh.version || "")).replace(/[^a-zA-Z0-9 ]/g, '').trim().slice(0, 31) || `Class_${sheetKey}`;
            window.XLSX.utils.book_append_sheet(wb, ws, tabName);
            addedSheetsCount++;
        }

        if (addedSheetsCount === 0) {
            showToast("No data to export!", "error");
            return;
        }

        window.XLSX.writeFile(wb, `Admission_Master_AllClasses_${printType}_${admissionData.year || '2027'}.xlsx`);
        showToast(`Master Excel workbook exported with ${addedSheetsCount} class sheet(s)!`, "success");
    };

    // TAB 6 SETTINGS & SIGNATURES ENGINE
    async function loadAdmissionSettings() {
        try {
            const year = admissionData.year || '2027';
            const res = await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_settings/${year}.json`);
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data === 'object') {
                    admissionSettings = { ...admissionSettings, ...data };
                }
            }
        } catch (e) {
            console.warn("Settings fetch note:", e);
        }
        renderAdmissionSettingsView();
    }

    function renderAdmissionSettingsView() {
        const nameEl = document.getElementById('admSettingInstName');
        const subEl = document.getElementById('admSettingInstSub');
        const headEl = document.getElementById('admSettingExamHeading');
        if (nameEl && admissionSettings.institutionName) nameEl.value = admissionSettings.institutionName;
        if (subEl && admissionSettings.institutionSub) subEl.value = admissionSettings.institutionSub;
        if (headEl && admissionSettings.examHeading) headEl.value = admissionSettings.examHeading;

        renderSignaturesEditorList();
    }

    function renderSignaturesEditorList() {
        const container = document.getElementById('admSignaturesListContainer');
        if (!container) return;

        const sigs = admissionSettings.signatures || [];
        container.innerHTML = sigs.map((s, idx) => `
            <div style="display:flex; align-items:center; gap:10px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:50px; padding:6px 16px;">
                <span style="font-weight:800; color:#2563eb; font-size:0.85rem;">#${idx + 1}</span>
                <input type="text" class="adm-control adm-sig-input" data-idx="${idx}" value="${s.title}" style="height:36px; font-size:0.88rem; flex:1;" placeholder="Enter Designation / Signatory Title (e.g. Committee, Principal)">
                <button type="button" onclick="window.removeAdmissionSignatureRow(${idx})" style="width:32px; height:32px; border-radius:50%; border:1px solid #cbd5e1; background:#fff; color:#dc2626; cursor:pointer;" title="Remove Signature">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    window.addAdmissionSignatureRow = function() {
        if (!admissionSettings.signatures) admissionSettings.signatures = [];
        admissionSettings.signatures.push({
            id: Date.now(),
            title: 'Designated Authority'
        });
        renderSignaturesEditorList();
    };

    window.removeAdmissionSignatureRow = function(idx) {
        if (admissionSettings.signatures && admissionSettings.signatures.length > 1) {
            admissionSettings.signatures.splice(idx, 1);
            renderSignaturesEditorList();
        } else {
            showToast("At least one signatory is required!", "error");
        }
    };

    window.saveAdmissionSettingsToCloud = async function() {
        const year = admissionData.year || '2027';

        admissionSettings.institutionName = document.getElementById('admSettingInstName')?.value.trim() || admissionSettings.institutionName;
        admissionSettings.institutionSub = document.getElementById('admSettingInstSub')?.value.trim() || admissionSettings.institutionSub;
        admissionSettings.examHeading = document.getElementById('admSettingExamHeading')?.value.trim() || admissionSettings.examHeading;

        const sigInputs = document.querySelectorAll('.adm-sig-input');
        const updatedSigs = [];
        sigInputs.forEach((inp, i) => {
            const val = inp.value.trim();
            if (val) updatedSigs.push({ id: i + 1, title: val });
        });
        if (updatedSigs.length > 0) admissionSettings.signatures = updatedSigs;

        try {
            await fetch(`${FIREBASE_BASE_URL}/cpscl_admission_settings/${year}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(admissionSettings)
            });
            showToast("Settings & Signatures saved successfully!", "success");
            window.onAdmissionPrintConfigChange();
        } catch (e) {
            showToast("Failed to save settings: " + e.message, "error");
        }
    };

    // TAB SWITCHING (6 TABS SUPPORT)
    window.switchAdmissionTab = function (tabKey) {
        ['tab1', 'tab2', 'tab3', 'tab4', 'tab5', 'tab6', 'tab7'].forEach((t, i) => {
            const idx = i + 1;
            const btn = document.getElementById(`admTabBtn${idx}`);
            const content = document.getElementById(`admTabContent${idx}`);
            if (btn) btn.classList.toggle('active', tabKey === t);
            if (content) {
                content.style.display = tabKey === t ? 'block' : 'none';
                content.classList.toggle('active', tabKey === t);
            }
        });
        if (tabKey === 'tab2') renderAdmissionDutyTable();
        if (tabKey === 'tab3') renderAdminMarksEntryView();
        if (tabKey === 'tab4') renderAdmissionTabulationView();
        if (tabKey === 'tab5') renderAdmissionPrintView();
        if (tabKey === 'tab6') renderAdmissionSettingsView();
        if (tabKey === 'tab7') window.renderAdmissionLockView();
    };

    
    // ========================================================
    // TAB 7: ADMISSION EXAM & CLASS LOCK ENGINE (100% AUTHORIZED CLOUD PATHS)
    // ========================================================
    let admLockCache = {};

    window.renderAdmissionLockView = async function() {
        const tbody = document.getElementById('admClassLockTableTbody');
        const masterBtnBox = document.getElementById('admMasterLockBtnContainer');
        const masterBanner = document.getElementById('admMasterLockStatusBanner');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:25px; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Checking cloud lock status...</td></tr>`;

        const year = admissionData.year || '2027';
        try {
            const [res1, res2] = await Promise.all([
                fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}/_lockStatus.json`).catch(() => null),
                fetch(`${FIREBASE_BASE_URL}/cpscl_admission_exams/${year}/lockStatus.json`).catch(() => null)
            ]);
            let cloudLock = {};
            if (res1 && res1.ok) cloudLock = (await res1.json()) || {};
            if (!cloudLock || Object.keys(cloudLock).length === 0) {
                if (res2 && res2.ok) cloudLock = (await res2.json()) || {};
            }
            admLockCache = cloudLock || {};
        } catch (e) {
            admLockCache = {};
        }

        const isGlobalLocked = Boolean(admLockCache._global);

        // Render Master Banner & Action Button
        if (masterBanner) {
            if (isGlobalLocked) {
                masterBanner.style.background = "#fef2f2";
                masterBanner.style.border = "1.5px solid #fca5a5";
                masterBanner.style.color = "#991b1b";
                masterBanner.innerHTML = `
                    <div style="display:flex; align-items:center; gap:10px;">
                        <i class="fa-solid fa-lock" style="font-size:1.4rem;"></i>
                        <div>
                            <div>ALL EXAM EVALUATION IS CURRENTLY LOCKED</div>
                            <div style="font-size:0.78rem; font-weight:600; color:#b91c1c; margin-top:2px;">No teachers across all classes can edit marks. Final results are frozen.</div>
                        </div>
                    </div>`;
            } else {
                masterBanner.style.background = "#ecfdf5";
                masterBanner.style.border = "1.5px solid #a7f3d0";
                masterBanner.style.color = "#065f46";
                masterBanner.innerHTML = `
                    <div style="display:flex; align-items:center; gap:10px;">
                        <i class="fa-solid fa-lock-open" style="font-size:1.4rem;"></i>
                        <div>
                            <div>GLOBAL ADMISSION STATUS: OPEN FOR EVALUATION</div>
                            <div style="font-size:0.78rem; font-weight:600; color:#047857; margin-top:2px;">Teachers can enter marks for active classes. Finished classes can be locked below.</div>
                        </div>
                    </div>`;
            }
        }

        if (masterBtnBox) {
            if (isGlobalLocked) {
                masterBtnBox.innerHTML = `
                    <button type="button" class="adm-btn-submit" onclick="window.toggleMasterAdmissionLock(false)" style="background:#059669 !important;">
                        <i class="fa-solid fa-lock-open"></i> Unlock All Classes
                    </button>`;
            } else {
                masterBtnBox.innerHTML = `
                    <button type="button" class="adm-btn-submit" onclick="window.toggleMasterAdmissionLock(true)" style="background:#dc2626 !important;">
                        <i class="fa-solid fa-lock"></i> Lock Entire Admission Exam
                    </button>`;
            }
        }

        // Render Class-wise table
        const sheets = admissionData.sheets || {};
        const sheetKeys = Object.keys(sheets);

        if (sheetKeys.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:25px; color:#94a3b8;">No class sheets found. Ingest workbook in Tab 1 first.</td></tr>`;
            return;
        }

        tbody.innerHTML = sheetKeys.map(k => {
            const sh = sheets[k];
            const isClassLocked = isGlobalLocked || Boolean(admLockCache[k]);

            const statusBadge = isClassLocked
                ? `<span style="background:#fef2f2; color:#dc2626; font-weight:800; font-size:0.78rem; padding:4px 12px; border-radius:50px; border:1px solid #fca5a5;"><i class="fa-solid fa-lock"></i> Locked</span>`
                : `<span style="background:#ecfdf5; color:#059669; font-weight:800; font-size:0.78rem; padding:4px 12px; border-radius:50px; border:1px solid #a7f3d0;"><i class="fa-solid fa-lock-open"></i> Active</span>`;

            const actionBtn = isClassLocked
                ? `<button type="button" onclick="window.toggleAdmissionClassLock('${k}', false)" style="background:#ecfdf5; color:#059669; border:1.5px solid #a7f3d0; border-radius:50px; padding:6px 16px; font-weight:700; font-size:0.82rem; cursor:pointer;" title="Click to open this class for editing">
                     <i class="fa-solid fa-lock-open"></i> Click to Unlock
                   </button>`
                : `<button type="button" onclick="window.toggleAdmissionClassLock('${k}', true)" style="background:#fef2f2; color:#dc2626; border:1.5px solid #fca5a5; border-radius:50px; padding:6px 16px; font-weight:700; font-size:0.82rem; cursor:pointer;" title="Click to freeze marks for this class">
                     <i class="fa-solid fa-lock"></i> Click to Lock
                   </button>`;

            return `
                <tr>
                    <td>
                        <strong style="color:#0f172a; font-size:0.92rem;">${sh.className}</strong><br>
                        <span style="font-size:0.78rem; color:#64748b; font-weight:700;">Track: ${sh.version} (${sh.sheetName})</span>
                    </td>
                    <td style="text-align:center;">
                        <span style="font-weight:800; color:#2563eb; background:#eff6ff; padding:3px 12px; border-radius:50px; border:1px solid #bfdbfe;">${(sh.students || []).length}</span>
                    </td>
                    <td style="text-align:center;">${statusBadge}</td>
                    <td style="text-align:center;">${actionBtn}</td>
                </tr>
            `;
        }).join('');
    };

    window.toggleAdmissionClassLock = async function(sheetKey, lockState) {
        const year = admissionData.year || '2027';
        admLockCache[sheetKey] = lockState;
        try {
            await Promise.all([
                fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}/_lockStatus/${sheetKey}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(lockState)
                }),
                fetch(`${FIREBASE_BASE_URL}/cpscl_admission_exams/${year}/lockStatus/${sheetKey}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(lockState)
                }).catch(() => {})
            ]);
            showToast(lockState ? `Locked ${sheetKey} permanently!` : `Unlocked ${sheetKey}!`, lockState ? "error" : "success");
            await window.renderAdmissionLockView();
        } catch (e) {
            showToast("Failed to update lock state: " + e.message, "error");
        }
    };

    window.toggleMasterAdmissionLock = async function(lockState) {
        const year = admissionData.year || '2027';
        const examId = `ADMISSION_${year}`;
        admLockCache._global = lockState;
        try {
            await Promise.all([
                fetch(`${FIREBASE_BASE_URL}/admission_teacher_assignments/${year}/_lockStatus/_global.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(lockState)
                }),
                fetch(`${FIREBASE_BASE_URL}/cpscl_admission_exams/${year}/lockStatus/_global.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(lockState)
                }),
                fetch(`${FIREBASE_BASE_URL}/cpscl_exams/${examId}/status.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(lockState ? 'Locked' : 'Active')
                })
            ]);
            showToast(lockState ? "All Admission evaluation LOCKED across all classes!" : "All classes UNLOCKED for evaluation!", lockState ? "error" : "success");
            await window.renderAdmissionLockView();
        } catch (e) {
            showToast("Failed to update master lock: " + e.message, "error");
        }
    };

    function init() {
        injectAdmissionStyles();
        injectAdmissionSidebar();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 300);
    }
})();