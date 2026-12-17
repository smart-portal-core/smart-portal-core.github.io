/* ==========================================================================
   MODULE: CPSCL
   SUB-SECTION: Live Tabulation & Result Sheet Engine (Full Master Pro)
   Path: cpscl/live_tabulation_manager.js
   Architecture: Zero Hardcoding | Dynamic Subject Merging | Color Badges
   Sorting: Pure Merit Ordering | Dynamic Accurate Totals | In-Memory Cache
   ========================================================================== */

(function () {
    console.log("Loading CPSCL Live Tabulation Master Engine (Merged Mutually Exclusive Subjects & Dynamic Totals Active)...");

    // In-Memory Fast Caches for Smooth Switching
    let memoryExamsCache = [];
    let memoryStudentsCache = null;
    let memoryOverridesCache = null;
    let memoryMarksCache = {}; // Key: `${examId}_${subKey}`

    // 1. Dynamic Short Code Resolver (Strict Zero-Hardcoding)
    function resolveDynamicShortCode(subName) {
        if (!subName) return '';
        if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.getSubject === 'function') {
            const item = window.CPSCL_MASTER.getSubject(subName);
            if (item && item.code) return item.code;
        }
        // Dynamic fallback for any unknown/custom subject without hardcoding
        const words = subName.trim().split(/\s+/);
        if (words.length > 1) {
            return words.map(w => w[0]).join('').toUpperCase().substring(0, 4);
        }
        return subName.substring(0, 4);
    }

    // 2. Dynamic Subject Classification for Mutually Exclusive Slots
    function getSubjectClassification(subName) {
        const meta = (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.getSubject === 'function')
            ? window.CPSCL_MASTER.getSubject(subName)
            : null;

        const code = (meta && meta.code) ? meta.code : resolveDynamicShortCode(subName);
        const subLower = String(subName || '').toLowerCase();
        const typeLower = String(meta?.type || meta?.category || meta?.group || meta?.subjectType || '').toLowerCase();
        const audience = String(meta?.audience || meta?.religion || '').toLowerCase();

        // Check Religion slot
        const isReligion = typeLower === 'religion' ||
            ['muslim', 'islam', 'hindu', 'hinduism', 'christian', 'buddhist'].includes(audience) ||
            /\b(religion|islam|hindu|hinduism|buddhist|christian|moral\s*edu)\b/i.test(subLower) ||
            /\b(ime|hme|bme|cme)\b/i.test(code);

        // Check Elective / 4th Subject slot
        const isElective = typeLower === 'elective' ||
            typeLower === 'optional' ||
            typeLower === '4th_subject' ||
            meta?.isElective === true ||
            meta?.isOptional === true ||
            /\b(higher\s*math|agriculture|home\s*sc|optional|elective|4th\s*sub)\b/i.test(subLower) ||
            /\b(hm|agri|ag|hs)\b/i.test(code);

        let groupKey = 'common_' + subName;
        let groupLabel = code;
        let groupType = 'common';

        if (isReligion) {
            groupKey = 'group_religion';
            groupLabel = 'IME / HME';
            groupType = 'religion';
        } else if (isElective) {
            groupKey = 'group_elective';
            groupLabel = 'HM / Agri';
            groupType = 'elective';
        }

        return {
            name: subName,
            code,
            groupKey,
            groupLabel,
            groupType,
            meta
        };
    }

    // 3. Dynamic Cell Badge Generator for Mutually Exclusive Subjects (Color Only, No Text Suffix)
    function getSubjectBadge(score, code, subName) {
        if (score === '-' || score === null || score === undefined) return '-';

        const codeUpper = String(code || '').toUpperCase().trim();
        const nameLower = String(subName || '').toLowerCase().trim();

        let mainColor = '#0f172a';

        if (codeUpper === 'HM' || nameLower.includes('higher math')) {
            mainColor = '#2563eb'; // Blue for Higher Mathematics
        } else if (codeUpper === 'AGRI' || codeUpper === 'AG' || nameLower.includes('agriculture')) {
            mainColor = '#059669'; // Emerald Green for Agriculture Studies
        } else if (codeUpper === 'IME' || nameLower.includes('islam')) {
            mainColor = '#059669'; // Emerald Green for Islam & Moral Education
        } else if (codeUpper === 'HME' || nameLower.includes('hindu')) {
            mainColor = '#d97706'; // Orange / Saffron for Hindu Religion
        } else if (codeUpper === 'HS' || nameLower.includes('home sc')) {
            mainColor = '#d97706';
        } else {
            const colors = ['#7c3aed', '#0891b2', '#db2777'];
            let hash = 0;
            for (let i = 0; i < codeUpper.length; i++) hash = (hash * 31 + codeUpper.charCodeAt(i)) % colors.length;
            mainColor = colors[hash];
        }

        return `<span style="color:${mainColor}; font-weight:800;">${score}</span>`;
    }

    // 4. Extract Raw Score from Multi-Format Cloud Data Without Double Summing
    function extractStudentRawScore(rec) {
        if (rec === null || rec === undefined) return null;
        if (typeof rec === 'number') return rec;
        if (typeof rec === 'string' && rec.trim() !== '' && !isNaN(Number(rec))) return parseFloat(rec);
        if (typeof rec === 'object') {
            if (rec.rawMark !== null && rec.rawMark !== undefined && String(rec.rawMark).trim() !== '') {
                return parseFloat(rec.rawMark);
            }
            if (rec.total !== null && rec.total !== undefined && String(rec.total).trim() !== '') {
                return parseFloat(rec.total);
            }
            let partSum = 0;
            let hasPart = false;
            ['cq', 'mcq', 'practical'].forEach(field => {
                if (rec[field] !== null && rec[field] !== undefined && String(rec[field]).trim() !== '') {
                    const parsed = parseFloat(rec[field]);
                    if (!isNaN(parsed)) {
                        partSum += parsed;
                        hasPart = true;
                    }
                }
            });
            if (hasPart) return partSum;
        }
        return null;
    }

    // 5. সাইডবারে Exam Manager ড্রপডাউনে "Live Tabulation" মেনু ইনজেক্ট করা
    function injectLiveTabulationSidebar() {
        const examSubmenu = document.getElementById('trust-exam-submenu-items');
        if (!examSubmenu) {
            setTimeout(injectLiveTabulationSidebar, 200);
            return;
        }

        if (document.getElementById('sub-link-live-tabulation')) return;

        const li = document.createElement('li');
        li.innerHTML = `
            <a class="trust-sub-link" id="sub-link-live-tabulation" onclick="window.switchCPSCLExamSubTab(this, 'live-tabulation')">
                <span class="trust-sub-indicator"></span>
                <span>Live Tabulation</span>
            </a>
        `;
        examSubmenu.appendChild(li);
    }

    // 6. switchCPSCLExamSubTab হুক করে Live Tabulation ভিউ লোড করা
    const prevSwitch = window.switchCPSCLExamSubTab;
    window.switchCPSCLExamSubTab = function (element, tabKey) {
        if (typeof prevSwitch === 'function') {
            prevSwitch(element, tabKey);
        }

        if (tabKey === 'live-tabulation') {
            document.querySelectorAll('.trust-sub-link').forEach(link => link.classList.remove('active'));
            if (element) element.classList.add('active');

            document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
            const topTitle = document.getElementById('top-title');

            let view = document.getElementById('cpscl-live-tabulation-main-view');
            if (!view) {
                const mainWrapper = document.querySelector('.main-wrapper');
                if (mainWrapper) {
                    view = document.createElement('div');
                    view.className = 'view-panel active';
                    view.id = 'cpscl-live-tabulation-main-view';
                    mainWrapper.appendChild(view);
                }
            } else {
                view.classList.add('active');
            }

            if (topTitle) topTitle.innerText = "CPSCL Academic ERP – Live Tabulation";

            renderTabulationContainer();
            syncDataAndPopulateExams();
        }
    };

    // 7. স্ক্রিন ও স্টাইল ইনজেকশন
    function injectTabulationStyles() {
        if (document.getElementById('cpscl-tabulation-scoped-styles')) return;
        const style = document.createElement('style');
        style.id = 'cpscl-tabulation-scoped-styles';
        style.innerHTML = `
            .tab-wrapper { padding: 15px 5px; font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #17233c; }
            .tab-head-card { background: #fff; border: 1.5px solid #e2e8f0; border-radius: 50px !important; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.03); flex-wrap: wrap; gap: 12px; }
            .tab-head-card h1 { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 10px; }
            .tab-head-card h1 i { color: #2563eb; }
            .tab-badge-sync { font-size: 11px; font-weight: 700; background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; padding: 5px 16px; border-radius: 50px !important; }

            .tab-filter-bar { background: #fff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 16px 20px; display: grid; grid-template-columns: 1.5fr 1fr 1fr auto; gap: 14px; margin-bottom: 20px; align-items: flex-end; }
            .tab-filter-group label { display: block; font-size: 12px; font-weight: 700; color: #64748b; margin-bottom: 6px; }
            .tab-filter-group select, .tab-filter-group input { width: 100%; height: 40px; border: 1.5px solid #cbd5e1; border-radius: 50px !important; padding: 0 16px; font-size: 13px; font-weight: 600; outline: none; background: #fff; color: #1e293b; }
            
            .tab-btn-pill { height: 40px; padding: 0 18px; border-radius: 50px !important; font-size: 13px; font-weight: 700; cursor: pointer; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 7px; transition: all 0.2s; text-decoration: none; }
            .tab-btn-primary { background: #2563eb; color: #fff; box-shadow: 0 2px 8px rgba(37,99,235,0.25); }
            .tab-btn-primary:hover { background: #1d4ed8; }
            .tab-btn-outline { background: #fff; border: 1.5px solid #cbd5e1; color: #334155; }
            .tab-btn-outline:hover { background: #f8fafc; border-color: #94a3b8; }
            .tab-btn-signature { background: #f1f5f9; border: 1.5px solid #cbd5e1; color: #475569; }
            .tab-btn-signature:hover { background: #e2e8f0; color: #0f172a; }

            .tab-sheet-panel { background: #fff; border: 1.5px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.02); }
            .tab-sheet-topbar { padding: 14px 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; background: #fcfdfe; }
            
            /* অফিশিয়াল হেডার ডিজাইন */
            .tab-heading-area { text-align: center; padding: 18px 20px 8px; color: #111; }
            .tab-heading-area h2 { font-size: 17px; font-weight: 800; margin: 0 0 4px; text-transform: uppercase; color: #000; letter-spacing: 0.3px; }
            .tab-heading-area h3.class-title { font-size: 14px; font-weight: 700; margin: 2px 0; color: #2563eb; }
            .tab-heading-area h3.exam-title { font-size: 13.5px; font-weight: 700; margin: 2px 0; color: #111; }
            .tab-heading-area h4.group-title { font-size: 13px; font-weight: 700; margin: 2px 0 0; color: #334155; }
            .tab-heading-area .tab-date-line { text-align: right; margin-top: 6px; font-size: 12px; font-weight: 700; color: #222; }

            .tab-table-wrap { overflow-x: auto; padding: 0 15px 15px; }
            .tab-table { width: 100%; border-collapse: collapse; min-width: 650px; }
            .tab-table th { background: #fbe7d9 !important; color: #111 !important; border: 1px solid #202020 !important; font-size: 12px; font-weight: 700; text-align: center; padding: 6px 4px; white-space: nowrap; }
            .tab-table th small { font-size: 10px; font-weight: 600; color: #333; }
            .tab-table td { border: 1px solid #202020 !important; padding: 5px 6px; font-size: 12px; text-align: center; color: #111; }
            .tab-table td.name-col { text-align: left; font-weight: 600; white-space: nowrap !important; padding-left: 10px; }
            .tab-table td.total-col { font-weight: 800; background: #fdfaf6; }

            /* সিগনেচার ব্লক ডিজাইন */
            .tab-signature-container { display: flex; justify-content: space-around; align-items: flex-end; margin-top: 50px; padding: 0 20px 20px; page-break-inside: avoid; }
            .tab-sig-item { text-align: center; min-width: 170px; }
            .tab-sig-space { height: 50px; }
            .tab-sig-line { width: 100%; border-top: 1.5px solid #000; margin-bottom: 5px; }
            .tab-sig-label { font-size: 12px; font-weight: 700; color: #000; }

            /* সিগনেচার সেটিংস মোডাল */
            .sig-modal-backdrop { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 100000; display: none; align-items: center; justify-content: center; }
            .sig-modal-box { background: #fff; border-radius: 16px; width: 90%; max-width: 460px; padding: 22px; box-shadow: 0 15px 35px rgba(0,0,0,0.25); }
            .sig-modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
            .sig-item-row { display: flex; gap: 8px; margin-bottom: 10px; align-items: center; }
            .sig-item-row input { flex: 1; height: 38px; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 0 12px; font-size: 13px; font-weight: 600; outline: none; }
            .sig-del-btn { width: 34px; height: 34px; border: none; background: #fee2e2; color: #dc2626; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        `;
        document.head.appendChild(style);
    }

    // 8. সিগনেচার তালিকা ম্যানেজমেন্ট
    const DEFAULT_SIGNATURES = ["Course Coordinator", "Vice Principal", "Principal"];

    window.getSavedSignatures = function() {
        try {
            const saved = localStorage.getItem('cpscl_tab_signatures');
            if (saved) return JSON.parse(saved);
        } catch(e){}
        return DEFAULT_SIGNATURES;
    };

    window.openSignatureConfigModal = function() {
        const modal = document.getElementById('cpscl-sig-modal');
        if (!modal) return;
        renderSignatureInputs();
        modal.style.display = 'flex';
    };

    window.closeSignatureConfigModal = function() {
        const modal = document.getElementById('cpscl-sig-modal');
        if (modal) modal.style.display = 'none';
    };

    function renderSignatureInputs() {
        const list = window.getSavedSignatures();
        const container = document.getElementById('sig-items-list');
        if (!container) return;
        container.innerHTML = '';

        list.forEach((sigText) => {
            const row = document.createElement('div');
            row.className = 'sig-item-row';
            row.innerHTML = `
                <input type="text" class="sig-input-val" value="${sigText}" placeholder="Enter designation (e.g. Principal)">
                <button type="button" class="sig-del-btn" onclick="window.removeSigRow(this)"><i class="fa-solid fa-trash"></i></button>
            `;
            container.appendChild(row);
        });
    }

    window.addSigRow = function() {
        const container = document.getElementById('sig-items-list');
        if (!container) return;
        const row = document.createElement('div');
        row.className = 'sig-item-row';
        row.innerHTML = `
            <input type="text" class="sig-input-val" value="" placeholder="New designation (e.g. Class Teacher)">
            <button type="button" class="sig-del-btn" onclick="window.removeSigRow(this)"><i class="fa-solid fa-trash"></i></button>
        `;
        container.appendChild(row);
    };

    window.removeSigRow = function(btn) {
        btn.closest('.sig-item-row').remove();
    };

    window.saveSignaturesFromModal = function() {
        const inputs = document.querySelectorAll('.sig-input-val');
        const updated = [];
        inputs.forEach(inp => {
            const val = inp.value.trim();
            if (val) updated.push(val);
        });

        localStorage.setItem('cpscl_tab_signatures', JSON.stringify(updated.length > 0 ? updated : DEFAULT_SIGNATURES));
        window.closeSignatureConfigModal();
        renderOnScreenSignatureBlock();
        if (window.showToast) window.showToast("সিগনেচার তালিকা সফলভাবে আপডেট হয়েছে!", "success");
    };

    function renderOnScreenSignatureBlock() {
        const sigContainer = document.getElementById('tabSignatureArea');
        if (!sigContainer) return;
        const list = window.getSavedSignatures();

        let sigHtml = '<div class="tab-signature-container">';
        list.forEach(sig => {
            sigHtml += `
                <div class="tab-sig-item">
                    <div class="tab-sig-space"></div>
                    <div class="tab-sig-line"></div>
                    <div class="tab-sig-label">${sig}</div>
                </div>
            `;
        });
        sigHtml += '</div>';
        sigContainer.innerHTML = sigHtml;
    }

    // 9. মূল কন্টেইনার তৈরি
    function renderTabulationContainer() {
        const view = document.getElementById('cpscl-live-tabulation-main-view');
        if (!view) return;

        view.innerHTML = `
            <div class="tab-wrapper">
                <div class="tab-head-card">
                    <div>
                        <h1><i class="fa-solid fa-chart-column"></i> CPSCL Academic ERP – Live Tabulation</h1>
                        <span style="font-size: 11px; color: #64748b; font-weight: 600;">Real-Time Marks Calculation, Merit Position & Portrait Print Sheet</span>
                    </div>
                    <span class="tab-badge-sync"><i class="fa-solid fa-bolt"></i> Live Calculation Mode</span>
                </div>

                <!-- Filters -->
                <div class="tab-filter-bar">
                    <div class="tab-filter-group">
                        <label>Select Examination</label>
                        <select id="tabSelectExam" onchange="window.onTabExamChange(this.value)">
                            <option value="">-- Loading Exams --</option>
                        </select>
                    </div>
                    <div class="tab-filter-group">
                        <label>Class</label>
                        <input type="text" id="tabDisplayClass" readonly placeholder="Class will auto load..." style="background:#f8fafc; font-weight:700;">
                    </div>
                    <div class="tab-filter-group">
                        <label>Group / Section</label>
                        <select id="tabSelectGroup" onchange="window.onTabGroupChange()">
                            <option value="ALL">All Groups</option>
                        </select>
                    </div>
                    <div>
                        <button type="button" class="tab-btn-pill tab-btn-primary" onclick="window.loadLiveTabulationData()">
                            <i class="fa-solid fa-filter"></i> View Results
                        </button>
                    </div>
                </div>

                <!-- Tabulation Sheet Panel -->
                <div class="tab-sheet-panel">
                    <div class="tab-sheet-topbar">
                        <div style="font-weight: 700; color: #1e293b; font-size: 0.95rem;">
                            <i class="fa-solid fa-table-list" style="color:#2563eb; margin-right:6px;"></i> Live Result & Tabulation Sheet
                        </div>
                        <div style="display: flex; gap: 8px;">
                            <button type="button" class="tab-btn-pill tab-btn-signature" onclick="window.openSignatureConfigModal()">
                                <i class="fa-solid fa-pen-nib"></i> Signatures
                            </button>
                            <button type="button" class="tab-btn-pill tab-btn-outline" onclick="window.printTabulationSheet()">
                                <i class="fa-solid fa-print"></i> Print
                            </button>
                            <button type="button" class="tab-btn-pill tab-btn-outline" onclick="window.printTabulationSheet()">
                                <i class="fa-solid fa-file-pdf"></i> Export PDF
                            </button>
                            <button type="button" class="tab-btn-pill tab-btn-primary" onclick="window.exportTabulationExcel()">
                                <i class="fa-solid fa-file-excel"></i> Export Excel
                            </button>
                        </div>
                    </div>

                    <!-- Print Sheet Area -->
                    <div id="tabPrintableArea">
                        <div class="tab-heading-area">
                            <h2>CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT</h2>
                            <h3 class="class-title" id="tabHeadingClass">---</h3>
                            <h3 class="exam-title" id="tabHeadingExam">---</h3>
                            <h4 class="group-title" id="tabHeadingGroup">Group: All</h4>
                            <p class="tab-date-line">Date: <span id="tabHeadingDate">---</span></p>
                        </div>

                        <div class="tab-table-wrap">
                            <table class="tab-table" id="tabMainTable">
                                <thead id="tabTableThead">
                                    <tr><th>Merit</th><th>Student ID</th><th>Student Name</th><th>Total</th></tr>
                                </thead>
                                <tbody id="tabTableTbody">
                                    <tr><td colspan="4" style="padding: 30px; color: #94a3b8;">Choose an examination above to view tabulation data.</td></tr>
                                </tbody>
                            </table>
                        </div>

                        <div id="tabSignatureArea"></div>
                    </div>
                </div>
            </div>

            <!-- সিগনেচার এডিট করার মোডাল -->
            <div id="cpscl-sig-modal" class="sig-modal-backdrop">
                <div class="sig-modal-box">
                    <div class="sig-modal-header">
                        <h3 style="margin:0; font-size: 1.1rem; font-weight:800; color: #0f172a;"><i class="fa-solid fa-signature" style="color:#2563eb;"></i> Signature Settings</h3>
                        <button type="button" onclick="window.closeSignatureConfigModal()" style="border:none; background:transparent; font-size:1.2rem; cursor:pointer; color:#64748b;">✕</button>
                    </div>
                    <p style="font-size: 12px; color: #64748b; margin-bottom: 14px;">প্রতিটি পদবি নিজের মতো পরিবর্তন, ডিলিট বা নতুন যোগ করতে পারেন:</p>
                    <div id="sig-items-list" style="max-height: 250px; overflow-y:auto; margin-bottom: 14px;"></div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <button type="button" onclick="window.addSigRow()" style="background:#eff6ff; color:#2563eb; border:1px dashed #bfdbfe; padding:8px 14px; border-radius:8px; font-weight:700; font-size:12px; cursor:pointer;">
                            <i class="fa-solid fa-plus"></i> Add Signature
                        </button>
                        <div style="display:flex; gap:8px;">
                            <button type="button" onclick="window.closeSignatureConfigModal()" style="background:#f1f5f9; border:none; padding:8px 14px; border-radius:8px; font-weight:700; font-size:12px; cursor:pointer;">Cancel</button>
                            <button type="button" onclick="window.saveSignaturesFromModal()" style="background:#2563eb; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-weight:700; font-size:12px; cursor:pointer;">Save</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        renderOnScreenSignatureBlock();
    }

    // 10. পরীক্ষা ও ক্লাসের তালিকা ক্লাউড থেকে সিঙ্ক
    function normalizeExamRecord(exam, fallbackId) {
        if (!exam || typeof exam !== 'object') return null;
        const id = exam.id || exam.examId || exam.exam_id || fallbackId;
        if (!id) return null;
        return {
            ...exam,
            id: String(id),
            name: exam.name || exam.examName || exam.exam_name || exam.title || '',
            class: exam.class || exam.className || exam.class_name || exam.grade || '',
            date: exam.date || exam.examDate || exam.exam_date || '',
            status: exam.status || exam.examStatus || exam.exam_status || ''
        };
    }

    function getExamRecords(data) {
        if (Array.isArray(data)) {
            return data.map(exam => normalizeExamRecord(exam)).filter(Boolean);
        }
        if (!data || typeof data !== 'object') return [];
        if (data.id || data.examId || data.exam_id) {
            const exam = normalizeExamRecord(data);
            return exam ? [exam] : [];
        }
        return Object.entries(data)
            .map(([key, exam]) => normalizeExamRecord(exam, key))
            .filter(Boolean);
    }

    function isSSC27Exam(exam) {
        const classInfo = String(exam && (exam.class || exam.className || exam.class_name || exam.grade) || '').toLowerCase();
        const metadata = String(exam && (exam.id || exam.session || exam.batch || exam.category || '') || '').toLowerCase();
        if (classInfo.includes('class 8') || classInfo.includes('eight scholarship')) return false;
        return /\bclass\s*10\b/.test(classInfo) ||
            /\bssc\b/.test(classInfo) ||
            metadata.includes('ssc27') ||
            metadata.includes('ssc 27');
    }

    function isClass8Exam(exam) {
        const classInfo = String(exam && (exam.class || exam.className || exam.class_name || '')).trim().toLowerCase();
        return !isSSC27Exam(exam) && (classInfo === 'eight scholarship batch-2026' ||
            /\bclass\s*8\b/.test(classInfo) || /\beight\b/.test(classInfo));
    }

    function getStudentId(student) {
        return String(student.std_id || student.student_id || student.id || '').trim();
    }

    function getStudentTrack(student) {
        const info = [
            student.department,
            student.student_category,
            student.studentCategory,
            student.academic_group,
            student.group,
            student.group_name,
            student.stream,
            student.sec
        ].filter(Boolean).join(' ').toLowerCase();
        if (/business|commerce|b\.?\s*studies/.test(info)) return 'business';
        if (/humanities|arts|\bhum\b/.test(info)) return 'humanities';
        return 'science';
    }

    function getStudentMeritRank(student) {
        const rank = Number(student.merit_rank || student.meritRank || student.overallRank || student.overall_rank || student.rank || student.merit_position);
        return Number.isFinite(rank) && rank > 0 ? rank : Number.POSITIVE_INFINITY;
    }

    function getConfiguredGroup(track, rank, exam) {
        const groups = Array.isArray(exam.groups) ? exam.groups : [];
        const trackGroups = groups.filter(group => {
            const name = String(group.name || '').toLowerCase();
            return track === 'business'
                ? /business|commerce|b\.?\s*studies/.test(name)
                : track === 'humanities'
                    ? /humanities|arts|\bhum\b/.test(name)
                    : /science/.test(name);
        });
        const match = trackGroups.find(group => {
            const from = Number.parseInt(group.from, 10);
            const to = Number.parseInt(group.to, 10);
            return Number.isFinite(from) && rank >= from && (!Number.isFinite(to) || rank <= to);
        });
        return match ? match.name : (trackGroups[0] ? trackGroups[0].name : 'Unassigned');
    }

    async function syncDataAndPopulateExams() {
        try {
            const localEx = localStorage.getItem('cpscl_exams_registry');
            if (localEx) memoryExamsCache = getExamRecords(JSON.parse(localEx));
        } catch (error) {
            console.warn("Local exam registry cache could not be read:", error);
        }

        if (window.getDatabase && window.ref && window.get) {
            const db = window.getDatabase();
            const cloudExams = new Map();
            try {
                const snap = await window.get(window.ref(db, 'cpscl_exams'));
                if (snap.exists()) {
                    getExamRecords(snap.val()).forEach(exam => {
                        cloudExams.set(String(exam.id), exam);
                    });
                }
                memoryExamsCache = Array.from(cloudExams.values());
                localStorage.setItem('cpscl_exams_registry', JSON.stringify(memoryExamsCache));
            } catch (error) {
                console.warn("Exam registry read failed for cpscl_exams:", error);
            }
        }

        const examSelect = document.getElementById('tabSelectExam');
        if (!examSelect) return;

        examSelect.innerHTML = '<option value="">-- Select an Exam --</option>';
        if (memoryExamsCache.length === 0) {
            examSelect.innerHTML = '<option value="">-- No Exams Configured --</option>';
            return;
        }

        memoryExamsCache.forEach(ex => {
            examSelect.innerHTML += `<option value="${ex.id}">${ex.name} (${ex.class})</option>`;
        });

        const preferredExam = memoryExamsCache.find(exam =>
            isSSC27Exam(exam) && /^daily\s+test\s*[-–]?\s*0?1$/i.test(String(exam.name || '').trim())
        ) || memoryExamsCache.find(isSSC27Exam);
        if (preferredExam) {
            examSelect.value = preferredExam.id;
            window.onTabExamChange(preferredExam.id);
        } else {
            examSelect.value = '';
        }
    }

    // 11. গ্রুপ ড্রপডাউন পরিবর্তন হ্যান্ডলার (Instant Smooth Spinner Feedback)
    window.onTabGroupChange = function() {
        const tbody = document.getElementById('tabTableTbody');
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="12" style="text-align:center; padding:35px; color:#64748b; font-weight:700;"><i class="fa-solid fa-circle-notch fa-spin" style="color:#2563eb; margin-right:8px; font-size:1.3rem;"></i> Loading Group Students &amp; Marks...</td></tr>`;
        }
        setTimeout(() => {
            window.loadLiveTabulationData();
        }, 15);
    };

    // 12. পরীক্ষা পরিবর্তন হলে ক্লাস ও গ্রুপ ড্রপডাউন রিফ্রেশ
    window.onTabExamChange = function(examId) {
        const exam = memoryExamsCache.find(x => x.id === examId);
        const classInp = document.getElementById('tabDisplayClass');
        const grpSelect = document.getElementById('tabSelectGroup');

        if (!exam) return;

        if (classInp) classInp.value = exam.class || 'N/A';

        if (grpSelect) {
            grpSelect.innerHTML = '<option value="ALL">All Groups</option>';
            const groupSet = new Set();
            if (exam.groups && exam.groups.length > 0) {
                exam.groups.forEach(g => { if (g.name) groupSet.add(g.name.trim()); });
            } else if (isClass8Exam(exam)) {
                groupSet.add("Group A");
                groupSet.add("Group B");
            }

            try {
                const overrides = JSON.parse(localStorage.getItem('cpscl_exam_group_overrides') || '{}');
                if (groupSet.size === 0 && overrides[exam.id]) {
                    Object.values(overrides[exam.id]).forEach(ovG => groupSet.add(ovG));
                }
            } catch(e){}

            groupSet.forEach(g => {
                grpSelect.innerHTML += `<option value="${g}">${g}</option>`;
            });
        }

        window.loadLiveTabulationData();
    };

    // 13. গ্রুপ নির্ধারণের হেল্পার
    function determineStudentGroup(st, meritRank, exam, overrides, trackRank) {
        const studentId = getStudentId(st);

        if (overrides && overrides[exam.id] && overrides[exam.id][studentId]) {
            return overrides[exam.id][studentId];
        }

        if (isSSC27Exam(exam)) {
            return getConfiguredGroup(getStudentTrack(st), trackRank, exam);
        }

        if (isClass8Exam(exam)) {
            return meritRank <= 40 ? "Group A" : "Group B";
        }

        return 'Unassigned';
    }

    // 14. লাইভ ট্যাবুলেশন ডাটা লোড ও গণনা ইঞ্জিন (Merged Mutually Exclusive Subjects & Dynamic Totals)
    window.loadLiveTabulationData = async function() {
        const examSelect = document.getElementById('tabSelectExam');
        const grpSelect = document.getElementById('tabSelectGroup');
        const thead = document.getElementById('tabTableThead');
        const tbody = document.getElementById('tabTableTbody');

        if (!examSelect || !examSelect.value) return;

        // Instant Visual Feedback
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="12" style="text-align:center; padding:35px; color:#64748b; font-weight:700;"><i class="fa-solid fa-circle-notch fa-spin" style="color:#2563eb; margin-right:8px; font-size:1.3rem;"></i> Loading Group Students &amp; Marks...</td></tr>`;
        }

        // Allow microtask repaint
        await new Promise(r => setTimeout(r, 10));

        const examId = examSelect.value;
        const exam = memoryExamsCache.find(x => x.id === examId);
        if (!exam) return;

        const selectedGroup = grpSelect ? grpSelect.value : 'ALL';
        const isAllGroup = (selectedGroup === 'ALL');

        // হেডারে পরীক্ষার তথ্য আপডেট
        document.getElementById('tabHeadingClass').innerText = exam.class || '';
        document.getElementById('tabHeadingExam').innerText = exam.name || '';
        document.getElementById('tabHeadingDate').innerText = exam.date || new Date().toISOString().split('T')[0];

        // গ্রুপ হেডার লাইন
        let groupDisplayLabel = "Group: All";
        if (!isAllGroup) {
            groupDisplayLabel = `Group: ${selectedGroup.replace(/group\s*/i, '')}`;
        }
        document.getElementById('tabHeadingGroup').innerText = groupDisplayLabel;

        // বিষয়সমূহ লোড ও শ্রেণীবিভাগ
        const subjects = exam.subjects || {};
        const subjectKeys = Object.keys(subjects);

        // Load students (always prefer fresh localStorage cache so status toggles reflect immediately)
        let allStudents = [];
        try {
            allStudents = JSON.parse(localStorage.getItem('cpscl_students_cache') || '[]');
        } catch(e) { allStudents = []; }
        if ((!allStudents || allStudents.length === 0) && memoryStudentsCache && memoryStudentsCache.length > 0) {
            allStudents = memoryStudentsCache;
        }
        if ((!allStudents || allStudents.length === 0) && window.getDatabase && window.ref && window.get) {
            try {
                const snap = await window.get(window.ref(window.getDatabase(), 'cpscl_students'));
                if (snap.exists()) {
                    const data = snap.val();
                    allStudents = Array.isArray(data)
                        ? data.map((rec, idx) => (rec && typeof rec === 'object' ? { ...rec, _fbKey: String(idx) } : null)).filter(Boolean)
                        : Object.entries(data).map(([fbKey, rec]) => (rec && typeof rec === 'object' ? { ...rec, _fbKey: fbKey } : null)).filter(Boolean);
                    localStorage.setItem('cpscl_students_cache', JSON.stringify(allStudents));
                }
            } catch(e){}
        }
        memoryStudentsCache = allStudents;

        let overrides = memoryOverridesCache;
        if (!overrides) {
            try { overrides = JSON.parse(localStorage.getItem('cpscl_exam_group_overrides') || '{}'); } catch(e){}
            if (window.getDatabase && window.ref && window.get) {
                try {
                    const snapOv = await window.get(window.ref(window.getDatabase(), 'cpscl_exam_group_overrides'));
                    if (snapOv.exists()) {
                        overrides = snapOv.val() || overrides;
                        localStorage.setItem('cpscl_exam_group_overrides', JSON.stringify(overrides));
                    }
                } catch(e){}
            }
            memoryOverridesCache = overrides || {};
        }

        // Filter by class, and exclude inactive students for live/active exams (preserve historical closed exams)
        const examStatusLower = String(exam.status || '').trim().toLowerCase();
        const isClosedExam = (examStatusLower === 'closed' || examStatusLower === 'locked');

        let targetStudents = (allStudents || []).filter(s => {
            if (!isClosedExam) {
                const isActive = String(s.status || 'Active').toLowerCase() === 'active';
                if (!isActive) return false;
            }
            const cName = String(s.class_name || s.class || '').trim().toLowerCase();
            const examC = String(exam.class).trim().toLowerCase();
            return cName === examC || cName.includes(examC) || examC.includes(cName);
        });

        // মেধা সর্ট অর্ডার
        const savedMeritOrder = (overrides && overrides[exam.id + '_merit_order']) ? overrides[exam.id + '_merit_order'] : [];
        const isDailyTest01 = /^daily\s+test\s*[-–]?\s*0?1$/i.test(String(exam.name || '').trim());

        targetStudents = targetStudents.filter(st => {
            const studentId = getStudentId(st);
            return studentId && (!isDailyTest01 || savedMeritOrder.includes(studentId));
        });
        targetStudents.sort((a, b) => {
            const idA = getStudentId(a);
            const idB = getStudentId(b);
            if (savedMeritOrder.length) {
                const rankA = savedMeritOrder.indexOf(idA);
                const rankB = savedMeritOrder.indexOf(idB);
                const orderA = rankA === -1 ? Number.POSITIVE_INFINITY : rankA;
                const orderB = rankB === -1 ? Number.POSITIVE_INFINITY : rankB;
                if (orderA !== orderB) return orderA - orderB;
            }
            const meritA = getStudentMeritRank(a);
            const meritB = getStudentMeritRank(b);
            if (meritA !== meritB) return meritA - meritB;
            return idA.localeCompare(idB);
        });

        // গ্রুপ অ্যাসাইন করা
        const trackRanks = new Map();
        if (isSSC27Exam(exam)) {
            ['science', 'humanities', 'business'].forEach(track => {
                targetStudents.filter(student => getStudentTrack(student) === track)
                    .forEach((student, idx) => trackRanks.set(getStudentId(student), idx + 1));
            });
        }
        targetStudents.forEach((st, idx) => {
            st.computedGroup = determineStudentGroup(
                st,
                idx + 1,
                exam,
                overrides,
                trackRanks.get(getStudentId(st))
            );
        });

        // নির্বাচিত গ্রুপ অনুযায়ী ফিল্টার
        if (!isAllGroup) {
            targetStudents = targetStudents.filter(s => s.computedGroup === selectedGroup);
        }

        if (targetStudents.length === 0) {
            tbody.innerHTML = `<tr><td colspan="12" style="padding:35px; color:#94a3b8; text-align:center;">কোনো শিক্ষার্থী পাওয়া যায়নি (No students found for this class/group).</td></tr>`;
            return;
        }

        // বিষয়ভিত্তিক নম্বর সংগ্রহ করা (In-Memory + Cloud)
        const marksBySubject = {};

        for (let sub of subjectKeys) {
            const cacheKey = `${examId}_${sub}`;
            let subMarks = memoryMarksCache[cacheKey];

            if (!subMarks) {
                subMarks = JSON.parse(localStorage.getItem(`cpscl_marks_${examId}_${sub}`) || '{}');

                if (window.getDatabase && window.ref && window.get) {
                    try {
                        const cleanSub = sub.replace(/[/#$\[\].]/g, '-').trim();
                        const underKey = cleanSub.replace(/\s+/g, '_');

                        const snapM = await window.get(window.ref(window.getDatabase(), `cpscl_exam_marks/${examId}_${cleanSub}`));
                        if (snapM.exists()) {
                            subMarks = { ...subMarks, ...(snapM.val() || {}) };
                        }
                        if (underKey !== cleanSub) {
                            const snapUnder = await window.get(window.ref(window.getDatabase(), `cpscl_exam_marks/${examId}_${underKey}`));
                            if (snapUnder.exists()) {
                                subMarks = { ...(snapUnder.val() || {}), ...subMarks };
                            }
                        }
                    } catch(e){}
                }
                memoryMarksCache[cacheKey] = subMarks;
            }
            marksBySubject[sub] = subMarks;
        }

        // 🌟 ডায়নামিক কলাম গ্রুপিং (Merging Mutually Exclusive Subjects)
        const columnGroups = [];
        const groupMap = new Map();

        subjectKeys.forEach(sub => {
            const info = getSubjectClassification(sub);
            const key = info.groupKey;
            const fullMark = Number(subjects[sub]) || 20;

            if (!groupMap.has(key)) {
                const colDef = {
                    key: key,
                    type: info.groupType,
                    label: info.groupLabel,
                    subjects: [sub],
                    fullMark: fullMark,
                    isMerged: false
                };
                groupMap.set(key, colDef);
                columnGroups.push(colDef);
            } else {
                const colDef = groupMap.get(key);
                colDef.subjects.push(sub);
                colDef.fullMark = Math.max(colDef.fullMark, fullMark);
                colDef.isMerged = true;
            }
        });

        // শিক্ষার্থীদের নম্বর হিসাব করা
        const computedRows = targetStudents.map(st => {
            const stId = String(st.std_id || st.id || '').trim();
            const stName = st.student_name || st.name || 'Unnamed';
            let studentTotal = 0;
            let hasAnyMark = false;

            const columnScores = {};
            const columnDisplayHtml = {};

            columnGroups.forEach(colDef => {
                let colScore = null;
                let matchedSubjectName = '';
                let matchedSubjectCode = '';

                colDef.subjects.forEach(sub => {
                    const fullMark = Number(subjects[sub]) || colDef.fullMark || 20;
                    const rec = (marksBySubject[sub] && marksBySubject[sub][stId] !== undefined) ? marksBySubject[sub][stId] : null;
                    const rawVal = extractStudentRawScore(rec);

                    if (rawVal !== null && !isNaN(rawVal)) {
                        const capped = Math.min(Math.max(0, rawVal), fullMark);
                        if (colScore === null || capped > colScore) {
                            colScore = capped;
                            matchedSubjectName = sub;
                            matchedSubjectCode = resolveDynamicShortCode(sub);
                        }
                    }
                });

                if (colScore !== null) {
                    columnScores[colDef.key] = colScore;
                    studentTotal += colScore;
                    hasAnyMark = true;

                    if (colDef.isMerged) {
                        columnDisplayHtml[colDef.key] = getSubjectBadge(colScore, matchedSubjectCode, matchedSubjectName);
                    } else {
                        columnDisplayHtml[colDef.key] = colScore;
                    }
                } else {
                    columnScores[colDef.key] = '-';
                    columnDisplayHtml[colDef.key] = '-';
                }
            });

            return {
                id: stId,
                name: stName,
                group: st.computedGroup || 'Group A',
                columnScores,
                columnDisplayHtml,
                total: Math.round(studentTotal * 100) / 100,
                hasAnyMark
            };
        });

        // 🌟 স্মার্ট অটো-হাইড ও যথার্থ ডায়নামিক টোটাল গণনা (Fix for Total: 120 -> 80)
        let activeColDefs = [];
        const anyMarkEnteredInView = computedRows.some(r => r.hasAnyMark);

        if (anyMarkEnteredInView) {
            activeColDefs = columnGroups.filter(col => {
                return computedRows.some(r => r.columnScores[col.key] !== '-');
            });
        } else {
            activeColDefs = [...columnGroups];
        }

        let totalValidFullMarks = 0;
        activeColDefs.forEach(col => {
            totalValidFullMarks += (Number(col.fullMark) || 20);
        });

        // 🌟 মেধা সর্টিং লজিক
        computedRows.sort((a, b) => {
            if (b.total !== a.total) {
                return b.total - a.total;
            }
            if (savedMeritOrder && savedMeritOrder.length > 0) {
                let idxA = savedMeritOrder.indexOf(a.id);
                let idxB = savedMeritOrder.indexOf(b.id);
                if (idxA === -1) idxA = 99999;
                if (idxB === -1) idxB = 99999;
                return idxA - idxB;
            }
            return a.id.localeCompare(b.id);
        });

        // টেবিল হেডার তৈরি (Merged Headers & Accurate Valid Total)
        let thHtml = `<tr>
            <th style="width: 6%;">Merit</th>
            <th style="width: 14%;">Student ID</th>
            <th style="text-align: left; padding-left: 10px;">Student Name</th>
        `;

        if (isAllGroup) {
            thHtml += `<th style="width: 9%;">Group</th>`;
        }

        activeColDefs.forEach(col => {
            const fMark = col.fullMark || 20;
            const subTitle = col.isMerged ? col.subjects.join(' / ') : col.label;
            thHtml += `<th style="min-width: 65px;" title="${subTitle}">${col.label}<br><small>(${fMark})</small></th>`;
        });

        thHtml += `<th style="width: 10%;">Total<br><small>(${totalValidFullMarks})</small></th></tr>`;
        thead.innerHTML = thHtml;

        // টেবিল বডিতে রো রেন্ডার করা
        tbody.innerHTML = '';
        computedRows.forEach((row, idx) => {
            const tr = document.createElement('tr');

            let tdHtml = `
                <td>${idx + 1}</td>
                <td>${row.id}</td>
                <td class="name-col">${row.name}</td>
            `;

            if (isAllGroup) {
                tdHtml += `<td>${row.group}</td>`;
            }

            activeColDefs.forEach(col => {
                const displayVal = row.columnDisplayHtml[col.key];
                tdHtml += `<td>${displayVal}</td>`;
            });

            const pct = totalValidFullMarks > 0 ? ((row.total / totalValidFullMarks) * 100).toFixed(1) : 0;
            tdHtml += `<td class="total-col" title="${pct}%">${row.total}</td>`;
            tr.innerHTML = tdHtml;
            tbody.appendChild(tr);
        });

        renderOnScreenSignatureBlock();
    };

    // 15. আসল ভেক্টর অফিশিয়াল প্রিন্ট ইঞ্জিন
    window.printTabulationSheet = function() {
        const printArea = document.getElementById('tabPrintableArea');
        if (!printArea) {
            alert("প্রিন্ট করার কোনো তথ্য পাওয়া যায়নি!");
            return;
        }

        const oldFrame = document.getElementById('cpscl-print-iframe');
        if (oldFrame) oldFrame.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'cpscl-print-iframe';
        iframe.style.position = 'fixed';
        iframe.style.left = '-9999px';
        iframe.style.top = '-9999px';
        iframe.style.width = '210mm';
        iframe.style.height = '297mm';
        iframe.style.border = 'none';
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Tabulation Sheet - CPSCL</title>
                <style>
                    @page {
                        size: A4 portrait;
                        margin: 7mm 8mm 10mm 8mm;
                    }
                    * {
                        box-sizing: border-box;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    body {
                        font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif;
                        color: #000;
                        background: #fff;
                        margin: 0;
                        padding: 0;
                        -webkit-font-smoothing: antialiased;
                        text-rendering: optimizeLegibility;
                    }
                    .tab-heading-area {
                        text-align: center;
                        margin-bottom: 6px;
                    }
                    .tab-heading-area h2 {
                        font-size: 15px;
                        font-weight: bold;
                        margin: 0 0 3px;
                        text-transform: uppercase;
                        letter-spacing: 0.4px;
                        color: #000;
                    }
                    .tab-heading-area h3.class-title {
                        font-size: 12.5px;
                        font-weight: bold;
                        margin: 2px 0;
                        color: #0f3460;
                    }
                    .tab-heading-area h3.exam-title {
                        font-size: 12px;
                        font-weight: bold;
                        margin: 2px 0;
                        color: #111;
                    }
                    .tab-heading-area h4.group-title {
                        font-size: 11.5px;
                        font-weight: bold;
                        margin: 2px 0 0;
                        color: #222;
                    }
                    .tab-heading-area .tab-date-line {
                        text-align: right;
                        margin: 2px 0 4px 0;
                        font-size: 10.5px;
                        font-weight: bold;
                        color: #111;
                    }
                    .tab-table-wrap {
                        width: 100%;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse !important;
                        table-layout: auto;
                    }
                    th, td {
                        border: 1.2px solid #000 !important;
                        padding: 3.2px 3px !important;
                        font-size: 10px !important;
                        text-align: center;
                        color: #000;
                        line-height: 1.15;
                    }
                    th {
                        background-color: #fbe7d9 !important;
                        font-weight: bold;
                        padding: 4px 3px !important;
                    }
                    th small {
                        font-size: 8.5px;
                        font-weight: bold;
                    }
                    td.name-col {
                        text-align: left !important;
                        padding-left: 6px !important;
                        font-weight: bold;
                        white-space: nowrap !important;
                    }
                    td.total-col {
                        font-weight: bold;
                        background-color: #faf5ee !important;
                    }
                    tr {
                        page-break-inside: avoid !important;
                    }
                    .tab-signature-container {
                        display: flex;
                        justify-content: space-around;
                        align-items: flex-end;
                        margin-top: 45px;
                        padding: 0 15px 5px;
                        page-break-inside: avoid !important;
                    }
                    .tab-sig-item {
                        text-align: center;
                        min-width: 160px;
                    }
                    .tab-sig-space {
                        height: 55px;
                    }
                    .tab-sig-line {
                        width: 100%;
                        border-top: 1.5px solid #000;
                        margin-bottom: 4px;
                    }
                    .tab-sig-label {
                        font-size: 11px;
                        font-weight: bold;
                        color: #000;
                    }
                </style>
            </head>
            <body>
                ${printArea.innerHTML}
            </body>
            </html>
        `);
        doc.close();

        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        }, 500);
    };

    // 16. এক্সেল এক্সপোর্ট
    window.exportTabulationExcel = function() {
        const table = document.getElementById('tabMainTable');
        const examTitle = document.getElementById('tabHeadingExam').innerText || 'Tabulation';
        if (!table) return;

        if (typeof XLSX !== 'undefined') {
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.table_to_sheet(table);
            XLSX.utils.book_append_sheet(wb, ws, "Tabulation Sheet");
            XLSX.writeFile(wb, `${examTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}_Tabulation.xlsx`);
        } else {
            const html = document.getElementById('tabPrintableArea').outerHTML;
            const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${examTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}_Tabulation.xls`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        }
    };

    // 17. ইনিশিয়ালাইজেশন
    function init() {
        injectTabulationStyles();
        injectLiveTabulationSidebar();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 200);
    }
})();