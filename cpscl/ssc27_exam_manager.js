/* ==========================================================================
   MODULE: CPSCL Academic ERP
   SUB-SECTION: SSC-27 Preparatory Suite (v22.0 — 4-Tab Architecture)
   Path: cpscl/ssc27_exam_manager.js
   Architecture: 100% Direct Firebase Cloud REST | Linked with CPSCL_MASTER
   Features:
     - 4-Tab UI: Routine & Teachers | Seating | Print Station | Archive
     - Teacher Resolver Engine (auto-match via teaching_assignments)
     - Dual Cloud Sync: cpscl_ssc27_exams + cpscl_exams + exam_teacher_assignments
     - 22 Individual Master Subjects Dynamic Pills (Zero Combined Slots)
     - Exact 'rawMark' & 'cq' Extraction from cpscl_exam_marks
     - Protected Mode 1 (Weekly Cumulative Promotion) & Mode 2 (Daily Intra-Group Seating)
     - 100% Mobile & Desktop Fully Responsive UI
     - Tab 4: Archive with Safe Edit Subjects Modal, Lock/Unlock, Delete
   Language: 100% Pure Corporate English (Zero Bengali Everywhere)
   Safety: 100% Zero LocalStorage | Permanent Realtime Cloud Sync
   ========================================================================== */

(function () {
    "use strict";

    console.log("Loading CPSCL SSC-27 Suite v22.0 (4-Tab Architecture Active)...");

    const FIREBASE_BASE_URL = "https://mousumi-computer-default-rtdb.firebaseio.com";

    /* -----------------------------------------------------------------------
       MODERN IN-APP FLOATING TOASTS & CONFIRMATION MODALS
    ----------------------------------------------------------------------- */
    function ensureToastStyles() {
        if (document.getElementById('cpscl-toast-styles')) return;
        const style = document.createElement('style');
        style.id = 'cpscl-toast-styles';
        style.textContent = `
            @keyframes cpsclToastSlideDown {
                from { opacity: 0; transform: translateY(-24px) scale(0.96); }
                to { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes cpsclToastFadeOut {
                from { opacity: 1; transform: translateY(0) scale(1); }
                to { opacity: 0; transform: translateY(-16px) scale(0.96); }
            }
            @keyframes cpsclModalZoomIn {
                from { opacity: 0; transform: scale(0.92); }
                to { opacity: 1; transform: scale(1); }
            }
            #cpscl-toast-container {
                position: fixed;
                top: 24px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 9999999;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 10px;
                pointer-events: none;
                width: 90%;
                max-width: 420px;
            }
            .cpscl-toast {
                pointer-events: auto;
                width: 100%;
                max-width: 420px;
                background: #ffffff;
                border-radius: 12px;
                padding: 12px 16px;
                display: flex;
                align-items: flex-start;
                gap: 12px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                font-size: 0.88rem;
                font-weight: 600;
                color: #1e293b;
                box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08);
                animation: cpsclToastSlideDown 300ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
                transition: opacity 300ms ease, transform 300ms ease;
                box-sizing: border-box;
            }
            .cpscl-toast.success {
                border: 1.5px solid #a7f3d0;
                border-left: 5px solid #059669;
            }
            .cpscl-toast.error {
                border: 1.5px solid #fecaca;
                border-left: 5px solid #dc2626;
            }
            .cpscl-toast.info {
                border: 1.5px solid #bfdbfe;
                border-left: 5px solid #2563eb;
            }
            .cpscl-toast-close {
                background: none;
                border: none;
                color: #94a3b8;
                cursor: pointer;
                font-size: 1.1rem;
                line-height: 1;
                padding: 0 4px;
                margin-left: auto;
                border-radius: 4px;
                transition: color 0.15s;
            }
            .cpscl-toast-close:hover {
                color: #1e293b;
            }
        `;
        document.head.appendChild(style);
    }

    function showToast(message, type = 'success') {
        ensureToastStyles();
        let container = document.getElementById('cpscl-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'cpscl-toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        const isError = type === 'error' || type === 'danger';
        const isSuccess = !isError && (type === 'success' || !type);
        toast.className = `cpscl-toast ${isError ? 'error' : (isSuccess ? 'success' : 'info')}`;

        const iconHtml = isError 
            ? `<i class="fa-solid fa-circle-xmark" style="color: #dc2626; font-size: 1.2rem; margin-top: 1px; flex-shrink: 0;"></i>`
            : `<i class="fa-solid fa-circle-check" style="color: #059669; font-size: 1.2rem; margin-top: 1px; flex-shrink: 0;"></i>`;

        const formattedMsg = String(message || '').replace(/\n/g, '<br>');

        toast.innerHTML = `
            ${iconHtml}
            <div style="flex: 1; line-height: 1.45; word-break: break-word;">${formattedMsg}</div>
            <button type="button" class="cpscl-toast-close" title="Dismiss">&times;</button>
        `;

        const closeBtn = toast.querySelector('.cpscl-toast-close');
        let dismissed = false;
        const dismiss = () => {
            if (dismissed) return;
            dismissed = true;
            toast.style.animation = 'cpsclToastFadeOut 300ms cubic-bezier(0.16, 1, 0.3, 1) forwards';
            setTimeout(() => {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 300);
        };

        if (closeBtn) closeBtn.onclick = dismiss;
        container.appendChild(toast);

        setTimeout(dismiss, 3200);
    }
    window.cpsclShowToast = showToast;

    function showConfirmDialog({ title = "Confirm Action", message = "", confirmText = "Confirm", cancelText = "Cancel", isDestructive = false }) {
        ensureToastStyles();
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.id = 'cpscl-confirm-dialog-overlay';
            overlay.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px);
                z-index: 10000000; display: flex; align-items: center; justify-content: center;
                padding: 20px; box-sizing: border-box;
                animation: cpsclModalZoomIn 200ms cubic-bezier(0.16, 1, 0.3, 1);
            `;

            const formattedMsg = String(message || '').replace(/\n/g, '<br>');
            const headerIcon = isDestructive
                ? `<div style="width: 46px; height: 46px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; font-size: 1.3rem; flex-shrink: 0; margin-bottom: 12px;"><i class="fa-solid fa-triangle-exclamation"></i></div>`
                : `<div style="width: 46px; height: 46px; border-radius: 50%; background: #e0f2fe; color: #0284c7; display: flex; align-items: center; justify-content: center; font-size: 1.3rem; flex-shrink: 0; margin-bottom: 12px;"><i class="fa-solid fa-circle-question"></i></div>`;

            const confirmBtnBg = isDestructive ? '#dc2626' : '#059669';
            const confirmBtnHover = isDestructive ? '#b91c1c' : '#047857';

            overlay.innerHTML = `
                <div style="background: #ffffff; border-radius: 16px; width: 100%; max-width: 440px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1); border: 1.5px solid #e2e8f0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                    ${headerIcon}
                    <div style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">${title}</div>
                    <div style="font-size: 0.88rem; color: #475569; line-height: 1.55; margin-bottom: 22px;">${formattedMsg}</div>
                    <div style="display: flex; justify-content: flex-end; gap: 10px;">
                        <button type="button" id="cpscl-confirm-cancel" style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #475569; border-radius: 10px; padding: 9px 18px; font-size: 0.88rem; font-weight: 700; cursor: pointer; transition: 0.15s;">${cancelText}</button>
                        <button type="button" id="cpscl-confirm-ok" style="background: ${confirmBtnBg}; border: none; color: #ffffff; border-radius: 10px; padding: 9px 20px; font-size: 0.88rem; font-weight: 800; cursor: pointer; transition: 0.15s; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">${confirmText}</button>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);

            const cancelBtn = overlay.querySelector('#cpscl-confirm-cancel');
            const okBtn = overlay.querySelector('#cpscl-confirm-ok');

            cancelBtn.onmouseover = () => { cancelBtn.style.background = '#f1f5f9'; };
            cancelBtn.onmouseout = () => { cancelBtn.style.background = '#ffffff'; };
            okBtn.onmouseover = () => { okBtn.style.background = confirmBtnHover; };
            okBtn.onmouseout = () => { okBtn.style.background = confirmBtnBg; };

            let resolved = false;
            const cleanup = (result) => {
                if (resolved) return;
                resolved = true;
                window.removeEventListener('keydown', handleKey);
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
                resolve(result);
            };

            const handleKey = (e) => {
                if (e.key === 'Escape') cleanup(false);
                if (e.key === 'Enter') cleanup(true);
            };
            window.addEventListener('keydown', handleKey);

            cancelBtn.onclick = () => cleanup(false);
            okBtn.onclick = () => cleanup(true);
        });
    }
    window.cpsclShowConfirm = showConfirmDialog;

    function cleanFirebaseKey(name) {
        return String(name || '').replace(/[/#$\[\].]/g, '-').trim();
    }

    // Dynamic Master Subject List Resolver
    function getMasterSubjectList() {
        if (window.CPSCL_MASTER && Array.isArray(window.CPSCL_MASTER.SUBJECTS)) {
            return window.CPSCL_MASTER.SUBJECTS.map(s => s.name);
        }
        return [
            "Bangla 1st Paper", "Bangla 2nd Paper", "English 1st Paper", "English 2nd Paper",
            "Mathematics", "Information & Communication Technology", "Islam & Moral Education",
            "Hindu Religion & Moral Education", "Physics", "Chemistry", "Biology",
            "Higher Mathematics", "Bangladesh & Global Studies", "General Science",
            "Accounting", "Finance & Banking", "Business Entrepreneurship",
            "History of Bangladesh & World Civilization", "Geography & Environment",
            "Civics & Citizenship", "Agriculture Studies", "Home Science"
        ];
    }

    // =========================================================================
    // STYLES
    // =========================================================================
    function injectSSC27Styles() {
        if (document.getElementById('cpscl-ssc27-style')) return;
        const style = document.createElement('style');
        style.id = 'cpscl-ssc27-style';
        style.innerHTML = `
            .s27-wrapper { padding: 15px 5px; font-family: 'Plus Jakarta Sans', sans-serif; }
            .s27-header { background: #ffffff; border: 1.5px solid #e2e8f0; padding: 18px 25px; border-radius: 50px !important; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.03); }
            .s27-header h1 { font-size: 1.3rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 10px; margin: 0; }
            .s27-header h1 i { color: #059669; }
            .s27-badge { background: #ecfdf5; color: #059669; font-weight: 700; font-size: 0.82rem; padding: 6px 16px; border-radius: 50px !important; border: 1px solid #a7f3d0; }
            .s27-nav-tabs { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
            .s27-tab-btn { background: #ffffff; border: 1.5px solid #cbd5e1; color: #64748b; padding: 10px 20px; border-radius: 50px !important; font-weight: 700; font-size: 0.85rem; cursor: pointer; transition: 0.2s; display: inline-flex; align-items: center; gap: 8px; user-select: none; white-space: nowrap; }
            .s27-tab-btn:hover { border-color: #059669; color: #059669; }
            .s27-tab-btn.active { background: #059669 !important; color: #ffffff !important; border-color: #059669 !important; box-shadow: 0 4px 12px rgba(5,150,105,0.25); }
            .s27-tab-content { display: none; }
            .s27-tab-content.active { display: block; }
            .s27-card { background: #ffffff; border-radius: 16px; border: 1.5px solid #cbd5e1; padding: 22px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
            .s27-card-title { font-size: 1.05rem; font-weight: 800; color: #0f172a; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
            .s27-card-title span { display: flex; align-items: center; gap: 8px; }
            .s27-card-title i { color: #059669; }
            .s27-form-group { margin-bottom: 15px; display: flex; flex-direction: column; gap: 5px; }
            .s27-form-group label { font-size: 0.85rem; font-weight: 700; color: #0f172a; }
            .s27-control { width: 100%; height: 42px; border: 1.5px solid #cbd5e1; border-radius: 50px !important; padding: 0 18px; font-size: 0.9rem; outline: none; background: #ffffff; color: #0f172a; transition: 0.2s; }
            .s27-control:focus { border-color: #059669; box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.1); }
            .s27-pills-box { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; margin-bottom: 12px; }
            .s27-pill { display: inline-flex; align-items: center; gap: 8px; background: #f0fdf4; color: #059669; border: 1.5px solid #bbf7d0; padding: 7px 16px; border-radius: 50px !important; font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: all 0.2s ease; user-select: none; }
            .s27-pill:hover { background: #dcfce7; border-color: #059669; }
            /* Fast Batch Subject Pills */
            .s27-pill-interactive { display: inline-flex; align-items: center; gap: 6px; background: #ffffff; color: #475569; border: 1.5px solid #cbd5e1; padding: 7px 16px; border-radius: 50px !important; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.15s ease; user-select: none; }
            .s27-pill-interactive:hover { background: #f8fafc; border-color: #059669; color: #059669; }
            .s27-pill-interactive.selected { background: #ecfdf5 !important; color: #059669 !important; border-color: #059669 !important; font-weight: 700 !important; box-shadow: 0 2px 6px rgba(5, 150, 105, 0.15); }
            .s27-batch-resolver-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 12px; margin-bottom: 8px; flex-wrap: wrap; transition: 0.15s; }
            .s27-batch-resolver-row:hover { background: #ffffff; border-color: #cbd5e1; box-shadow: 0 1px 4px rgba(0,0,0,0.03); }
            .s27-group-row { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; background: #f8fafc; padding: 8px 14px; border-radius: 50px !important; border: 1.5px solid #e2e8f0; }
            .s27-group-row input { height: 34px; border-radius: 50px !important; border: 1px solid #cbd5e1; padding: 0 14px; font-size: 0.85rem; font-weight: 700; outline: none; background: #ffffff; }
            .s27-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .s27-table th { background: #ffffff; color: #64748b; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; padding: 12px 16px; border-bottom: 1.5px solid #eef2f5; text-align: left; }
            .s27-table tbody td { color: #334155; font-size: 0.88rem; font-weight: 500; padding: 12px 16px; border-bottom: 1px solid #eef2f5; }
            .s27-table tbody tr:hover { background-color: #f8fafc; cursor: pointer; }
            .s27-table tbody tr.selected { background-color: #ecfdf5 !important; border-left: 4px solid #059669; }
            .s27-btn-submit { background: #059669 !important; color: #fff !important; border: none; width: 100%; height: 46px; border-radius: 50px !important; font-size: 0.95rem; font-weight: 800; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 18px; box-shadow: 0 4px 12px rgba(5,150,105,0.25); }
            .s27-btn-submit:hover { background: #047857 !important; }
            .s27-btn-add { background: #f8fafc; border: 1.5px dashed #cbd5e1; color: #059669; padding: 7px 18px; border-radius: 50px !important; font-weight: 700; font-size: 0.82rem; cursor: pointer; transition: 0.2s; }
            .s27-btn-add:hover { background: #ecfdf5; border-color: #059669; }
            .s27-btn-add.active { background: #059669 !important; color: #ffffff !important; border-style: solid !important; }
            .s27-group-badge { display: inline-block; padding: 4px 14px; border-radius: 50px !important; font-size: 0.8rem; font-weight: 700; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
            .s27-status-badge { display: inline-block; padding: 3px 10px; border-radius: 50px !important; font-size: 0.72rem; font-weight: 800; }
            .s27-score-badge { display: inline-block; padding: 2px 10px; border-radius: 50px; font-size: 0.78rem; font-weight: 800; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; margin-left: 8px; }
            .s27-btn-icon { width: 34px; height: 34px; border-radius: 50px !important; border: 1.5px solid #cbd5e1; background: #ffffff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 0.85rem; transition: 0.2s; margin: 0 2px; }
            .s27-btn-icon.edit { color: #2563eb; }
            .s27-btn-icon.edit:hover { background: #eff6ff; border-color: #2563eb; }
            .s27-btn-icon.lock { color: #dc2626; }
            .s27-btn-icon.lock:hover { background: #fee2e2; border-color: #dc2626; }
            .s27-btn-icon.unlock { color: #16a34a; }
            .s27-btn-icon.unlock:hover { background: #dcfce7; border-color: #16a34a; }
            .s27-btn-icon.delete { color: #dc2626; }
            .s27-btn-icon.delete:hover { background: #fee2e2; border-color: #dc2626; }
            /* Tab 1 — full-width vertical stack (no 2-col grid) */
            /* Tab 3 print station retains its own 2-col */
            .s27-print-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 20px; align-items: start; }
            /* Teacher resolver badge */
            .s27-teacher-badge { display: inline-flex; align-items: center; gap: 8px; background: #eff6ff; color: #1d4ed8; border: 1.5px solid #bfdbfe; padding: 7px 16px; border-radius: 50px; font-size: 0.82rem; font-weight: 700; }
            .s27-teacher-badge i { color: #2563eb; }
            /* Slot builder inline bar */
            .s27-slot-builder-bar { display: flex; gap: 14px; align-items: flex-end; flex-wrap: wrap; padding: 18px 20px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px; margin-top: 16px; }
            .s27-slot-builder-bar .sb-field { display: flex; flex-direction: column; gap: 5px; }
            .s27-slot-builder-bar .sb-field label { font-size: 0.82rem; font-weight: 700; color: #0f172a; white-space: nowrap; }
            .s27-resolver-inline { display: flex; flex-direction: column; gap: 5px; flex: 1.2; min-width: 260px; }
            .s27-resolver-inline label { font-size: 0.82rem; font-weight: 700; color: #0f172a; white-space: nowrap; }
            /* Staged slots table card */
            .s27-slot-card { overflow-x: auto; -webkit-overflow-scrolling: touch; }
            /* Slot count badge */
            .s27-count-badge { display: inline-flex; align-items: center; justify-content: center; background: #059669; color: #fff; font-size: 0.75rem; font-weight: 800; min-width: 22px; height: 22px; border-radius: 50px; padding: 0 7px; margin-left: 8px; }
            /* Accordion */
            .s27-accordion-btn { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 50px !important; padding: 12px 22px; font-size: 0.88rem; font-weight: 700; color: #334155; cursor: pointer; transition: 0.2s; text-align: left; }
            .s27-accordion-btn:hover { border-color: #059669; color: #059669; background: #f0fdf4; }
            .s27-accordion-btn.open { border-color: #059669; color: #059669; background: #f0fdf4; border-bottom-left-radius: 0 !important; border-bottom-right-radius: 0 !important; }
            .s27-accordion-body { display: none; border: 1.5px solid #bbf7d0; border-top: none; border-radius: 0 0 16px 16px; padding: 18px 20px; background: #f0fdf4; margin-bottom: 20px; }
            .s27-accordion-body.open { display: block; }
            /* Print station */
            .s27-print-preview { background: #f1f5f9; border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 18px; min-height: 120px; font-size: 0.85rem; color: #475569; }
            /* Tab 4 archive */
            .s27-archive-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
            @media (max-width: 1024px) {
                .s27-print-grid { grid-template-columns: 1fr !important; }
                .s27-slot-builder-bar { flex-direction: column; align-items: stretch; }
                .s27-slot-builder-bar .sb-field,
                .s27-resolver-inline { width: 100% !important; min-width: unset !important; }
                .s27-header { border-radius: 20px !important; flex-direction: column; align-items: flex-start; gap: 12px; }
                .s27-header h1 { font-size: 1.15rem; }
                .s27-nav-tabs { flex-direction: column; }
                .s27-tab-btn { width: 100%; justify-content: center; }
            }
        `;
        document.head.appendChild(style);
    }

    // =========================================================================
    // SIDEBAR INJECTION
    // =========================================================================
    function injectSSC27Sidebar() {
        const subList = document.getElementById('trust-exam-submenu-items');
        if (!subList) {
            setTimeout(injectSSC27Sidebar, 200);
            return;
        }
        if (document.getElementById('sub-link-ssc27-exam')) return;
        const li = document.createElement('li');
        li.innerHTML = `
            <a class="trust-sub-link" id="sub-link-ssc27-exam" onclick="window.openSSC27ExamView(this)">
                <span class="trust-sub-indicator"></span>
                <span>SSC 27 Preparatory</span>
            </a>
        `;
        subList.appendChild(li);
    }

    window.openSSC27ExamView = function (element) {
        document.querySelectorAll('.trust-sub-link').forEach(link => link.classList.remove('active'));
        if (element) element.classList.add('active');
        document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
        const topTitle = document.getElementById('top-title');
        if (topTitle) topTitle.innerText = "CPSCL - SSC 27 Preparatory Management Suite";
        renderSSC27UI();
    };

    // =========================================================================
    // STATE
    // =========================================================================
    let s27ExamRegistry = [];
    let s27SelectedSubjects = {};
    let s27AllocatedStudents = [];
    let s27SelectedStudentId = null;
    let s27CurrentGroupFilter = 'all';
    let s27EditingExamId = null;
    let s27EditingSubjects = {};

    // Edit-modal routine state (Requirement §2-A)
    let s27EditingRoutine = [];          // [{group, subject, teacherId, teacherName, marks}]
    let s27EditRemovedKeys = [];         // duty keys to null-out in Cloud on save
    let s27EditTeacherCache = null;      // scoped to modal lifecycle
    let s27EditAssignmentCache = null;   // scoped to modal lifecycle

    // Tab 1 slot builder & fast batch selector state
    let s27StagedSlots = [];           // [{group, subject, teacherId, teacherName, marks}]
    let s27CurrentRoutine = s27StagedSlots;
    let s27BatchSelectedSubjects = new Set();
    let s27TeacherCache = null;        // all active teachers from cpscl_teachers
    let s27AssignmentCache = null;     // teaching_assignments from Firebase

    // Expose for corporate integration & debugging
    window.s27BatchSelectedSubjects = s27BatchSelectedSubjects;
    Object.defineProperty(window, 's27CurrentRoutine', {
        get() { return s27CurrentRoutine; },
        set(v) { s27CurrentRoutine = v; s27StagedSlots = v; },
        configurable: true
    });
    Object.defineProperty(window, 's27StagedSlots', {
        get() { return s27StagedSlots; },
        set(v) { s27StagedSlots = v; s27CurrentRoutine = v; },
        configurable: true
    });
    Object.defineProperty(window, 's27EditingRoutine', {
        get() { return s27EditingRoutine; },
        set(v) { s27EditingRoutine = v; },
        configurable: true
    });
    Object.defineProperty(window, 's27EditRemovedKeys', {
        get() { return s27EditRemovedKeys; },
        set(v) { s27EditRemovedKeys = v; },
        configurable: true
    });

    const DEFAULT_SSC27_GROUPS = [
        { name: 'Group A', label: 'Group A (Science)', from: '1', to: '55' },
        { name: 'Group B', label: 'Group B (Science)', from: '56', to: '105' },
        { name: 'Group C', label: 'Group C (Science)', from: '106', to: '146' },
        { name: 'Group D Humanities', label: 'Group D (Humanities)', from: '1', to: '22' },
        { name: 'Group D Business', label: 'Group D (Business Studies)', from: '1', to: '5' }
    ];

    // =========================================================================
    // !! ABSOLUTE PRESERVATION ZONE — DO NOT EDIT !!
    // DAILY_TEST_01_MERIT_GROUPS (Mode 1 & Mode 2 protected data)
    // =========================================================================
    const DAILY_TEST_01_MERIT_GROUPS = {
        science: [
            "702723", "805524", "702123", "102017", "300919", "602722", "800824", "300319", "601422", "801224",
            "802624", "900525", "701423", "901425", "600822", "100917", "601722", "900625", "901125", "300219",
            "602022", "700223", "900125", "800324", "400120", "803324", "801124", "804924", "805224", "702823",
            "901625", "702523", "400620", "600222", "604422", "700523", "700623", "501021", "603522", "701823",
            "903325", "100417", "200718", "903025", "100317", "803824", "600722", "604322", "802724", "700923",
            "805724", "804124", "800924", "300719", "801424", "501921", "803424", "400220", "900225", "602822",
            "600122", "500521", "501421", "601922", "603822", "803724", "804724", "801824", "101517", "501721",
            "903125", "803224", "200518", "802024", "804324", "604022", "804424", "604222", "600522", "602922",
            "805024", "803924", "701923", "800524", "300119", "104416", "101317", "602622", "300519", "800224",
            "805824", "401220", "601222", "701123", "701723", "102117", "702023", "804024", "805324", "902525",
            "700823", "701623", "900425", "902425", "801024", "801324", "802424", "804224", "400920", "803624",
            "900825", "901325", "101017", "109516", "602522", "702223", "801924", "804624", "500921", "800424",
            "900725", "802824", "902325", "902725", "700123", "701023", "104716", "700423", "901025", "702423",
            "200218", "901525", "902625", "500821", "200818", "801524", "900325", "701523", "800624", "600422",
            "500321", "702923", "802924", "900925", "804824", "601822"
        ],
        humanities: [
            "601122", "603322", "901825", "604822", "805424", "902225", "902825", "603222", "603122", "500221",
            "603422", "901725", "601022", "301319", "501121", "802324", "803124", "903225", "602222", "200618",
            "802224", "501821"
        ],
        business: ["602322", "601322", "700723", "802124", "903525"]
    };
    // !! END ABSOLUTE PRESERVATION ZONE !!

    function getDailyTest01Order() {
        return [
            ...DAILY_TEST_01_MERIT_GROUPS.science,
            ...DAILY_TEST_01_MERIT_GROUPS.humanities,
            ...DAILY_TEST_01_MERIT_GROUPS.business
        ];
    }

    function getDailyTest01GroupAllocations() {
        const allocations = {};
        DAILY_TEST_01_MERIT_GROUPS.science.forEach((studentId, index) => {
            allocations[studentId] = index < 55
                ? 'Group A (Science)'
                : index < 105
                    ? 'Group B (Science)'
                    : 'Group C (Science)';
        });
        DAILY_TEST_01_MERIT_GROUPS.humanities.forEach(studentId => {
            allocations[studentId] = 'Group D (Humanities)';
        });
        DAILY_TEST_01_MERIT_GROUPS.business.forEach(studentId => {
            allocations[studentId] = 'Group D (Business Studies)';
        });
        return allocations;
    }

    function isDailyTest01(exam) {
        const name = String(exam && (exam.name || exam.examName || exam.exam_name || exam.title) || '');
        return /^daily\s+test\s*[-–]?\s*0?1$/i.test(name.trim());
    }

    function getImmediatelyPreviousExam(currentExam, examList) {
        if (!currentExam || !Array.isArray(examList) || examList.length === 0) return null;

        const currentName = String(currentExam.name || currentExam.examName || currentExam.exam_name || currentExam.title || '').trim();
        const numMatch = currentName.match(/daily\s+test\s*[-–]?\s*0?(\d+)/i);

        if (numMatch) {
            const currentNum = parseInt(numMatch[1], 10);
            if (currentNum > 1) {
                const targetPrevNum = currentNum - 1;
                const prevByNum = examList.find(x => {
                    const xName = String(x.name || x.examName || x.exam_name || x.title || '').trim();
                    const xm = xName.match(/daily\s+test\s*[-–]?\s*0?(\d+)/i);
                    return xm && parseInt(xm[1], 10) === targetPrevNum;
                });
                if (prevByNum) return prevByNum;
            } else if (currentNum === 1) {
                return null;
            }
        }

        const getExamTime = (ex) => {
            if (ex.date) {
                const d = new Date(ex.date).getTime();
                if (!isNaN(d)) return d;
            }
            if (ex.createdAt) {
                const c = new Date(ex.createdAt).getTime();
                if (!isNaN(c)) return c;
            }
            const idMatch = String(ex.id || '').match(/(\d{10,})/);
            if (idMatch) return parseInt(idMatch[1], 10);
            return 0;
        };

        const sorted = [...examList].sort((a, b) => getExamTime(a) - getExamTime(b));
        const currentIdx = sorted.findIndex(x => x.id === currentExam.id);
        if (currentIdx > 0) {
            return sorted[currentIdx - 1];
        }

        return null;
    }

    function resolveDynamicShortCode(subName) {
        if (!subName) return '';
        if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.getSubject === 'function') {
            const item = window.CPSCL_MASTER.getSubject(subName);
            if (item && item.code) return item.code;
        }
        const words = String(subName).trim().split(/\s+/);
        if (words.length > 1) {
            return words.map(w => w[0]).join('').toUpperCase().substring(0, 4);
        }
        return String(subName).substring(0, 4);
    }

    function getSubjectClassification(subName) {
        const meta = (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.getSubject === 'function')
            ? window.CPSCL_MASTER.getSubject(subName)
            : null;

        const code = (meta && meta.code) ? meta.code : resolveDynamicShortCode(subName);
        const subLower = String(subName || '').toLowerCase();
        const typeLower = String(meta?.type || meta?.category || meta?.group || meta?.subjectType || '').toLowerCase();
        const audience = String(meta?.audience || meta?.religion || '').toLowerCase();

        // Check Religion slot (mutually exclusive: IME / HME / BME / CME)
        const isReligion = typeLower === 'religion' ||
            ['muslim', 'islam', 'hindu', 'hinduism', 'christian', 'buddhist'].includes(audience) ||
            /\b(religion|islam|hindu|hinduism|buddhist|christian|moral\s*edu)\b/i.test(subLower) ||
            /\b(ime|hme|bme|cme)\b/i.test(code);

        // Check Elective / 4th Subject slot (mutually exclusive: Higher Math / Agriculture / Home Science)
        const isElective = typeLower === 'elective' ||
            typeLower === 'optional' ||
            typeLower === '4th_subject' ||
            meta?.isElective === true ||
            meta?.isOptional === true ||
            /\b(higher\s*math|agriculture|home\s*sc|optional|elective|4th\s*sub)\b/i.test(subLower) ||
            /\b(hm|agri|ag|hs)\b/i.test(code);

        let groupKey = 'common_' + subName;
        if (isReligion) {
            groupKey = 'group_religion';
        } else if (isElective) {
            groupKey = 'group_elective';
        }

        return { name: subName, code, groupKey };
    }

    function extractStudentRawScore(rec) {
        if (rec === null || rec === undefined) return null;
        if (typeof rec === 'number') return isNaN(rec) ? null : rec;
        if (typeof rec === 'string' && rec.trim() !== '' && !isNaN(Number(rec))) return parseFloat(rec);
        if (typeof rec === 'object') {
            if (rec.rawMark !== null && rec.rawMark !== undefined && String(rec.rawMark).trim() !== '') {
                const n = parseFloat(rec.rawMark);
                if (!isNaN(n)) return n;
            }
            if (rec.total !== null && rec.total !== undefined && String(rec.total).trim() !== '') {
                const n = parseFloat(rec.total);
                if (!isNaN(n)) return n;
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
            if (rec.mark !== null && rec.mark !== undefined && String(rec.mark).trim() !== '') {
                const n = parseFloat(rec.mark);
                if (!isNaN(n)) return n;
            }
            if (rec.marks !== null && rec.marks !== undefined && String(rec.marks).trim() !== '') {
                const n = parseFloat(rec.marks);
                if (!isNaN(n)) return n;
            }
        }
        return null;
    }

    async function fetchExamStudentTotalMarks(targetExamId, examObj = null) {
        if (!targetExamId) return {};
        const scores = {};
        try {
            let exam = examObj || s27ExamRegistry.find(x => x.id === targetExamId);
            if (!exam) {
                for (const node of ['cpscl_ssc27_exams', 'cpscl_exams']) {
                    try {
                        const exRes = await fetch(`${FIREBASE_BASE_URL}/${node}/${encodeURIComponent(targetExamId)}.json`);
                        if (exRes.ok) {
                            const raw = await exRes.json();
                            if (raw && typeof raw === 'object') {
                                exam = raw;
                                break;
                            }
                        }
                    } catch (e) {}
                }
            }

            const subjects = (exam && exam.subjects && typeof exam.subjects === 'object') ? exam.subjects : {};
            const subjectKeys = Object.keys(subjects);
            if (subjectKeys.length === 0) return {};

            // Group configured subjects into slots (merging mutually exclusive Religion & Elective slots)
            const columnGroups = [];
            const groupMap = new Map();
            subjectKeys.forEach(sub => {
                const info = getSubjectClassification(sub);
                const parsedFull = Number(subjects[sub]);
                const fullMark = (Number.isFinite(parsedFull) && parsedFull > 0) ? parsedFull : 20;

                if (!groupMap.has(info.groupKey)) {
                    const colDef = {
                        key: info.groupKey,
                        subjects: [sub],
                        fullMark
                    };
                    groupMap.set(info.groupKey, colDef);
                    columnGroups.push(colDef);
                } else {
                    const colDef = groupMap.get(info.groupKey);
                    colDef.subjects.push(sub);
                    colDef.fullMark = Math.max(colDef.fullMark, fullMark);
                }
            });

            // Fetch marks strictly for the configured subjects of the source exam
            const marksBySubject = {};
            const allStudentIds = new Set();

            await Promise.all(subjectKeys.map(async sub => {
                const cleanSub = cleanFirebaseKey(sub);
                const underKey = cleanSub.replace(/\s+/g, '_');

                const fetchSubjectNode = async (keySuffix) => {
                    try {
                        const res = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_marks/${encodeURIComponent(targetExamId + '_' + keySuffix)}.json`);
                        if (res.ok) {
                            const data = await res.json();
                            return (data && typeof data === 'object') ? data : null;
                        }
                    } catch (e) {
                        console.warn("Fetch subject marks error:", targetExamId + '_' + keySuffix, e);
                    }
                    return null;
                };

                const [cleanData, underData] = await Promise.all([
                    fetchSubjectNode(cleanSub),
                    underKey !== cleanSub ? fetchSubjectNode(underKey) : Promise.resolve(null)
                ]);

                const merged = {};
                if (underData) {
                    Object.keys(underData).forEach(sid => {
                        const cleanSid = String(sid).trim();
                        if (cleanSid) merged[cleanSid] = underData[sid];
                    });
                }
                if (cleanData) {
                    Object.keys(cleanData).forEach(sid => {
                        const cleanSid = String(sid).trim();
                        if (cleanSid) merged[cleanSid] = cleanData[sid];
                    });
                }

                marksBySubject[sub] = merged;
                Object.keys(merged).forEach(sid => allStudentIds.add(sid));
            }));

            // Compute official total per student matching live_tabulation_manager.js
            allStudentIds.forEach(sId => {
                let studentTotal = 0;
                let hasAnyMark = false;

                columnGroups.forEach(colDef => {
                    let colScore = null;

                    colDef.subjects.forEach(sub => {
                        const parsedFull = Number(subjects[sub]);
                        const fullMark = (Number.isFinite(parsedFull) && parsedFull > 0) ? parsedFull : colDef.fullMark;
                        const rec = (marksBySubject[sub] && marksBySubject[sub][sId] !== undefined) ? marksBySubject[sub][sId] : null;
                        const rawVal = extractStudentRawScore(rec);

                        if (rawVal !== null && !isNaN(rawVal)) {
                            const capped = Math.min(Math.max(0, rawVal), fullMark);
                            if (colScore === null || capped > colScore) {
                                colScore = capped;
                            }
                        }
                    });

                    if (colScore !== null) {
                        studentTotal += colScore;
                        hasAnyMark = true;
                    }
                });

                if (hasAnyMark) {
                    scores[sId] = Math.round(studentTotal * 100) / 100;
                }
            });
        } catch (err) {
            console.error("Marks fetch error:", err);
        }
        return scores;
    }

    // =========================================================================
    // CLOUD LOADERS
    // =========================================================================
    async function loadSSC27ExamsFromCloud() {
        s27ExamRegistry = [];
        try {
            const res = await fetch(`${FIREBASE_BASE_URL}/cpscl_ssc27_exams.json`);
            if (res.ok) {
                const data = await res.json();
                if (data) {
                    s27ExamRegistry = Array.isArray(data) ? data.filter(Boolean) : Object.values(data);
                }
            }
        } catch (e) {
            console.error("Firebase fetch error:", e);
        }

        renderSSC27ExamList();           // Tab 4 archive table
        populateSSC27ExamDropdown();     // Tab 2 seating dropdown
        populatePrintExamDropdown();     // Tab 3 print dropdown

        if (s27ExamRegistry.length > 0) {
            const sel = document.getElementById('s27TargetExamSelect');
            if (sel && (!sel.value || sel.value === '')) {
                sel.value = s27ExamRegistry[0].id;
                autoSelectSourceExamForTarget(sel.value);
            }
            window.loadSSC27StudentAllocation();
        }
    }

    let s27LoadingTeacherCachePromise = null;
    let s27LoadingAssignmentCachePromise = null;
    let s27RefreshCachePromise = null;

    async function loadTeacherCache(force = false) {
        if (!force && s27TeacherCache && s27TeacherCache.length) return s27TeacherCache;
        if (s27LoadingTeacherCachePromise && !force) return s27LoadingTeacherCachePromise;

        const fetchPromise = (async () => {
            try {
                const ts = Date.now();
                const [res1, res2, res3] = await Promise.all([
                    fetch(`${FIREBASE_BASE_URL}/cpscl_teachers.json?t=${ts}`, { cache: 'no-cache' }).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/cpscl_teacher_directory.json?t=${ts}`, { cache: 'no-cache' }).catch(() => null),
                    fetch(`${FIREBASE_BASE_URL}/teachers.json?t=${ts}`, { cache: 'no-cache' }).catch(() => null)
                ]);

                const teacherMap = new Map();
                const processList = (raw) => {
                    if (!raw) return;
                    const entries = Array.isArray(raw)
                        ? raw.map((t, idx) => [t ? (t.emp_id || t.empId || t.teacher_id || t.id || idx) : null, t])
                        : Object.entries(raw);

                    entries.forEach(([k, t]) => {
                        if (!t || typeof t !== 'object') return;
                        if (t.status === 'Inactive') return;
                        const tid = String(t.emp_id || t.empId || t.EMP_ID || t.teacher_id || t.id || k || '').trim();
                        if (!tid) return;
                        const tname = String(t.name || t.Name || t.teacher_name || t.name_english || 'Teacher').trim();

                        const existing = teacherMap.get(tid) || {};
                        const tSubs = (Array.isArray(t.primary_subjects) && t.primary_subjects.length) ? t.primary_subjects : null;
                        const exSubs = (Array.isArray(existing.primary_subjects) && existing.primary_subjects.length) ? existing.primary_subjects : null;
                        const primarySubs = (tSubs && exSubs)
                            ? Array.from(new Set([...exSubs, ...tSubs]))
                            : (tSubs || exSubs || t.primary_subjects || existing.primary_subjects || []);
                        const primarySubStr = (t.primary_subject && String(t.primary_subject).trim())
                            || (existing.primary_subject && String(existing.primary_subject).trim())
                            || (Array.isArray(primarySubs) && primarySubs.length ? primarySubs.join(', ') : '');

                        teacherMap.set(tid, {
                            ...existing,
                            ...t,
                            id: tid,
                            emp_id: tid,
                            teacher_id: tid,
                            name: tname,
                            teacher_name: tname,
                            primary_subjects: Array.isArray(primarySubs) && primarySubs.length ? primarySubs : (primarySubStr ? primarySubStr.split(',').map(s => s.trim()).filter(Boolean) : []),
                            primary_subject: primarySubStr,
                            subject: t.subject || existing.subject || primarySubStr
                        });
                    });
                };

                if (res1 && res1.ok) {
                    try {
                        const d1 = await res1.json();
                        processList(d1);
                    } catch (_) {}
                }
                if (res2 && res2.ok) {
                    try {
                        const d2 = await res2.json();
                        processList(d2);
                    } catch (_) {}
                }
                if (res3 && res3.ok) {
                    try {
                        const d3 = await res3.json();
                        processList(d3);
                    } catch (_) {}
                }

                s27TeacherCache = Array.from(teacherMap.values());
                s27TeacherCache.sort((a, b) => (a.teacher_name || '').localeCompare(b.teacher_name || ''));
            } catch (e) {
                console.warn("Teacher fetch error:", e);
            }
            if (!s27TeacherCache) s27TeacherCache = [];
            return s27TeacherCache;
        })();

        s27LoadingTeacherCachePromise = fetchPromise;
        const result = await fetchPromise;
        s27LoadingTeacherCachePromise = null;
        return result;
    }

    async function loadAssignmentCache(force = false) {
        if (!force && s27AssignmentCache && Object.keys(s27AssignmentCache).length) return s27AssignmentCache;
        if (s27LoadingAssignmentCachePromise && !force) return s27LoadingAssignmentCachePromise;

        const fetchPromise = (async () => {
            try {
                const ts = Date.now();
                const res = await fetch(`${FIREBASE_BASE_URL}/teaching_assignments.json?t=${ts}`, { cache: 'no-cache' });
                if (res.ok) {
                    const data = await res.json();
                    s27AssignmentCache = data || {};
                }
            } catch (e) {
                console.warn("Assignment cache fetch error:", e);
            }
            if (!s27AssignmentCache) s27AssignmentCache = {};
            return s27AssignmentCache;
        })();

        s27LoadingAssignmentCachePromise = fetchPromise;
        const result = await fetchPromise;
        s27LoadingAssignmentCachePromise = null;
        return result;
    }

    async function silentRefreshTeacherCache() {
        try {
            s27RefreshCachePromise = Promise.all([
                loadTeacherCache(true),
                loadAssignmentCache(true)
            ]);
            await s27RefreshCachePromise;
            if (s27BatchSelectedSubjects && s27BatchSelectedSubjects.size > 0) {
                await renderBatchResolverBox();
            }
        } catch (err) {
            console.warn("Silent teacher cache refresh error:", err);
        } finally {
            s27RefreshCachePromise = null;
        }
    }
    window.silentRefreshSSC27TeacherCache = silentRefreshTeacherCache;

    async function getRealStudents(includeInactive = false) {
        let allStudents = [];
        try {
            const res = await fetch(`${FIREBASE_BASE_URL}/cpscl_students.json`);
            if (res.ok) {
                const val = await res.json();
                if (val) allStudents = Array.isArray(val) ? val : Object.values(val);
            }
        } catch (err) {
            console.error("Firebase student fetch error:", err);
        }

        return allStudents.filter(s => {
            if (!includeInactive) {
                const isActive = String(s.status || 'Active').toLowerCase() === 'active';
                if (!isActive) return false;
            }
            const cName = String(s.class_name || s.class || s['Class Name *'] || '').trim().toLowerCase();
            const bName = String(s.section_batch || s.section || s.batch || s['Section/Batch *'] || '').trim().toLowerCase();
            const isClass10 = cName.includes('10') || cName.includes('ten') || cName.includes('ssc');
            const isSSC27 = bName.includes('ssc') || bName.includes('27') || bName.includes('prep');
            const isClass8 = cName.includes('eight') || cName.includes('8') || bName.includes('scholarship');
            return (isClass10 || isSSC27) && !isClass8;
        });
    }

    function getStudentId(student) {
        return String(student.student_id || student.std_id || student.id || student['Student ID *'] || '').trim();
    }

    async function saveSSC27Overrides(examId, allocations, meritOrder, saveMeritOrder, replaceMeritOrder, isWeeklyPromotion) {
        const path = `cpscl_exam_group_overrides/${examId}`;
        try {
            let currentData = {};
            const res = await fetch(`${FIREBASE_BASE_URL}/${path}.json`);
            if (res.ok) {
                const raw = await res.json();
                if (raw) currentData = raw;
            }
            const mergedData = { ...currentData, ...allocations };
            await fetch(`${FIREBASE_BASE_URL}/${path}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mergedData)
            });

            if (saveMeritOrder) {
                const meritPath = `cpscl_exam_group_overrides/${examId}_merit_order`;
                const mRes = await fetch(`${FIREBASE_BASE_URL}/${meritPath}.json`);
                const currentMerit = mRes.ok ? await mRes.json() : null;
                if (!currentMerit || replaceMeritOrder) {
                    await fetch(`${FIREBASE_BASE_URL}/${meritPath}.json`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(meritOrder)
                    });
                }
            }

            if (isWeeklyPromotion) {
                await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${examId}_is_weekly.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(true)
                });
            }
        } catch (e) {
            console.error("Overrides save error:", e);
        }
    }

    // =========================================================================
    // GROUP-SPECIFIC SUBJECT TRACK FILTERING & TEACHER RESOLVER ENGINE
    // =========================================================================
    function getFilteredSubjectsForGroup(groupName) {
        if (!groupName) return [];
        const grpLower = String(groupName).toLowerCase();

        // Core Subjects (Available to All Groups)
        const core = [
            "Bangla 1st Paper",
            "Bangla 2nd Paper",
            "English 1st Paper",
            "English 2nd Paper",
            "Mathematics",
            "Information & Communication Technology",
            "Islam & Moral Education",
            "Hindu Religion & Moral Education",
            "Bangladesh & Global Studies"
        ];

        // Humanities Track (Group D - Humanities)
        if (grpLower.includes('humanities')) {
            return [
                ...core,
                "General Science",
                "History of Bangladesh & World Civilization",
                "Geography & Environment",
                "Civics & Citizenship",
                "Agriculture Studies",
                "Home Science"
            ];
        }

        // Business Studies Track (Group D - Business Studies)
        if (grpLower.includes('business')) {
            return [
                ...core,
                "General Science",
                "Accounting",
                "Finance & Banking",
                "Business Entrepreneurship",
                "Agriculture Studies",
                "Home Science"
            ];
        }

        // Science Tracks (Group A, B, C)
        return [
            ...core,
            "Physics",
            "Chemistry",
            "Biology",
            "Higher Mathematics",
            "Agriculture Studies",
            "Home Science"
        ];
    }

    function getTrackDisplayName(groupName) {
        if (!groupName) return '';
        const grpLower = String(groupName).toLowerCase();
        if (grpLower.includes('humanities')) return 'Humanities Track';
        if (grpLower.includes('business')) return 'Business Studies Track';
        return 'Science Track';
    }

    function matchAssignmentRecord(rec, subject, group) {
        if (!rec) return false;
        const recSub = String(rec.subject || rec.subjectName || '').trim();
        const sub = String(subject || '').trim();

        const normG = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const recG  = normG(rec.group || rec.groupName || '');
        const slotG = normG(group || '');

        let grpMatch = !recG || recG === 'all' || recG === 'allgroups' || recG === slotG ||
                       cleanFirebaseKey(rec.group || '').toLowerCase() === cleanFirebaseKey(group || '').toLowerCase();

        const isBiz = g => g.includes('business') || g.includes('commerce') || g.includes('groupd');
        const isHum = g => g.includes('humanities') || g.includes('arts') || g.includes('groupe');
        const isSci = g => g.includes('science') || g.includes('groupa') || g.includes('groupb') || g.includes('groupc');

        if (!grpMatch) {
            if (isBiz(recG) && isBiz(slotG)) grpMatch = true;
            else if (isHum(recG) && isHum(slotG)) grpMatch = true;
            else if (isSci(recG) && isSci(slotG)) {
                const getSec = g => (g.includes('groupa') ? 'a' : g.includes('groupb') ? 'b' : g.includes('groupc') ? 'c' : '');
                grpMatch = !getSec(recG) || !getSec(slotG) || getSec(recG) === getSec(slotG);
            }
        }
        if (!grpMatch) return false;

        const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanSub = cleanFirebaseKey(sub).toLowerCase();
        const targetSubNorm = norm(sub);
        const rNorm = norm(recSub);

        if (cleanFirebaseKey(recSub).toLowerCase() === cleanSub) return true;
        if (rNorm === targetSubNorm) return true;
        if (rNorm.replace('and', '') === targetSubNorm.replace('and', '')) return true;
        if (recSub.includes(',')) {
            const parts = recSub.split(',').map(p => p.trim());
            if (parts.some(p => {
                const pn = norm(p);
                return pn === targetSubNorm || pn.replace('and', '') === targetSubNorm.replace('and', '') || cleanFirebaseKey(p).toLowerCase() === cleanSub;
            })) {
                return true;
            }
        }
        if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.subjectKey === 'function') {
            const k1 = window.CPSCL_MASTER.subjectKey(recSub);
            const k2 = window.CPSCL_MASTER.subjectKey(sub);
            if (k1 && k2 && k1 === k2) return true;
        }
        return false;
    }

    function teacherMatchesSubject(t, subject) {
        if (!t || !subject) return false;
        const normSub = String(subject).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanSub = cleanFirebaseKey(subject).toLowerCase();

        const checkMatch = (val) => {
            if (!val) return false;
            if (Array.isArray(val)) {
                return val.some(item => checkMatch(item));
            }
            if (typeof val === 'string') {
                const s = val.trim();
                if (!s) return false;
                const normVal = s.toLowerCase().replace(/[^a-z0-9]/g, '');
                if (s === subject || s.toLowerCase() === String(subject).trim().toLowerCase()) return true;
                if (normVal && normVal === normSub) return true;
                if (normVal && normVal.replace('and', '') === normSub.replace('and', '')) return true;
                if (cleanFirebaseKey(s).toLowerCase() === cleanSub) return true;
                if (s.includes(',')) {
                    const parts = s.split(',').map(p => p.trim());
                    if (parts.some(p => checkMatch(p))) return true;
                }
                if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.subjectKey === 'function') {
                    const k1 = window.CPSCL_MASTER.subjectKey(s);
                    const k2 = window.CPSCL_MASTER.subjectKey(subject);
                    if (k1 && k2 && k1 === k2) return true;
                }
            }
            return false;
        };

        if (checkMatch(t.primary_subjects)) return true;
        if (checkMatch(t.primary_subject)) return true;
        if (checkMatch(t.subjects)) return true;
        if (checkMatch(t.subject)) return true;
        return false;
    }

    async function resolveTeachersForSlot(subject, group) {
        if (s27RefreshCachePromise) {
            try { await s27RefreshCachePromise; } catch (_) {}
        }
        const [teachers, assignments] = await Promise.all([loadTeacherCache(), loadAssignmentCache()]);

        const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanSub = cleanFirebaseKey(subject).toLowerCase();
        const targetSubNorm = norm(subject);

        const isSubMatch = (recSub) => {
            if (!recSub) return false;
            const rNorm = norm(recSub);
            if (rNorm === targetSubNorm) return true;
            if (cleanFirebaseKey(recSub).toLowerCase() === cleanSub) return true;
            if (rNorm.replace('and', '') === targetSubNorm.replace('and', '')) return true;
            if (String(recSub).includes(',')) {
                const parts = String(recSub).split(',').map(p => p.trim());
                if (parts.some(p => isSubMatch(p))) return true;
            }
            if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.subjectKey === 'function') {
                const k1 = window.CPSCL_MASTER.subjectKey(recSub);
                const k2 = window.CPSCL_MASTER.subjectKey(subject);
                if (k1 && k2 && k1 === k2) return true;
            }
            return false;
        };

        let matched = [];

        // Tier 1: Match assignments with group + subject
        if (assignments && typeof assignments === 'object') {
            Object.values(assignments).forEach(rec => {
                if (!rec || !isSubMatch(rec.subject || rec.subjectName)) return;
                if (matchAssignmentRecord(rec, subject, group)) {
                    const tId = String(rec.teacherId || rec.empId || rec.teacher_id || rec.emp_id || rec.id || '').trim();
                    const tName = String(rec.teacherName || rec.name || rec.teacher_name || 'Teacher').trim();
                    if (tId) matched.push({ ...rec, teacherId: tId, teacherName: tName, empId: tId });
                }
            });
        }

        // Tier 2: If no exact group match, fallback to ANY assignment matching subject
        if (matched.length === 0 && assignments && typeof assignments === 'object') {
            Object.values(assignments).forEach(rec => {
                if (!rec || !isSubMatch(rec.subject || rec.subjectName)) return;
                const tId = String(rec.teacherId || rec.empId || rec.teacher_id || rec.emp_id || rec.id || '').trim();
                const tName = String(rec.teacherName || rec.name || rec.teacher_name || 'Teacher').trim();
                if (tId) matched.push({ ...rec, teacherId: tId, teacherName: tName, empId: tId });
            });
        }

        // Tier 3: Match teacher profile primary_subjects / subject fields & assignments scan
        if (teachers && Array.isArray(teachers)) {
            teachers.forEach(t => {
                const tId = String(t.teacher_id || t.emp_id || t.empId || t.id || '').trim();
                const hasAssignmentMatch = Boolean(tId && assignments && typeof assignments === 'object' &&
                    Object.values(assignments).some(a => {
                        if (!a) return false;
                        const aId = String(a.teacherId || a.empId || a.teacher_id || a.emp_id || a.id || '').trim();
                        return aId === tId && isSubMatch(a.subject || a.subjectName);
                    }));
                if (teacherMatchesSubject(t, subject) || hasAssignmentMatch) {
                    const tName = String(t.name || t.Name || t.teacher_name || t.name_english || 'Teacher').trim();
                    if (tId) matched.push({ ...t, teacherId: tId, teacherName: tName, empId: tId });
                }
            });
        }

        // Deduplicate by teacherId
        const seenIds = new Set();
        matched = matched.filter(t => {
            const id = String(t.teacherId || t.empId || t.id || '').trim();
            if (!id || seenIds.has(id)) return false;
            seenIds.add(id);
            return true;
        });

        // Enrich teacher names from teachers cache if missing or placeholder
        matched.forEach(m => {
            const mId = String(m.teacherId || m.empId || m.id || '').trim();
            const full = (teachers || []).find(t => String(t.teacher_id || t.emp_id || t.id || '').trim() === mId);
            if (full) {
                m.teacherName = full.teacher_name || full.name || m.teacherName;
                if (!m.empId || m.empId === 'EMP-?') {
                    m.empId = full.emp_id || full.id || m.teacherId;
                }
            }
        });

        return { matched, teachers, matchKey: `${cleanSub}_${cleanFirebaseKey(group)}` };
    }
    window.resolveTeachersForSlot = resolveTeachersForSlot;

    // =========================================================================
    // MAIN UI RENDER
    // =========================================================================
    async function renderSSC27UI() {
        const mainWrapper = document.querySelector('.main-wrapper');
        if (!mainWrapper) return;

        let panel = document.getElementById('cpscl-ssc27-main-view');
        if (!panel) {
            panel = document.createElement('div');
            panel.className = 'view-panel active';
            panel.id = 'cpscl-ssc27-main-view';
            mainWrapper.appendChild(panel);
        }
        panel.classList.add('active');

        // Reset slot state on fresh render
        s27StagedSlots = [];
        s27CurrentRoutine = s27StagedSlots;
        s27BatchSelectedSubjects.clear();
        s27TeacherCache = null;
        s27AssignmentCache = null;

        panel.innerHTML = `
            <div class="s27-wrapper">
                <div class="s27-header">
                    <h1><i class="fa-solid fa-graduation-cap"></i> SSC 27 Preparatory Management Suite</h1>
                    <div class="s27-badge"><i class="fa-solid fa-cloud-bolt"></i> 100% Direct Cloud Active</div>
                </div>

                <!-- NAV TABS -->
                <div class="s27-nav-tabs">
                    <button type="button" class="s27-tab-btn active" id="s27TabBtn1" onclick="window.switchSSC27Tab('tab1')">
                        <i class="fa-solid fa-file-pen"></i> 1. Exam Routine &amp; Teachers
                    </button>
                    <button type="button" class="s27-tab-btn" id="s27TabBtn2" onclick="window.switchSSC27Tab('tab2')">
                        <i class="fa-solid fa-shuffle"></i> 2. Seating &amp; Group Allocation
                    </button>
                    <button type="button" class="s27-tab-btn" id="s27TabBtn3" onclick="window.switchSSC27Tab('tab3')">
                        <i class="fa-solid fa-print"></i> 3. Blank Sheet Print Station
                    </button>
                    <button type="button" class="s27-tab-btn" id="s27TabBtn4" onclick="window.switchSSC27Tab('tab4')">
                        <i class="fa-solid fa-box-archive"></i> 4. Exam Archive &amp; Safe Edit
                    </button>
                </div>

                <!-- ===== TAB 1: EXAM ROUTINE & TEACHERS — full-width vertical stack ===== -->
                <div class="s27-tab-content active" id="s27TabContent1">
                    <form id="s27ExamForm" onsubmit="window.handleSSC27Submit(event)">

                        <!-- CARD 1: Exam Basics + Slot Builder -->
                        <div class="s27-card">
                            <div class="s27-card-title">
                                <span><i class="fa-solid fa-file-pen"></i> Create Preparatory Daily Test</span>
                            </div>

                            <!-- Row 1: 3-col exam details -->
                            <div style="display: grid; grid-template-columns: 1.6fr 0.8fr 1fr; gap: 16px; margin-bottom: 6px;">
                                <div class="s27-form-group" style="margin:0;">
                                    <label>Exam Title *</label>
                                    <input type="text" id="s27ExamName" class="s27-control" placeholder="e.g., Daily Test-08" required>
                                </div>
                                <div class="s27-form-group" style="margin:0;">
                                    <label>Target Class</label>
                                    <input type="text" id="s27ClassName" class="s27-control" value="Class 10" readonly style="background:#f8fafc; font-weight:700; color:#059669;">
                                </div>
                                <div class="s27-form-group" style="margin:0;">
                                    <label>Exam Date *</label>
                                    <input type="date" id="s27ExamDate" class="s27-control" value="${new Date().toISOString().split('T')[0]}" required>
                                </div>
                            </div>

                            <!-- Row 2: Fast Batch Multi-Subject Slot Builder -->
                            <div style="margin-top: 20px; border-top: 2px solid #f1f5f9; padding-top: 18px;">
                                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 14px;">
                                    <div>
                                        <div style="display: flex; align-items: center; gap: 10px;">
                                            <i class="fa-solid fa-layer-group" style="color: #059669; font-size: 1.05rem;"></i>
                                            <span style="font-size: 0.95rem; font-weight: 800; color: #0f172a;">Fast Batch Multi-Subject Selector</span>
                                        </div>
                                        <span style="font-size: 0.78rem; color: #64748b; font-weight: 600;">Select Group → Click Subject Pills to select multiple subjects → Resolve Teachers → Add All</span>
                                    </div>
                                    <div id="s27PillActionBtns" style="display: none; align-items: center; gap: 8px;">
                                        <button type="button" class="s27-btn-add" onclick="window.selectAllBatchPills()" style="font-size:0.75rem; padding:4px 12px;">
                                            <i class="fa-solid fa-check-double"></i> Select All
                                        </button>
                                        <button type="button" class="s27-btn-add" onclick="window.clearBatchPillSelection()" style="font-size:0.75rem; padding:4px 12px; color:#dc2626; border-color:#fca5a5;">
                                            <i class="fa-solid fa-xmark"></i> Clear Selection
                                        </button>
                                    </div>
                                </div>

                                <!-- Routine Group Selection -->
                                <div style="display: flex; gap: 14px; align-items: center; flex-wrap: wrap; margin-bottom: 8px;">
                                    <div style="width: 280px;">
                                        <label style="font-size: 0.82rem; font-weight: 700; color: #0f172a; display: block; margin-bottom: 4px;">Routine Group *</label>
                                        <select id="s27SlotGroup" class="s27-control" onchange="window.onSlotGroupChange(this.value)">
                                            <option value="">— Select Routine Group —</option>
                                            <option value="Group A (Science)">Group A (Science)</option>
                                            <option value="Group B (Science)">Group B (Science)</option>
                                            <option value="Group C (Science)">Group C (Science)</option>
                                            <option value="Group D (Humanities)">Group D (Humanities)</option>
                                            <option value="Group D (Business Studies)">Group D (Business Studies)</option>
                                        </select>
                                    </div>
                                    <div id="s27GroupTrackBadgeContainer" style="margin-top: 22px;"></div>
                                </div>

                                <!-- Quick Group Selection Pills -->
                                <div style="margin-bottom: 12px;">
                                    <span style="font-size:0.75rem; font-weight:700; color:#64748b; margin-bottom:5px; display:block;">Quick Select Group:</span>
                                    <div class="s27-pills-box" id="s27RoutineGroupPills" style="margin-top:2px; margin-bottom:6px;">
                                        <button type="button" class="s27-pill-interactive s27-group-pill" data-group="Group A (Science)" onclick="window.selectRoutineGroupPill('Group A (Science)')">Group A (Science)</button>
                                        <button type="button" class="s27-pill-interactive s27-group-pill" data-group="Group B (Science)" onclick="window.selectRoutineGroupPill('Group B (Science)')">Group B (Science)</button>
                                        <button type="button" class="s27-pill-interactive s27-group-pill" data-group="Group C (Science)" onclick="window.selectRoutineGroupPill('Group C (Science)')">Group C (Science)</button>
                                        <button type="button" class="s27-pill-interactive s27-group-pill" data-group="Group D (Humanities)" onclick="window.selectRoutineGroupPill('Group D (Humanities)')">Group D (Humanities)</button>
                                        <button type="button" class="s27-pill-interactive s27-group-pill" data-group="Group D (Business Studies)" onclick="window.selectRoutineGroupPill('Group D (Business Studies)')">Group D (Business Studies)</button>
                                    </div>
                                </div>

                                <!-- Filtered Subject Pills Container -->
                                <div id="s27SubjectPillsSection" style="margin-top: 10px;">
                                    <div style="font-size:0.82rem; font-weight:700; color:#334155; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                                        <span>Track Subjects</span>
                                        <span id="s27PillsCountBadge" style="font-size:0.72rem; color:#64748b; font-weight:600;"></span>
                                    </div>
                                    <div id="s27SubjectPillsContainer" class="s27-pills-box" style="margin-bottom: 14px;">
                                        <span style="font-size:0.82rem; color:#94a3b8; padding:8px 0; display:inline-block;">
                                            <i class="fa-solid fa-arrow-up"></i> Select a Routine Group above to view applicable track subjects.
                                        </span>
                                    </div>
                                </div>

                                <!-- Inline Batch Teacher Resolver Box -->
                                <div id="s27BatchResolverArea"></div>
                            </div>
                        </div>

                        <!-- CARD 2: Today's Staged Routine Slots (full-width) -->
                        <div class="s27-card">
                            <div class="s27-card-title">
                                <span>
                                    <i class="fa-solid fa-table-list"></i>
                                    Today's Staged Routine Slots
                                    <span class="s27-count-badge" id="s27SlotCountBadge">0</span>
                                </span>
                                <button type="button" class="s27-btn-add" onclick="window.clearStagedSlots()" style="font-size:0.78rem; padding:5px 14px;">
                                    <i class="fa-solid fa-trash"></i> Clear All
                                </button>
                            </div>
                            <div class="s27-slot-card">
                                <table class="s27-table">
                                    <thead>
                                        <tr>
                                            <th style="width:200px;">GROUP</th>
                                            <th>SUBJECT</th>
                                            <th>ASSIGNED TEACHER</th>
                                            <th style="text-align:center; width:100px;">FULL MARKS</th>
                                            <th style="text-align:right; width:60px;">ACTION</th>
                                        </tr>
                                    </thead>
                                    <tbody id="s27StagedSlotsTbody">
                                        <tr><td colspan="5" style="text-align:center; color:#94a3b8; padding:30px; font-size:0.88rem;">
                                            <i class="fa-solid fa-inbox" style="font-size:1.5rem; display:block; margin-bottom:8px; opacity:0.4;"></i>
                                            No slots staged yet. Use the Slot Builder above to add subject assignments.
                                        </td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- ACCORDION: Routine Groups & Merit Cutoffs -->
                        <div style="margin-bottom: 20px;">
                            <button type="button" class="s27-accordion-btn" id="s27GroupAccordionBtn" onclick="window.toggleGroupAccordion()">
                                <span style="display:flex; align-items:center; gap:10px;">
                                    <i class="fa-solid fa-sliders" style="color:#059669;"></i>
                                    Advanced: Routine Groups &amp; Merit Cutoffs
                                    <span style="background:#f1f5f9; color:#64748b; font-size:0.75rem; padding:2px 10px; border-radius:50px; font-weight:700;">5 Configured</span>
                                </span>
                                <i class="fa-solid fa-chevron-down" id="s27GroupAccordionChevron" style="transition:transform 0.25s; color:#94a3b8;"></i>
                            </button>
                            <div class="s27-accordion-body" id="s27GroupAccordionBody">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 8px;">
                                    <span style="font-size:0.82rem; color:#166534; font-weight:600;">
                                        <i class="fa-solid fa-circle-info"></i>
                                        Define the merit rank cutoffs for each group. These determine how students are split into groups.
                                    </span>
                                    <button type="button" class="s27-btn-add" onclick="window.addSSC27GroupRow('', '', '')">
                                        <i class="fa-solid fa-plus"></i> Add Group
                                    </button>
                                </div>
                                <div id="s27GroupRulesContainer"></div>
                            </div>
                        </div>

                        <!-- SAVE BUTTON -->
                        <button type="submit" class="s27-btn-submit" id="s27SubmitBtn" style="height:52px; font-size:1rem; border-radius:50px !important; box-shadow: 0 6px 20px rgba(5,150,105,0.3);">
                            <i class="fa-solid fa-floppy-disk"></i> Save Exam &amp; Publish Duties to Cloud
                        </button>

                    </form>
                </div>

                <!-- ===== TAB 2: SEATING & GROUP ALLOCATION ===== -->
                <div class="s27-tab-content" id="s27TabContent2">
                    <div class="s27-card">
                        <div class="s27-card-title">
                            <div>
                                <span><i class="fa-solid fa-users-viewfinder"></i> Student Group Allocation &amp; Seating</span>
                                <div id="s27SeatingInfoBadge" style="font-size: 0.82rem; color: #059669; font-weight: 700; margin-top: 3px;">
                                    <i class="fa-solid fa-circle-check"></i> Groups Locked • Bench seating arranged by rawMark within each group
                                </div>
                            </div>
                            <div style="display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap;">
                                <div style="display: flex; flex-direction: column; gap: 3px;">
                                    <label for="s27TargetExamSelect" style="font-size: 0.72rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; padding-left: 8px;">Target Exam:</label>
                                    <select id="s27TargetExamSelect" class="s27-control" style="width: 280px; height: 38px; font-size: 0.85rem;" onchange="window.onSSC27TargetExamChange()"></select>
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 3px;">
                                    <label for="s27SourceExamSelect" style="font-size: 0.72rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; padding-left: 8px;">Seating Based on Result of:</label>
                                    <select id="s27SourceExamSelect" class="s27-control" style="width: 280px; height: 38px; font-size: 0.85rem;" onchange="window.onSSC27SourceExamChange()"></select>
                                </div>
                            </div>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 50px; padding: 10px 20px; margin-bottom: 16px; flex-wrap: wrap; gap: 10px;">
                            <input type="text" id="s27StudentSearch" class="s27-control" style="max-width: 320px; height: 38px;" placeholder="Search student by Name or ID..." oninput="window.filterSSC27Students()">
                            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                                <span id="s27SelectedLabel" style="font-size: 0.85rem; font-weight: 700; color: #64748b;">0 Selected</span>
                                <select id="s27TransferGroupSelect" class="s27-control" style="width: 220px; height: 38px;">
                                    <option value="">-- Shift to Group --</option>
                                </select>
                                <button type="button" class="s27-btn-add" style="background: #2563eb; color: #fff; border: none; height: 38px;" onclick="window.moveSelectedStudentToGroup()">Transfer</button>
                            </div>
                        </div>
                        <div id="s27GroupFilterPills" style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px;"></div>
                        <div style="overflow-x: auto; border: 1px solid #eef2f5; border-radius: 8px; -webkit-overflow-scrolling: touch;">
                            <table class="s27-table">
                                <thead>
                                    <tr>
                                        <th style="width: 120px;">GROUP SEAT / RANK</th>
                                        <th style="width: 140px;">STUDENT ID</th>
                                        <th>STUDENT NAME</th>
                                        <th style="text-align: right; width: 220px;">ASSIGNED GROUP</th>
                                    </tr>
                                </thead>
                                <tbody id="s27StudentTableTbody"></tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- ===== TAB 3: BLANK SHEET PRINT STATION ===== -->
                <div class="s27-tab-content" id="s27TabContent3">
                    <div class="s27-print-grid">
                        <div class="s27-card">
                            <div class="s27-card-title">
                                <span><i class="fa-solid fa-print"></i> Blank Sheet Print Station</span>
                            </div>
                            <div class="s27-form-group">
                                <label>Select Exam</label>
                                <select id="s27PrintExamSelect" class="s27-control" onchange="window.onPrintExamChange()"></select>
                            </div>
                            <div class="s27-form-group">
                                <label>Select Track / Group to Print</label>
                                <select id="s27PrintGroupSelect" class="s27-control" onchange="window.onPrintGroupOrSubjectChange()"></select>
                            </div>
                            <div class="s27-form-group">
                                <label>Select Subject</label>
                                <select id="s27PrintSubjectSelect" class="s27-control" onchange="window.onPrintGroupOrSubjectChange()"></select>
                            </div>
                            <div style="margin-top:18px;">
                                <button type="button" class="s27-btn-submit" onclick="window.executeSSC27BlankPrint()">
                                    <i class="fa-solid fa-print"></i> Print Clean Vector Blank Sheet
                                </button>
                            </div>
                        </div>
                        <div class="s27-card">
                            <div class="s27-card-title">
                                <span><i class="fa-solid fa-eye"></i> Sheet Preview</span>
                            </div>
                            <div class="s27-print-preview" id="s27PrintPreviewBox">
                                <p style="color:#94a3b8; text-align:center; margin-top:30px;"><i class="fa-solid fa-file-circle-question fa-2x"></i><br>Select exam, group, and subject to preview the blank sheet.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ===== TAB 4: EXAM ARCHIVE & SAFE EDIT ===== -->
                <div class="s27-tab-content" id="s27TabContent4">
                    <div class="s27-card">
                        <div class="s27-card-title">
                            <span><i class="fa-solid fa-box-archive"></i> Firebase Cloud Registered Exams — Archive</span>
                            <button type="button" class="s27-btn-add" onclick="window.refreshSSC27Archive()">
                                <i class="fa-solid fa-rotate"></i> Refresh
                            </button>
                        </div>
                        <div style="overflow-x: auto; -webkit-overflow-scrolling: touch;">
                            <table class="s27-table">
                                <thead>
                                    <tr>
                                        <th>EXAM TITLE</th>
                                        <th>DATE</th>
                                        <th>STATUS</th>
                                        <th style="text-align: right;">ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody id="s27ExamListTbody"></tbody>
                            </table>
                        </div>
                    </div>
                </div>

            </div>

            <!-- Routine Slot & Duty Editor Modal (Upgraded Safe Edit) -->
            <div id="s27EditModal" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.55); z-index:999999; display:none; align-items:center; justify-content:center; padding:12px;">
                <div style="background:#fff; border-radius:20px; width:100%; max-width:820px; padding:26px; box-shadow:0 15px 40px rgba(0,0,0,0.28); max-height:92vh; overflow-y:auto;">

                    <!-- Modal Header -->
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1.5px solid #e2e8f0; padding-bottom:12px;">
                        <div>
                            <h4 style="margin:0; font-size:1.1rem; font-weight:800; color:#0f172a;"><i class="fa-solid fa-layer-group" style="color:#2563eb;"></i> Edit Exam — Routine Slots &amp; Duty Assignments</h4>
                            <span id="s27EditModalExamName" style="font-size:0.82rem; font-weight:700; color:#059669;"></span>
                        </div>
                        <button type="button" onclick="window.closeSSC27EditModal()" style="border:none; background:none; font-size:1.4rem; cursor:pointer; color:#64748b;" title="Close">✕</button>
                    </div>

                    <!-- Safety Notice -->
                    <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:10px 15px; border-radius:12px; margin-bottom:16px; font-size:0.82rem; color:#166534;">
                        <i class="fa-solid fa-shield-halved"></i> <strong>Safe Edit:</strong> Student marks in <code>cpscl_exam_marks</code> are never touched. Only routine slots and teacher duties are updated.
                    </div>

                    <!-- Exam Meta -->
                    <div style="display:grid; grid-template-columns: 1.4fr 1fr; gap:12px; margin-bottom:18px;">
                        <div class="s27-form-group" style="margin:0;">
                            <label>Exam Title *</label>
                            <input type="text" id="s27EditExamTitle" class="s27-control" placeholder="e.g. Daily Test-05" required>
                        </div>
                        <div class="s27-form-group" style="margin:0;">
                            <label>Exam Date *</label>
                            <input type="date" id="s27EditExamDate" class="s27-control" required>
                        </div>
                    </div>

                    <!-- Current Routine Slots Table -->
                    <div style="margin-bottom:20px;">
                        <div style="font-size:0.88rem; font-weight:800; color:#0f172a; margin-bottom:10px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <i class="fa-solid fa-table-list" style="color:#059669;"></i>
                                Current Routine Slots
                                <span class="s27-count-badge" id="s27EditSlotCountBadge">0</span>
                            </div>
                            <button type="button" class="s27-btn-add" style="background:#fee2e2; color:#dc2626; border-color:#fca5a5; padding:4px 12px; font-size:0.75rem;" onclick="window.clearAllEditSlots()"><i class="fa-solid fa-trash"></i> Clear All Slots</button>
                        </div>
                        <div style="overflow-x:auto; border:1.5px solid #e2e8f0; border-radius:12px;">
                            <table class="s27-table">
                                <thead>
                                    <tr>
                                        <th style="min-width:160px;">GROUP</th>
                                        <th>SUBJECT</th>
                                        <th>ASSIGNED TEACHER</th>
                                        <th style="text-align:center; width:90px;">MARKS</th>
                                        <th style="text-align:right; width:60px;">ACTION</th>
                                    </tr>
                                </thead>
                                <tbody id="s27EditRoutineTbody">
                                    <tr><td colspan="5" style="text-align:center; color:#94a3b8; padding:20px; font-size:0.85rem;"><i class="fa-solid fa-circle-notch fa-spin"></i> Loading slots...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- In-Modal Slot Builder -->
                    <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:16px; padding:18px; margin-bottom:18px;">
                        <div style="font-size:0.88rem; font-weight:800; color:#0f172a; margin-bottom:14px; display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-plus-circle" style="color:#059669;"></i> Add / Re-assign Slot
                        </div>
                        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end;">
                            <!-- Group -->
                            <div class="sb-field" style="min-width:175px; flex:1;">
                                <label style="font-size:0.8rem; font-weight:700; color:#0f172a; display:block; margin-bottom:4px;">Routine Group *</label>
                                <select id="s27EditSlotGroup" class="s27-control" style="height:40px;" onchange="window.onEditSlotSelectionChange()">
                                    <option value="">— Select Group —</option>
                                    <option value="Group A (Science)">Group A (Science)</option>
                                    <option value="Group B (Science)">Group B (Science)</option>
                                    <option value="Group C (Science)">Group C (Science)</option>
                                    <option value="Group D (Humanities)">Group D (Humanities)</option>
                                    <option value="Group D (Business Studies)">Group D (Business Studies)</option>
                                </select>
                            </div>
                            <!-- Subject -->
                            <div class="sb-field" style="min-width:200px; flex:1.5;">
                                <label style="font-size:0.8rem; font-weight:700; color:#0f172a; display:block; margin-bottom:4px;">Subject *</label>
                                <select id="s27EditSlotSubject" class="s27-control" style="height:40px;" onchange="window.onEditSlotSelectionChange()">
                                    <option value="">— Select Subject —</option>
                                </select>
                            </div>
                            <!-- Teacher Resolver Area -->
                            <div class="s27-resolver-inline" style="min-width:240px; flex:2;">
                                <label style="font-size:0.8rem; font-weight:700; color:#0f172a; display:block; margin-bottom:4px;">Responsible Teacher</label>
                                <div id="s27EditTeacherResolverArea">
                                    <span style="font-size:0.82rem; color:#94a3b8; display:inline-block; padding:9px 0;">Select group &amp; subject to resolve teacher.</span>
                                </div>
                            </div>
                            <!-- Marks -->
                            <div class="sb-field" style="width:80px;">
                                <label style="font-size:0.8rem; font-weight:700; color:#0f172a; display:block; margin-bottom:4px;">Full Marks</label>
                                <input type="number" id="s27EditSlotMarks" class="s27-control" style="height:40px; text-align:center; padding:0 8px;" value="20" min="1">
                            </div>
                            <!-- Add Button -->
                            <div class="sb-field" style="justify-content:flex-end;">
                                <label style="visibility:hidden; font-size:0.8rem; display:block; margin-bottom:4px;">Add</label>
                                <button type="button" onclick="window.addEditModalSlot()"
                                    style="background:#059669; color:#fff; border:none; border-radius:50px; height:40px; padding:0 20px; font-size:0.85rem; font-weight:800; cursor:pointer; white-space:nowrap; display:inline-flex; align-items:center; gap:7px; box-shadow:0 3px 10px rgba(5,150,105,0.25); transition:0.2s;"
                                    onmouseover="this.style.background='#047857'" onmouseout="this.style.background='#059669'">
                                    <i class="fa-solid fa-plus"></i> Add / Re-assign Slot
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Footer Actions -->
                    <div style="display:flex; justify-content:flex-end; gap:10px; border-top:1.5px solid #e2e8f0; padding-top:14px;">
                        <button type="button" class="s27-btn-add" onclick="window.closeSSC27EditModal()">Cancel</button>
                        <button type="button" id="s27EditSaveBtn"
                            style="background:#2563eb; color:#fff; border:none; padding:10px 26px; border-radius:50px; font-size:0.9rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 3px 10px rgba(37,99,235,0.25); transition:0.2s;"
                            onmouseover="this.style.background='#1d4ed8'" onmouseout="this.style.background='#2563eb'"
                            onclick="window.saveSSC27SubjectChanges()">
                            <i class="fa-solid fa-cloud-arrow-up"></i> Save Changes to Cloud
                        </button>
                    </div>
                </div>
            </div>
        `;

        initSSC27DefaultForm();
        initSlotSubjectDropdown();
        loadTeacherCache();
        loadAssignmentCache();
        silentRefreshTeacherCache();
        await loadSSC27ExamsFromCloud();
    }

    // =========================================================================
    // TAB SWITCHING
    // =========================================================================
    window.switchSSC27Tab = function (tabKey) {
        ['tab1', 'tab2', 'tab3', 'tab4'].forEach((t, i) => {
            const idx = i + 1;
            const btn = document.getElementById(`s27TabBtn${idx}`);
            const content = document.getElementById(`s27TabContent${idx}`);
            if (btn) btn.classList.toggle('active', tabKey === t);
            if (content) {
                content.style.display = tabKey === t ? 'block' : 'none';
                content.classList.toggle('active', tabKey === t);
            }
        });
        if (tabKey === 'tab1') {
            silentRefreshTeacherCache();
        }
        if (tabKey === 'tab2') {
            populateSSC27ExamDropdown();
            window.loadSSC27StudentAllocation();
        }
        if (tabKey === 'tab3') {
            populatePrintExamDropdown();
        }
        if (tabKey === 'tab4') {
            renderSSC27ExamList();
        }
    };

    // =========================================================================
    // TAB 1 — FAST BATCH MULTI-SUBJECT SELECTOR & RESOLVER
    // =========================================================================
    function initSlotSubjectDropdown() {
        const sel = document.getElementById('s27SlotSubject');
        if (sel) {
            sel.innerHTML = '<option value="">-- Select Subject --</option>';
            getMasterSubjectList().forEach(sub => {
                sel.innerHTML += `<option value="${sub}">${sub}</option>`;
            });
        }
    }

    window.onSlotGroupChange = function (explicitGroup) {
        const slotGroupSelect = document.getElementById('s27SlotGroup');
        if (explicitGroup && slotGroupSelect && slotGroupSelect.value !== explicitGroup) {
            slotGroupSelect.value = explicitGroup;
        }
        const group = (slotGroupSelect || {}).value;
        s27BatchSelectedSubjects.clear();

        // Update active class on group pills if present
        document.querySelectorAll('.s27-group-pill').forEach(pill => {
            const pillGrp = pill.getAttribute('data-group');
            if (pillGrp === group) {
                pill.classList.add('selected');
            } else {
                pill.classList.remove('selected');
            }
        });

        // Trigger silent live background re-fetch so newly assigned subjects in Teacher Directory are instantly visible
        silentRefreshTeacherCache();

        const trackBadgeContainer = document.getElementById('s27GroupTrackBadgeContainer');
        const pillActionBtns = document.getElementById('s27PillActionBtns');
        const pillsCountBadge = document.getElementById('s27PillsCountBadge');

        if (!group) {
            if (trackBadgeContainer) trackBadgeContainer.innerHTML = '';
            if (pillActionBtns) pillActionBtns.style.display = 'none';
            if (pillsCountBadge) pillsCountBadge.textContent = '';
            const container = document.getElementById('s27SubjectPillsContainer');
            if (container) {
                container.innerHTML = `<span style="font-size:0.82rem; color:#94a3b8; padding:8px 0; display:inline-block;"><i class="fa-solid fa-arrow-up"></i> Select a Routine Group above to view applicable track subjects.</span>`;
            }
            renderBatchResolverBox();
            return;
        }

        const trackName = getTrackDisplayName(group);
        if (trackBadgeContainer) {
            trackBadgeContainer.innerHTML = `<span class="s27-group-badge" style="background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; font-size:0.8rem;"><i class="fa-solid fa-code-branch"></i> ${trackName}</span>`;
        }
        if (pillActionBtns) pillActionBtns.style.display = 'flex';

        renderSubjectPills();
        renderBatchResolverBox();
    };

    window.selectRoutineGroupPill = function (group) {
        const sel = document.getElementById('s27SlotGroup');
        if (sel) sel.value = group;
        window.onSlotGroupChange(group);
    };

    window.onSlotGroupOrSubjectChange = window.onSlotGroupChange;

    function renderSubjectPills() {
        const group = (document.getElementById('s27SlotGroup') || {}).value;
        const container = document.getElementById('s27SubjectPillsContainer');
        const pillsCountBadge = document.getElementById('s27PillsCountBadge');
        if (!container) return;

        if (!group) {
            container.innerHTML = `<span style="font-size:0.82rem; color:#94a3b8; padding:8px 0; display:inline-block;"><i class="fa-solid fa-arrow-up"></i> Select a Routine Group above to view applicable track subjects.</span>`;
            if (pillsCountBadge) pillsCountBadge.textContent = '';
            return;
        }

        const subjects = getFilteredSubjectsForGroup(group);
        const selCount = s27BatchSelectedSubjects.size;
        if (pillsCountBadge) {
            pillsCountBadge.textContent = `(${selCount} of ${subjects.length} selected)`;
        }

        container.innerHTML = subjects.map(sub => {
            const isSelected = s27BatchSelectedSubjects.has(sub);
            const safeSub = sub.replace(/'/g, "\\'");
            return `
                <button type="button"
                    class="s27-pill-interactive ${isSelected ? 'selected' : ''}"
                    onclick="window.toggleBatchSubject('${safeSub}')">
                    ${isSelected ? '<i class="fa-solid fa-check"></i> ' : ''}${sub}
                </button>
            `;
        }).join('');
    }

    window.toggleBatchSubject = function (sub) {
        if (s27BatchSelectedSubjects.has(sub)) {
            s27BatchSelectedSubjects.delete(sub);
        } else {
            s27BatchSelectedSubjects.add(sub);
        }
        renderSubjectPills();
        renderBatchResolverBox();
    };

    window.selectAllBatchPills = function () {
        const group = (document.getElementById('s27SlotGroup') || {}).value;
        if (!group) return;
        const subjects = getFilteredSubjectsForGroup(group);
        subjects.forEach(s => s27BatchSelectedSubjects.add(s));
        renderSubjectPills();
        renderBatchResolverBox();
    };

    window.clearBatchPillSelection = function () {
        s27BatchSelectedSubjects.clear();
        renderSubjectPills();
        renderBatchResolverBox();
    };

    window.removeBatchSubject = function (sub) {
        s27BatchSelectedSubjects.delete(sub);
        renderSubjectPills();
        renderBatchResolverBox();
    };

    async function renderBatchResolverBox() {
        const area = document.getElementById('s27BatchResolverArea');
        if (!area) return;

        const group = (document.getElementById('s27SlotGroup') || {}).value;
        if (!group || s27BatchSelectedSubjects.size === 0) {
            area.innerHTML = '';
            return;
        }

        // Show spinner while resolving
        area.innerHTML = `
            <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:16px; padding:18px; margin-top:14px; text-align:center; color:#64748b;">
                <i class="fa-solid fa-circle-notch fa-spin"></i> Resolving teacher assignments for selected subjects...
            </div>
        `;

        const [teachers, assignments] = await Promise.all([loadTeacherCache(), loadAssignmentCache()]);

        const selectedList = Array.from(s27BatchSelectedSubjects);

        // Pre-resolve each subject for current group
        const resolvedData = await Promise.all(selectedList.map(async (subject) => {
            const { matched } = await resolveTeachersForSlot(subject, group);
            return { subject, matched };
        }));

        let rowsHtml = resolvedData.map(({ subject, matched }) => {
            const safeKey = cleanFirebaseKey(subject);
            const safeSubAttr = subject.replace(/"/g, '&quot;');
            const safeSubJs = subject.replace(/'/g, "\\'");

            let resolverHtml = '';
            if (matched.length === 1) {
                // Exactly 1 match in teaching_assignments: auto-selected badge
                const t = matched[0];
                resolverHtml = `
                    <div class="s27-teacher-badge" style="background:#ecfdf5; color:#059669; border:1.5px solid #a7f3d0; padding:6px 14px; font-size:0.8rem;">
                        <i class="fa-solid fa-check"></i>
                        <span>${t.teacherName || t.name || 'Teacher'}</span>
                        <span style="background:#d1fae5; color:#047857; padding:2px 8px; border-radius:50px; font-size:0.75rem; font-weight:800;">${t.teacherId || t.empId || 'EMP-?'}</span>
                    </div>
                    <input type="hidden" class="s27-batch-teacher-id" data-subject="${safeSubAttr}" value="${t.teacherId || t.empId || ''}">
                    <input type="hidden" class="s27-batch-teacher-name" data-subject="${safeSubAttr}" value="${t.teacherName || t.name || ''}">
                `;
            } else if (matched.length >= 2) {
                // 2 or more matches: inline radio buttons allowing 1-click selection
                resolverHtml = `
                    <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                        ${matched.map((t, idx) => `
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.8rem; font-weight:700; color:#1e293b; cursor:pointer; background:#ffffff; border:1.5px solid ${idx === 0 ? '#059669' : '#cbd5e1'}; padding:4px 12px; border-radius:50px; transition:0.15s;" class="s27-radio-pill-label">
                                <input type="radio" name="s27_batch_teacher_${safeKey}" value="${t.teacherId || t.empId || ''}" data-name="${t.teacherName || t.name || ''}" ${idx === 0 ? 'checked' : ''} style="accent-color:#059669; cursor:pointer;" onchange="this.closest('div').querySelectorAll('.s27-radio-pill-label').forEach(l => l.style.borderColor = '#cbd5e1'); this.closest('label').style.borderColor = '#059669';">
                                <span>${t.teacherName || t.name || 'Teacher'}</span>
                                <span style="color:#64748b; font-size:0.75rem; background:#f1f5f9; padding:1px 6px; border-radius:10px;">${t.teacherId || t.empId || ''}</span>
                            </label>
                        `).join('')}
                    </div>
                `;
            } else {
                // No match: dropdown listing all active teachers from cpscl_teachers
                resolverHtml = `
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:0.75rem; font-weight:700; color:#dc2626; white-space:nowrap;"><i class="fa-solid fa-triangle-exclamation"></i> Unassigned:</span>
                        <select class="s27-control s27-batch-teacher-select" data-subject="${safeSubAttr}" style="height:36px; font-size:0.82rem; max-width:280px; border-color:#fca5a5;">
                            <option value="">— Select Teacher —</option>
                            ${teachers.map(t => {
                                const tId = t.teacher_id || t.emp_id || t.id || '';
                                const tName = t.teacher_name || t.name || 'Teacher';
                                return `<option value="${tId}" data-name="${tName}">${tName} (${tId})</option>`;
                            }).join('')}
                        </select>
                    </div>
                `;
            }

            return `
                <div class="s27-batch-resolver-row">
                    <div style="flex:1.2; min-width:180px;">
                        <span style="font-weight:700; color:#0f172a; font-size:0.88rem;">${subject}</span>
                    </div>
                    <div style="flex:2.5; min-width:240px;">
                        ${resolverHtml}
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span style="font-size:0.78rem; font-weight:700; color:#64748b;">Marks:</span>
                        <input type="number" class="s27-control s27-batch-marks" data-subject="${safeSubAttr}" value="20" min="1" style="width:65px; height:34px; text-align:center; padding:0 6px; font-weight:700;">
                    </div>
                    <div>
                        <button type="button" class="s27-btn-icon delete" onclick="window.removeBatchSubject('${safeSubJs}')" title="Deselect Subject" style="width:32px; height:32px;">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        area.innerHTML = `
            <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:16px; padding:18px; margin-top:14px; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1.5px solid #f1f5f9; padding-bottom:8px;">
                    <div style="font-size:0.88rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-user-check" style="color:#059669;"></i>
                        <span>Teacher Assignment Resolver</span>
                        <span class="s27-count-badge">${selectedList.length}</span>
                    </div>
                    <span style="font-size:0.78rem; color:#64748b; font-weight:600;">Configuring for <strong>${group}</strong></span>
                </div>
                ${rowsHtml}
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; padding-top:12px; border-top:1.5px solid #f1f5f9; flex-wrap:wrap; gap:10px;">
                    <div style="font-size:0.82rem; color:#64748b; font-weight:600;">
                        <i class="fa-solid fa-circle-info"></i> ${selectedList.length} subject(s) ready to add to routine.
                    </div>
                    <button type="button" onclick="window.addAllSelectedToRoutine()"
                        style="background:#059669; color:#fff; border:none; border-radius:50px; height:44px; padding:0 24px; font-size:0.9rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 3px 12px rgba(5,150,105,0.28); transition:0.2s;"
                        onmouseover="this.style.background='#047857'" onmouseout="this.style.background='#059669'">
                        <i class="fa-solid fa-plus-circle"></i> + Add All Selected to ${group} Routine
                    </button>
                </div>
            </div>
        `;
    }

    window.addAllSelectedToRoutine = function () {
        const group = (document.getElementById('s27SlotGroup') || {}).value;
        if (!group) {
            showToast("Please select a Routine Group first.", "error");
            return;
        }
        if (s27BatchSelectedSubjects.size === 0) {
            showToast("Please select at least one subject to add.", "error");
            return;
        }

        const newSlots = [];

        for (const subject of s27BatchSelectedSubjects) {
            const safeKey = cleanFirebaseKey(subject);
            let teacherId = '';
            let teacherName = '';

            const safeSelector = (window.CSS && CSS.escape) ? CSS.escape(subject) : subject.replace(/["\\]/g, '\\$&');

            // 1 match: hidden inputs
            const hidId = document.querySelector(`.s27-batch-teacher-id[data-subject="${safeSelector}"]`);
            const hidName = document.querySelector(`.s27-batch-teacher-name[data-subject="${safeSelector}"]`);
            if (hidId && hidId.value) {
                teacherId = hidId.value.trim();
                teacherName = (hidName && hidName.value ? hidName.value.trim() : 'Teacher');
            }

            // 2+ matches: radio button
            if (!teacherId) {
                const checkedRadio = document.querySelector(`input[name="s27_batch_teacher_${safeKey}"]:checked`);
                if (checkedRadio) {
                    teacherId = checkedRadio.value.trim();
                    teacherName = (checkedRadio.getAttribute('data-name') || '').trim() || 'Teacher';
                }
            }

            // 0 matches: dropdown select
            if (!teacherId) {
                const sel = document.querySelector(`.s27-batch-teacher-select[data-subject="${safeSelector}"]`);
                if (sel && sel.value) {
                    teacherId = sel.value.trim();
                    const opt = sel.options[sel.selectedIndex];
                    teacherName = (opt ? opt.getAttribute('data-name') || opt.text : 'Teacher').trim();
                }
            }

            if (!teacherId) {
                showToast(`Please select an assigned teacher for "${subject}".`, "error");
                return;
            }

            // Marks
            const marksInput = document.querySelector(`.s27-batch-marks[data-subject="${safeSelector}"]`);
            const marks = parseInt(marksInput ? marksInput.value : 20) || 20;

            newSlots.push({
                group,
                subject,
                teacherId,
                teacherName,
                marks
            });
        }

        // Push all selected into s27StagedSlots / s27CurrentRoutine (updating if already exists)
        newSlots.forEach(newSlot => {
            const existIdx = s27StagedSlots.findIndex(sl => sl.group === newSlot.group && sl.subject === newSlot.subject);
            if (existIdx >= 0) {
                s27StagedSlots[existIdx] = newSlot;
            } else {
                s27StagedSlots.push(newSlot);
            }
        });
        s27CurrentRoutine = s27StagedSlots;
        window.s27CurrentRoutine = s27CurrentRoutine;

        // Clear selection & re-render
        s27BatchSelectedSubjects.clear();
        renderSubjectPills();
        renderBatchResolverBox();
        renderStagedSlots();
        showToast(`Added ${newSlots.length} subject slot(s) to ${group} routine.`, "success");
    };

    window.addSlotToRoutine = function () {
        window.addAllSelectedToRoutine();
    };

    window.clearStagedSlots = async function () {
        if (s27StagedSlots.length === 0) return;
        const confirmed = await showConfirmDialog({
            title: "Clear Staged Slots",
            message: "Are you sure you want to clear all staged routine slots?",
            confirmText: "Clear All",
            cancelText: "Cancel",
            isDestructive: true
        });
        if (!confirmed) return;
        s27StagedSlots = [];
        s27CurrentRoutine = s27StagedSlots;
        window.s27CurrentRoutine = s27CurrentRoutine;
        renderStagedSlots();
        showToast("All staged routine slots cleared.", "info");
    };

    window.removeStagedSlot = function (idx) {
        s27StagedSlots.splice(idx, 1);
        s27CurrentRoutine = s27StagedSlots;
        window.s27CurrentRoutine = s27CurrentRoutine;
        renderStagedSlots();
    };

    function renderStagedSlots() {
        const tbody = document.getElementById('s27StagedSlotsTbody');
        if (!tbody) return;

        // Update count badge
        const badge = document.getElementById('s27SlotCountBadge');
        if (badge) badge.textContent = s27StagedSlots.length;

        if (s27StagedSlots.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#94a3b8; padding:30px; font-size:0.88rem;">
                <i class="fa-solid fa-inbox" style="font-size:1.5rem; display:block; margin-bottom:8px; opacity:0.4;"></i>
                No slots staged yet. Use the Slot Builder above to add subject assignments.
            </td></tr>`;
            return;
        }
        tbody.innerHTML = s27StagedSlots.map((sl, idx) => `
            <tr>
                <td><span class="s27-group-badge" style="font-size:0.76rem;">${sl.group}</span></td>
                <td><strong>${sl.subject}</strong></td>
                <td>
                    <span style="font-weight:600; color:#1d4ed8;">${sl.teacherName}</span>
                    ${sl.teacherId ? `<span class="s27-score-badge">${sl.teacherId}</span>` : ''}
                </td>
                <td style="text-align:center;"><strong>${sl.marks}</strong></td>
                <td style="text-align:right;">
                    <button type="button" class="s27-btn-icon delete" onclick="window.removeStagedSlot(${idx})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    }

    // =========================================================================
    // TAB 1 — ACCORDION TOGGLE
    // =========================================================================
    window.toggleGroupAccordion = function () {
        const btn = document.getElementById('s27GroupAccordionBtn');
        const body = document.getElementById('s27GroupAccordionBody');
        const chevron = document.getElementById('s27GroupAccordionChevron');
        if (!btn || !body) return;
        const isOpen = body.classList.contains('open');
        body.classList.toggle('open', !isOpen);
        btn.classList.toggle('open', !isOpen);
        if (chevron) chevron.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
    };

    // =========================================================================
    // TAB 1 — GROUP RULES
    // =========================================================================
    window.addSSC27GroupRow = function (name = '', from = '', to = '') {
        const container = document.getElementById('s27GroupRulesContainer');
        if (!container) return;
        const row = document.createElement('div');
        row.className = 's27-group-row';
        row.innerHTML = `
            <input type="text" class="g-name" value="${name}" placeholder="Group Name" style="width: 40%; font-weight:700;">
            <input type="text" class="g-from" value="${from}" placeholder="From" style="width: 25%; text-align: center;">
            <span style="font-size:0.8rem; font-weight:700; color:#64748b;">to</span>
            <input type="text" class="g-to" value="${to}" placeholder="To" style="width: 25%; text-align: center;">
            <button type="button" class="s27-btn-icon delete" onclick="this.closest('.s27-group-row').remove()" title="Remove Group"><i class="fa-solid fa-trash"></i></button>
        `;
        container.appendChild(row);
    };

    function initSSC27DefaultForm() {
        const container = document.getElementById('s27GroupRulesContainer');
        if (container) {
            container.innerHTML = '';
            DEFAULT_SSC27_GROUPS.forEach(group => {
                window.addSSC27GroupRow(group.label || group.name, group.from, group.to);
            });
        }
    }

    // =========================================================================
    // TAB 1 — SUBMIT & DUAL CLOUD SYNC
    // =========================================================================
    window.handleSSC27Submit = async function (e) {
        e.preventDefault();
        const submitBtn = document.getElementById('s27SubmitBtn');
        const name = document.getElementById('s27ExamName').value.trim();
        const className = document.getElementById('s27ClassName').value.trim();
        const date = document.getElementById('s27ExamDate').value;

        if (s27StagedSlots.length === 0) {
            showToast("Please add at least one subject slot using the Slot Builder before saving!", "error");
            return;
        }

        // Build subjects map from staged slots
        const cleanSubjects = {};
        let totalMarks = 0;
        s27StagedSlots.forEach(sl => {
            const safeKey = cleanFirebaseKey(sl.subject);
            cleanSubjects[safeKey] = sl.marks;
            totalMarks += sl.marks;
        });

        const groups = [];
        document.querySelectorAll('#s27GroupRulesContainer .s27-group-row').forEach(row => {
            const gName = row.querySelector('.g-name').value.trim();
            const gFrom = row.querySelector('.g-from').value.trim();
            const gTo = row.querySelector('.g-to').value.trim();
            if (gName) groups.push({ name: gName, from: gFrom, to: gTo });
        });

        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Saving & Syncing to Cloud...`;

        const examId = 'SSC27_EX_' + Date.now();

        const examObj = {
            id: examId,
            name,
            class: className || 'Class 10',
            date,
            subjects: cleanSubjects,
            routine: s27StagedSlots,
            totalMarks,
            groups: groups.length > 0 ? groups : DEFAULT_SSC27_GROUPS.map(g => ({ name: g.label || g.name, from: g.from, to: g.to })),
            status: 'Active',
            createdAt: new Date().toISOString()
        };

        // Build duty assignments payload
        const dutyAssignments = {};
        s27StagedSlots.forEach(sl => {
            if (!sl.teacherId) return;
            const key = cleanFirebaseKey(sl.subject + '_' + sl.group);
            dutyAssignments[key] = {
                subject: sl.subject,
                group: sl.group,
                teacherId: sl.teacherId,
                teacherName: sl.teacherName,
                source: 'ssc27-setup',
                assignedAt: new Date().toISOString()
            };
        });

        try {
            // 1. Save to cpscl_ssc27_exams
            const res1 = await fetch(`${FIREBASE_BASE_URL}/cpscl_ssc27_exams/${examId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(examObj)
            });
            if (!res1.ok) {
                const errTxt = await res1.text();
                throw new Error(`Firebase Server Error: ${res1.status} (${errTxt})`);
            }

            // 2. Mirror to cpscl_exams
            await fetch(`${FIREBASE_BASE_URL}/cpscl_exams/${examId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(examObj)
            });

            // 3. Write duty assignments → exam_teacher_assignments (teacher portal access)
            if (Object.keys(dutyAssignments).length > 0) {
                await fetch(`${FIREBASE_BASE_URL}/exam_teacher_assignments/${examId}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dutyAssignments)
                });
            }

            showToast(`Success! Exam "${name}" saved and synced to Firebase Cloud. ${Object.keys(dutyAssignments).length} teacher duty record(s) written.`, "success");

            // Reset form
            document.getElementById('s27ExamForm').reset();
            document.getElementById('s27ClassName').value = 'Class 10';
            document.getElementById('s27ExamDate').value = new Date().toISOString().split('T')[0];
            s27StagedSlots = [];
            s27CurrentRoutine = s27StagedSlots;
            window.s27CurrentRoutine = s27CurrentRoutine;
            s27BatchSelectedSubjects.clear();
            renderSubjectPills();
            renderBatchResolverBox();
            renderStagedSlots();
            initSSC27DefaultForm();

            await loadSSC27ExamsFromCloud();

            // Switch to Archive tab to confirm
            window.switchSSC27Tab('tab4');

        } catch (err) {
            showToast("Save failed! Reason: " + err.message, "error");
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> Save Exam &amp; Sync to Firebase Cloud`;
        }
    };

    // =========================================================================
    // TAB 4 — EXAM ARCHIVE
    // =========================================================================
    window.refreshSSC27Archive = async function () {
        const tbody = document.getElementById('s27ExamListTbody');
        if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Refreshing from Cloud...</td></tr>`;
        await loadSSC27ExamsFromCloud();
    };

    function renderSSC27ExamList() {
        const tbody = document.getElementById('s27ExamListTbody');
        if (!tbody) return;
        tbody.innerHTML = '';

        if (s27ExamRegistry.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#94a3b8; padding:20px;">No SSC-27 exams found in Cloud.</td></tr>`;
            return;
        }

        s27ExamRegistry.forEach(ex => {
            const isLocked = (ex.status === 'Locked' || ex.status === 'Closed');
            const statusBadge = isLocked
                ? `<span class="s27-status-badge" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5;">Locked (Closed)</span>`
                : `<span class="s27-status-badge" style="background:#dcfce7; color:#15803d; border:1px solid #bbf7d0;">Active (Live)</span>`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <strong>${ex.name}</strong><br>
                    <small style="color:#64748b;">${(ex.groups || []).length} Groups • Class: ${ex.class} • ${Object.keys(ex.subjects || {}).length} Subjects</small>
                </td>
                <td style="font-weight:600; color:#475569;">${ex.date}</td>
                <td>${statusBadge}</td>
                <td style="text-align: right; white-space: nowrap;">
                    <button type="button" class="s27-btn-icon edit" onclick="window.openSSC27EditModal('${ex.id}')" title="Add / Edit Missing Subjects">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button type="button" class="s27-btn-icon ${isLocked ? 'unlock' : 'lock'}" onclick="window.toggleSSC27ExamLock('${ex.id}')" title="${isLocked ? 'Unlock' : 'Lock'}">
                        <i class="fa-solid ${isLocked ? 'fa-lock' : 'fa-lock-open'}"></i>
                    </button>
                    <button type="button" class="s27-btn-icon delete" onclick="window.deleteSSC27Exam('${ex.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // =========================================================================
    // TAB 4 — ROUTINE SLOT & DUTY EDITOR MODAL (Upgraded Safe Edit)
    // Requirement §2-A: Open modal & load existing slots
    // =========================================================================

    // Helper: build a clean duty key identical to the one written at creation time
    function cleanDutyKey(subject, group) {
        return cleanFirebaseKey(subject + '_' + group);
    }

    // Helper: teacher resolver scoped to edit modal (re-uses global caches & primary_subjects)
    async function resolveEditModalTeacher(subject, group) {
        return await resolveTeachersForSlot(subject, group);
    }

    // Requirement §2-A: Open modal, populate meta, load/reconstruct slots
    window.openSSC27EditModal = async function (examId) {
        const exam = s27ExamRegistry.find(x => x.id === examId);
        if (!exam) return;

        s27EditingExamId = examId;
        s27EditingRoutine = [];
        s27EditRemovedKeys = [];
        s27EditTeacherCache = null;
        s27EditAssignmentCache = null;

        // Show modal immediately with spinner
        const modal = document.getElementById('s27EditModal');
        if (modal) modal.style.display = 'flex';
        document.getElementById('s27EditModalExamName').innerText = `Exam ID: ${exam.id}`;
        const titleInput = document.getElementById('s27EditExamTitle');
        const dateInput  = document.getElementById('s27EditExamDate');
        if (titleInput) titleInput.value = exam.name || '';
        if (dateInput)  dateInput.value  = exam.date || '';

        renderEditModalRoutineTable(); // shows spinner row

        // --- Load slots: strategy per requirement §2-A step 2 ---
        if (Array.isArray(exam.routine) && exam.routine.length > 0) {
            // Case 1: exam.routine already exists
            s27EditingRoutine = exam.routine.map(sl => ({ ...sl }));
        } else {
            // Case 2: Legacy exam — try exam_teacher_assignments
            try {
                const res = await fetch(`${FIREBASE_BASE_URL}/exam_teacher_assignments/${examId}.json`);
                if (res.ok) {
                    const raw = await res.json();
                    if (raw && typeof raw === 'object') {
                        Object.values(raw).forEach(rec => {
                            if (!rec || !rec.subject || !rec.group) return;
                            s27EditingRoutine.push({
                                group:       rec.group,
                                subject:     rec.subject,
                                teacherId:   rec.teacherId || rec.teacher_id || '',
                                teacherName: rec.teacherName || rec.teacher_name || 'Unassigned',
                                marks:       rec.marks || 20
                            });
                        });
                    }
                }
            } catch (e) {
                console.warn('[SSC27 Edit] duty fetch error:', e);
            }

            // Case 3: Fallback — map exam.subjects to configured groups
            if (s27EditingRoutine.length === 0 && exam.subjects && typeof exam.subjects === 'object') {
                const configGroups = (exam.groups && exam.groups.length > 0)
                    ? exam.groups.map(g => g.name)
                    : DEFAULT_SSC27_GROUPS.map(g => g.label || g.name);
                Object.entries(exam.subjects).forEach(([subKey, marks]) => {
                    configGroups.forEach(grpName => {
                        s27EditingRoutine.push({
                            group:       grpName,
                            subject:     subKey,
                            teacherId:   '',
                            teacherName: 'Unassigned',
                            marks:       parseInt(marks) || 20
                        });
                    });
                });
            }
        }

        // Populate edit modal subject dropdown
        initEditModalSubjectDropdown();
        renderEditModalRoutineTable();
    };

    // Requirement §2-B: Populate subject dropdown in modal
    function initEditModalSubjectDropdown() {
        const sel = document.getElementById('s27EditSlotSubject');
        if (!sel) return;
        sel.innerHTML = '<option value="">— Select Subject —</option>';
        getMasterSubjectList().forEach(sub => {
            sel.innerHTML += `<option value="${sub}">${sub}</option>`;
        });
    }

    // Requirement §2-B: Teacher resolver for edit modal
    window.onEditSlotSelectionChange = async function () {
        const group   = (document.getElementById('s27EditSlotGroup')   || {}).value;
        const subject = (document.getElementById('s27EditSlotSubject') || {}).value;
        const area    = document.getElementById('s27EditTeacherResolverArea');
        if (!area) return;

        if (!group || !subject) {
            area.innerHTML = `<span style="font-size:0.82rem; color:#94a3b8;">Select both a group and a subject to resolve the assigned teacher.</span>`;
            return;
        }

        area.innerHTML = `<span style="font-size:0.82rem; color:#64748b;"><i class="fa-solid fa-circle-notch fa-spin"></i> Resolving teacher...</span>`;

        try {
            const { matched, teachers } = await resolveEditModalTeacher(subject, group);

            if (matched.length === 1) {
                const t = matched[0];
                area.innerHTML = `
                    <div class="s27-teacher-badge">
                        <i class="fa-solid fa-id-badge"></i>
                        <span>${t.teacherName || t.name || 'Teacher'}</span>
                        <span style="background:#dbeafe; padding:2px 10px; border-radius:50px; font-size:0.78rem;">${t.teacherId || t.empId || t.id || 'EMP-?'}</span>
                    </div>
                    <input type="hidden" id="s27EditResolvedTeacherId"   value="${t.teacherId || t.empId || t.id || ''}">
                    <input type="hidden" id="s27EditResolvedTeacherName" value="${t.teacherName || t.name || ''}">
                `;
            } else if (matched.length > 1) {
                const opts = matched.map(t =>
                    `<option value="${t.teacherId || t.empId || t.id || ''}" data-name="${t.teacherName || t.name || ''}">${t.teacherName || t.name || 'Unknown'} (${t.teacherId || t.empId || t.id || '—'})</option>`
                ).join('');
                area.innerHTML = `
                    <label style="font-size:0.8rem; font-weight:700; color:#0f172a; display:block; margin-bottom:4px;">Multiple Matches — Select One</label>
                    <select id="s27EditTeacherPickSel" class="s27-control" style="height:40px;" onchange="window.onEditTeacherPickChange()">${opts}</select>
                    <input type="hidden" id="s27EditResolvedTeacherId"   value="${matched[0].teacherId || matched[0].empId || matched[0].id || ''}">
                    <input type="hidden" id="s27EditResolvedTeacherName" value="${matched[0].teacherName || matched[0].name || ''}">
                `;
            } else {
                let opts = teachers.map(t => {
                    const tId = t.teacher_id || t.emp_id || t.id || '';
                    const tName = t.teacher_name || t.name || 'Teacher';
                    return `<option value="${tId}" data-name="${tName}">${tName} (${tId})</option>`;
                }).join('');
                if (!opts) opts = '<option value="">No active teachers found</option>';
                area.innerHTML = `
                    <label style="font-size:0.8rem; font-weight:700; color:#dc2626; display:block; margin-bottom:4px;"><i class="fa-solid fa-triangle-exclamation"></i> No mapping — Select Manually</label>
                    <select id="s27EditTeacherPickSel" class="s27-control" style="height:40px;" onchange="window.onEditTeacherPickChange()">${opts}</select>
                    <input type="hidden" id="s27EditResolvedTeacherId"   value="">
                    <input type="hidden" id="s27EditResolvedTeacherName" value="">
                `;
                // Set initial hidden values
                const ps = document.getElementById('s27EditTeacherPickSel');
                if (ps && ps.options.length > 0) {
                    const o = ps.options[0];
                    const hId = document.getElementById('s27EditResolvedTeacherId');
                    const hNm = document.getElementById('s27EditResolvedTeacherName');
                    if (hId) hId.value = o.value;
                    if (hNm) hNm.value = o.getAttribute('data-name') || '';
                }
            }
        } catch (err) {
            area.innerHTML = `<span style="font-size:0.82rem; color:#dc2626;"><i class="fa-solid fa-circle-xmark"></i> Error: ${err.message}</span>`;
        }
    };

    window.onEditTeacherPickChange = function () {
        const ps = document.getElementById('s27EditTeacherPickSel');
        if (!ps) return;
        const o  = ps.options[ps.selectedIndex];
        const hId = document.getElementById('s27EditResolvedTeacherId');
        const hNm = document.getElementById('s27EditResolvedTeacherName');
        if (hId) hId.value = o.value;
        if (hNm) hNm.value = o.getAttribute('data-name') || '';
    };

    // Requirement §2-B: Add / Re-assign slot from in-modal builder
    window.addEditModalSlot = function () {
        const group      = (document.getElementById('s27EditSlotGroup')             || {}).value;
        const subject    = (document.getElementById('s27EditSlotSubject')           || {}).value;
        const marks      = parseInt((document.getElementById('s27EditSlotMarks')    || {}).value) || 20;
        const teacherId  = (document.getElementById('s27EditResolvedTeacherId')     || {}).value || '';
        const teacherName = (document.getElementById('s27EditResolvedTeacherName') || {}).value || 'Unassigned';

        if (!group || !subject) {
            showToast('Please select both a Routine Group and a Subject before adding a slot.', 'error');
            return;
        }

        // Find existing slot for same group+subject → update (re-assign) it
        const existIdx = s27EditingRoutine.findIndex(sl => sl.group === group && sl.subject === subject);
        if (existIdx >= 0) {
            s27EditingRoutine[existIdx] = { group, subject, teacherId, teacherName, marks };
        } else {
            s27EditingRoutine.push({ group, subject, teacherId, teacherName, marks });
        }
        renderEditModalRoutineTable();

        // Reset slot builder fields
        document.getElementById('s27EditSlotGroup').value   = '';
        document.getElementById('s27EditSlotSubject').value = '';
        document.getElementById('s27EditSlotMarks').value   = '20';
        document.getElementById('s27EditTeacherResolverArea').innerHTML =
            `<span style="font-size:0.82rem; color:#94a3b8; display:inline-block; padding:9px 0;">Select group &amp; subject to resolve teacher.</span>`;
    };

    // Requirement §2-C: Remove slot from in-memory array and mark duty key for deletion
    window.removeEditModalSlot = function (idx) {
        const sl = s27EditingRoutine[idx];
        if (!sl) return;
        const dk = cleanDutyKey(sl.subject, sl.group);
        if (!s27EditRemovedKeys.includes(dk)) s27EditRemovedKeys.push(dk);
        s27EditingRoutine.splice(idx, 1);
        renderEditModalRoutineTable();
    };

    // Requirement §2-E: Instantly wipe all slots and queue duty keys for cloud purging
    window.clearAllEditSlots = function () {
        if (s27EditingRoutine.length === 0) return;
        s27EditingRoutine.forEach(sl => {
            const dk = cleanDutyKey(sl.subject, sl.group);
            if (!s27EditRemovedKeys.includes(dk)) s27EditRemovedKeys.push(dk);
        });
        s27EditingRoutine = [];
        renderEditModalRoutineTable();
    };

    // Render the routine slots table inside the edit modal
    function renderEditModalRoutineTable() {
        const tbody = document.getElementById('s27EditRoutineTbody');
        const badge = document.getElementById('s27EditSlotCountBadge');
        if (!tbody) return;
        if (badge) badge.textContent = s27EditingRoutine.length;

        if (s27EditingRoutine.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#94a3b8; padding:24px; font-size:0.85rem;">
                <i class="fa-solid fa-inbox" style="font-size:1.5rem; display:block; margin-bottom:8px; opacity:0.4;"></i>
                No routine slots yet. Use the slot builder below to add subject assignments.
            </td></tr>`;
            return;
        }
        tbody.innerHTML = s27EditingRoutine.map((sl, idx) => `
            <tr>
                <td><span class="s27-group-badge" style="font-size:0.76rem;">${sl.group}</span></td>
                <td><strong>${sl.subject}</strong></td>
                <td>
                    <span style="font-weight:600; color:#1d4ed8;">${sl.teacherName || 'Unassigned'}</span>
                    ${sl.teacherId ? `<span class="s27-score-badge">${sl.teacherId}</span>` : ''}
                </td>
                <td style="text-align:center;"><strong>${sl.marks}</strong></td>
                <td style="text-align:right;">
                    <button type="button" class="s27-btn-icon delete" onclick="window.removeEditModalSlot(${idx})" title="Remove Slot"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    }

    window.closeSSC27EditModal = function () {
        const modal = document.getElementById('s27EditModal');
        if (modal) modal.style.display = 'none';
        s27EditingExamId   = null;
        s27EditingRoutine  = [];
        s27EditRemovedKeys = [];
        s27EditTeacherCache     = null;
        s27EditAssignmentCache  = null;
    };

    // Requirement §2-D: Save all changes atomically to Cloud
    window.saveSSC27SubjectChanges = async function () {
        if (!s27EditingExamId) return;
        const exam = s27ExamRegistry.find(x => x.id === s27EditingExamId);
        if (!exam) return;

        const titleInput = document.getElementById('s27EditExamTitle');
        const dateInput  = document.getElementById('s27EditExamDate');
        const newTitle   = titleInput ? titleInput.value.trim() : (exam.name || '');
        const newDate    = dateInput  ? dateInput.value.trim()  : (exam.date || '');

        if (!newTitle) { showToast('Exam Title cannot be empty!', 'error'); return; }
        if (!newDate)  { showToast('Exam Date cannot be empty!', 'error');  return; }
        if (s27EditingRoutine.length === 0) { showToast('Exam must have at least one routine slot!', 'error'); return; }

        // Build updatedSubjects map and totalMarks from s27EditingRoutine
        const updatedSubjects = {};
        let totalMarks = 0;
        s27EditingRoutine.forEach(sl => {
            const safeKey = cleanFirebaseKey(sl.subject);
            if (!updatedSubjects[safeKey] || updatedSubjects[safeKey] < sl.marks) {
                updatedSubjects[safeKey] = sl.marks;
            }
            totalMarks += (parseInt(sl.marks) || 0);
        });

        // Build duty sync patch (requirement §2-D step 3)
        const dutyPatch = {};
        // Null-out removed slots so teacher portal removes the wrong duty
        s27EditRemovedKeys.forEach(dk => { dutyPatch[dk] = null; });
        // Write active slots
        s27EditingRoutine.forEach(sl => {
            if (!sl.teacherId) return;
            const dk = cleanDutyKey(sl.subject, sl.group);
            dutyPatch[dk] = {
                subject:     sl.subject,
                group:       sl.group,
                teacherId:   sl.teacherId,
                teacherName: sl.teacherName,
                source:      'edit-correction',
                updatedAt:   new Date().toISOString()
            };
        });

        const saveBtn = document.getElementById('s27EditSaveBtn');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Updating in Cloud...`;
        }

        const updatePayload = {
            name:          newTitle,
            date:          newDate,
            routine:       s27EditingRoutine,
            subjects:      updatedSubjects,
            totalMarks:    totalMarks
        };

        try {
            // Atomic PATCH to cpscl_ssc27_exams
            const r1 = await fetch(`${FIREBASE_BASE_URL}/cpscl_ssc27_exams/${s27EditingExamId}.json`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatePayload)
            });
            if (!r1.ok) throw new Error(`cpscl_ssc27_exams PATCH failed: ${r1.status}`);

            // Mirror PATCH to cpscl_exams
            await fetch(`${FIREBASE_BASE_URL}/cpscl_exams/${s27EditingExamId}.json`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatePayload)
            });

            // PATCH duty assignments (null keys will purge wrong duties)
            if (Object.keys(dutyPatch).length > 0) {
                await fetch(`${FIREBASE_BASE_URL}/exam_teacher_assignments/${s27EditingExamId}.json`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dutyPatch)
                });
            }

            // Update local registry object (requirement §2-D step 5)
            exam.name       = newTitle;
            exam.date       = newDate;
            exam.routine    = [...s27EditingRoutine];
            exam.subjects   = { ...updatedSubjects };
            exam.totalMarks = totalMarks;

            const removedCount = s27EditRemovedKeys.length;
            const activeCount  = Object.keys(dutyPatch).filter(k => dutyPatch[k] !== null).length;

            showToast(`Success! Exam "${newTitle}" updated.\n• ${s27EditingRoutine.length} routine slot(s) saved.\n• ${activeCount} duty record(s) written.\n• ${removedCount} outdated duty record(s) purged from teacher portal.`, "success");
            window.closeSSC27EditModal();
            renderSSC27ExamList();
            populateSSC27ExamDropdown();
            populatePrintExamDropdown();
        } catch (err) {
            showToast('Update failed: ' + err.message, 'error');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> Save Changes to Cloud`;
            }
        }
    };

    window.toggleSSC27ExamLock = async function (examId) {
        const exam = s27ExamRegistry.find(x => x.id === examId);
        if (!exam) return;
        const newStatus = (exam.status === 'Locked' || exam.status === 'Closed') ? 'Active' : 'Closed';
        try {
            await fetch(`${FIREBASE_BASE_URL}/cpscl_ssc27_exams/${examId}/status.json`, {
                method: 'PUT', body: JSON.stringify(newStatus)
            });
            await fetch(`${FIREBASE_BASE_URL}/cpscl_exams/${examId}/status.json`, {
                method: 'PUT', body: JSON.stringify(newStatus)
            });
            exam.status = newStatus;
            renderSSC27ExamList();
            showToast(`Exam status updated to ${newStatus}.`, "success");
        } catch (e) {
            showToast("Status update failed: " + e.message, "error");
        }
    };

    window.deleteSSC27Exam = async function (id) {
        const confirmed = await showConfirmDialog({
            title: "Delete Exam Permanently",
            message: "Are you sure you want to permanently delete this exam from Cloud? This action cannot be undone.",
            confirmText: "Delete Exam",
            cancelText: "Cancel",
            isDestructive: true
        });
        if (!confirmed) return;
        try {
            await fetch(`${FIREBASE_BASE_URL}/cpscl_ssc27_exams/${id}.json`, { method: 'DELETE' });
            await fetch(`${FIREBASE_BASE_URL}/cpscl_exams/${id}.json`, { method: 'DELETE' });
            showToast("Exam deleted successfully from Firebase Cloud!", "success");
            await loadSSC27ExamsFromCloud();
        } catch (e) {
            showToast("Delete failed: " + e.message, "error");
        }
    };

    // =========================================================================
    // TAB 2 — SEATING DROPDOWN
    // =========================================================================
    function autoSelectSourceExamForTarget(targetExamId) {
        const sourceSel = document.getElementById('s27SourceExamSelect');
        if (!sourceSel) return;
        const targetExam = s27ExamRegistry.find(x => x.id === targetExamId);
        if (!targetExam) {
            sourceSel.value = '';
            return;
        }
        const prevExam = getImmediatelyPreviousExam(targetExam, s27ExamRegistry);
        sourceSel.value = prevExam ? prevExam.id : '';
    }

    function populateSSC27ExamDropdown() {
        const select = document.getElementById('s27TargetExamSelect');
        const sourceSel = document.getElementById('s27SourceExamSelect');
        if (!select) return;

        const prevTargetVal = select.value;
        const hadSourceOptions = sourceSel && sourceSel.options.length > 0;
        const prevSourceVal = sourceSel ? sourceSel.value : '';

        select.innerHTML = '';
        if (sourceSel) sourceSel.innerHTML = '';

        if (s27ExamRegistry.length === 0) {
            select.innerHTML = '<option value="">No SSC-27 Exam Available</option>';
            if (sourceSel) sourceSel.innerHTML = '<option value="">No Reference Exam Available</option>';
            return;
        }

        if (sourceSel) {
            sourceSel.innerHTML = '<option value="">-- Baseline Merit List (No Reference Exam) --</option>';
        }

        s27ExamRegistry.forEach(ex => {
            select.innerHTML += `<option value="${ex.id}">${ex.name} (${ex.date})</option>`;
            if (sourceSel) {
                sourceSel.innerHTML += `<option value="${ex.id}">${ex.name} (${ex.date})</option>`;
            }
        });

        if (prevTargetVal && s27ExamRegistry.some(x => x.id === prevTargetVal)) {
            select.value = prevTargetVal;
        } else {
            select.value = s27ExamRegistry[0].id;
        }

        if (sourceSel) {
            const sourceStillValid = prevSourceVal === '' || s27ExamRegistry.some(x => x.id === prevSourceVal);
            if (hadSourceOptions && prevTargetVal === select.value && sourceStillValid) {
                sourceSel.value = prevSourceVal;
            } else {
                autoSelectSourceExamForTarget(select.value);
            }
        }
    }

    window.onSSC27TargetExamChange = function () {
        const select = document.getElementById('s27TargetExamSelect');
        if (select) {
            autoSelectSourceExamForTarget(select.value);
        }
        window.loadSSC27StudentAllocation();
    };

    window.onSSC27SourceExamChange = function () {
        window.loadSSC27StudentAllocation();
    };

    // =========================================================================
    // TAB 3 — PRINT STATION
    // =========================================================================
    function populatePrintExamDropdown() {
        const sel = document.getElementById('s27PrintExamSelect');
        if (!sel) return;
        sel.innerHTML = '';
        if (s27ExamRegistry.length === 0) {
            sel.innerHTML = '<option value="">No SSC-27 Exam Available</option>';
            return;
        }
        s27ExamRegistry.forEach(ex => {
            sel.innerHTML += `<option value="${ex.id}">${ex.name} (${ex.date})</option>`;
        });
        window.onPrintExamChange();
    }

    window.onPrintExamChange = function () {
        const examId = (document.getElementById('s27PrintExamSelect') || {}).value;
        const exam = s27ExamRegistry.find(x => x.id === examId);
        const grpSel = document.getElementById('s27PrintGroupSelect');
        const subSel = document.getElementById('s27PrintSubjectSelect');
        if (!grpSel || !subSel) return;

        grpSel.innerHTML = '';
        subSel.innerHTML = '';

        if (!exam) {
            grpSel.innerHTML = '<option value="">-- Select Exam First --</option>';
            subSel.innerHTML = '<option value="">-- Select Exam First --</option>';
            return;
        }

        const grps = (exam.groups && exam.groups.length > 0) ? exam.groups : DEFAULT_SSC27_GROUPS.map(g => ({ name: g.label || g.name }));
        grps.forEach(g => {
            const count = s27AllocatedStudents.filter(s => s.group === g.name).length;
            grpSel.innerHTML += `<option value="${g.name}">${g.name}${count > 0 ? ` (${count} Students)` : ''}</option>`;
        });

        Object.keys(exam.subjects || {}).forEach(s => {
            subSel.innerHTML += `<option value="${s}" data-mark="${exam.subjects[s]}">${s} (Full Mark: ${exam.subjects[s]})</option>`;
        });

        window.onPrintGroupOrSubjectChange();
    };

    window.onPrintGroupOrSubjectChange = function () {
        const examId = (document.getElementById('s27PrintExamSelect') || {}).value;
        const exam = s27ExamRegistry.find(x => x.id === examId);
        const grpSel = document.getElementById('s27PrintGroupSelect');
        const subSel = document.getElementById('s27PrintSubjectSelect');
        const previewBox = document.getElementById('s27PrintPreviewBox');
        if (!exam || !grpSel || !subSel || !previewBox) return;

        const targetGroup = grpSel.value;
        const subName = subSel.value;
        if (!targetGroup || !subName) return;

        const opt = subSel.options[subSel.selectedIndex];
        const fullMark = opt ? (opt.getAttribute('data-mark') || '20') : '20';
        const printStudents = s27AllocatedStudents.filter(s => s.group === targetGroup);

        if (printStudents.length === 0) {
            previewBox.innerHTML = `<p style="color:#dc2626; font-weight:700; text-align:center; margin-top:20px;"><i class="fa-solid fa-triangle-exclamation"></i> No students allocated to <strong>${targetGroup}</strong>. Load seating in Tab 2 first.</p>`;
            return;
        }

        previewBox.innerHTML = `
            <div style="font-weight:800; font-size:0.95rem; color:#0f172a; margin-bottom:8px; text-align:center; text-transform:uppercase;">CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT</div>
            <div style="text-align:center; font-weight:700; color:#059669; margin-bottom:10px;">${exam.name} — Blank Evaluation Sheet</div>
            <div style="display:flex; justify-content:space-between; font-size:0.78rem; font-weight:700; border:1px solid #cbd5e1; padding:6px 10px; border-radius:8px; margin-bottom:10px; background:#f8fafc;">
                <span>Class: ${exam.class}</span>
                <span>Group: ${targetGroup}</span>
                <span>Subject: ${subName} / ${fullMark} Marks</span>
                <span>Date: ${exam.date || '—'}</span>
            </div>
            <div style="font-size:0.8rem; color:#059669; font-weight:700; margin-bottom:6px;">${printStudents.length} students — Preview (first 5 shown)</div>
            <table class="s27-table" style="font-size:0.78rem;">
                <thead><tr><th>#</th><th>ID</th><th>Name</th><th>Mark</th></tr></thead>
                <tbody>
                    ${printStudents.slice(0, 5).map(st => `<tr><td>${st.sl}</td><td>${st.id}</td><td>${st.name}</td><td><div style="width:50px;height:18px;border:1px solid #334155;border-radius:3px;"></div></td></tr>`).join('')}
                    ${printStudents.length > 5 ? `<tr><td colspan="4" style="text-align:center; color:#94a3b8;">... and ${printStudents.length - 5} more</td></tr>` : ''}
                </tbody>
            </table>
        `;
    };

    window.executeSSC27BlankPrint = function () {
        const examId = (document.getElementById('s27PrintExamSelect') || {}).value;
        const exam = s27ExamRegistry.find(x => x.id === examId);
        if (!exam) { showToast("Please select an exam first!", "error"); return; }

        const grpSel = document.getElementById('s27PrintGroupSelect');
        const subSel = document.getElementById('s27PrintSubjectSelect');
        const targetGroup = grpSel ? grpSel.value : '';
        const subName = subSel ? subSel.value : '';
        const fullMark = (subSel && subSel.options[subSel.selectedIndex]) ? (subSel.options[subSel.selectedIndex].getAttribute('data-mark') || '20') : '20';

        if (!targetGroup || !subName) { showToast("Please select a group and subject!", "error"); return; }

        const printStudents = s27AllocatedStudents.filter(s => s.group === targetGroup);
        if (printStudents.length === 0) {
            showToast(`No students found in ${targetGroup}! Please load seating in Tab 2 first.`, "error");
            return;
        }

        const oldIframe = document.getElementById('s27-print-frame');
        if (oldIframe) oldIframe.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 's27-print-frame';
        iframe.style.cssText = 'position:fixed; left:-9999px; top:-9999px; width:210mm; height:297mm; border:none;';
        document.body.appendChild(iframe);

        let rowsHtml = '';
        printStudents.forEach(st => {
            rowsHtml += `
                <tr>
                    <td>${st.sl}</td>
                    <td><strong>${st.id}</strong></td>
                    <td style="text-align: left; padding-left: 14px; font-weight: 600;">${st.name}</td>
                    <td><div style="width: 60px; height: 24px; border: 1.2px solid #333; margin: 0 auto; border-radius: 4px;"></div></td>
                    <td></td>
                </tr>
            `;
        });

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Blank Evaluation Sheet - ${targetGroup}</title>
                <style>
                    @page { size: A4 portrait; margin: 10mm 10mm 12mm 10mm; }
                    * { box-sizing: border-box; }
                    body { font-family: Arial, sans-serif; color: #000; margin: 0; padding: 0; }
                    .header { text-align: center; margin-bottom: 12px; }
                    .header h2 { font-size: 15px; font-weight: bold; margin: 0 0 4px; text-transform: uppercase; }
                    .header h3 { font-size: 13px; font-weight: bold; margin: 2px 0; color: #059669; text-transform: uppercase; }
                    .meta-bar { display: flex; justify-content: space-between; font-size: 11px; font-weight: bold; border: 1.2px solid #000; padding: 7px 12px; background: #f8fafc; margin-bottom: 12px; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1.2px solid #000; padding: 5px 6px; font-size: 11px; text-align: center; }
                    th { background-color: #f1f5f9; font-weight: bold; text-transform: uppercase; }
                    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 50px; padding: 0 20px; font-size: 11px; font-weight: bold; page-break-inside: avoid; }
                    .sig-line { width: 180px; border-top: 1.2px solid #000; margin-bottom: 4px; text-align: center; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT</h2>
                    <h3>${exam.name} • Blank Evaluation Sheet</h3>
                </div>
                <div class="meta-bar">
                    <div>Class: ${exam.class}</div>
                    <div>Track / Group: ${targetGroup}</div>
                    <div>Subject: ${subName} (Full Marks: ${fullMark})</div>
                    <div>Date: ${exam.date || ''}</div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th style="width: 10%;">Group Seat</th>
                            <th style="width: 20%;">Student ID</th>
                            <th style="text-align: left; padding-left: 14px;">Student Name</th>
                            <th style="width: 20%;">Obtained Mark</th>
                            <th style="width: 25%;">Teacher's Signature</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
                <div class="footer">
                    <div>Printed: ${new Date().toLocaleDateString('en-GB')}</div>
                    <div style="text-align:center;">
                        <div class="sig-line"></div>
                        Subject Teacher's Signature
                    </div>
                </div>
            </body>
            </html>
        `);
        doc.close();

        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        }, 400);
    };

    // =========================================================================
    // TAB 2 — PROTECTED ZONE: Dual-Mode Seating & Promotion (Mode 1 & Mode 2)
    // 100% UNTOUCHED LOGIC
    // =========================================================================
    window.loadSSC27StudentAllocation = async function () {
        const select = document.getElementById('s27TargetExamSelect');
        const tbody = document.getElementById('s27StudentTableTbody');
        if (!select || !select.value) return;

        const exam = s27ExamRegistry.find(x => x.id === select.value);
        if (!exam) return;
        const examId = exam.id;
        const isExamClosed = ['locked', 'closed'].includes(String(exam.status || '').trim().toLowerCase());

        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:30px;"><i class="fa-solid fa-circle-notch fa-spin" style="font-size:24px; color:#059669;"></i></td></tr>`;

        const students = await getRealStudents(isExamClosed);
        const configuredGroups = (exam.groups && exam.groups.length > 0) ? exam.groups : DEFAULT_SSC27_GROUPS;

        const transferSel = document.getElementById('s27TransferGroupSelect');
        if (transferSel) {
            transferSel.innerHTML = '<option value="">-- Shift to Group --</option>';
            configuredGroups.forEach(g => {
                transferSel.innerHTML += `<option value="${g.name}">${g.name}</option>`;
            });
        }

        // Step 1: Fetch per-exam overrides
        let studentOverrides = {};
        try {
            const ovRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${examId}.json`);
            if (ovRes.ok) {
                const raw = await ovRes.json();
                if (raw && typeof raw === 'object') studentOverrides = raw;
            }
        } catch (e) {}

        // Step 2: Detect Mode via explicit _is_weekly flag
        let isWeeklyPromotionMode = false;
        let weeklyMeritOrder = null;
        try {
            const flagRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${examId}_is_weekly.json`);
            if (flagRes.ok) {
                const flagVal = await flagRes.json();
                if (flagVal === true) {
                    isWeeklyPromotionMode = true;
                }
            }
        } catch (e) {}

        if (isWeeklyPromotionMode) {
            try {
                const moRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${examId}_merit_order.json`);
                if (moRes.ok) {
                    const moRaw = await moRes.json();
                    if (Array.isArray(moRaw) && moRaw.length > 0) weeklyMeritOrder = moRaw;
                }
            } catch (e) {}
            if (!weeklyMeritOrder) {
                console.warn(`[CPSCL] _is_weekly flag is set for ${examId} but _merit_order is missing. Falling back to Daily Seating Mode.`);
                isWeeklyPromotionMode = false;
            }
        }

        // Step 3: Mode-specific context resolution
        const dailyTest01 = isDailyTest01(exam);
        const dailyTest01Allocations = getDailyTest01GroupAllocations();
        const dailyTest01Order = getDailyTest01Order();
        const dailyTest01OrderIndex = new Map(dailyTest01Order.map((sid, idx) => [sid, idx]));

        let studentScores = {};
        let previousExamUsed = null;
        let previousExamGroups = null;
        let prevMeritIndex = new Map();
        let manualTransfers = {};

        if (!isWeeklyPromotionMode && !dailyTest01) {
            const sourceSel = document.getElementById('s27SourceExamSelect');
            const immediatelyPrevExam = getImmediatelyPreviousExam(exam, s27ExamRegistry);

            if (sourceSel) {
                const sourceId = sourceSel.value;
                previousExamUsed = sourceId ? (s27ExamRegistry.find(x => x.id === sourceId) || null) : null;
            } else {
                previousExamUsed = immediatelyPrevExam;
            }

            const groupOriginExam = immediatelyPrevExam || previousExamUsed;
            if (groupOriginExam) {
                try {
                    const pegRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${groupOriginExam.id}.json`);
                    if (pegRes.ok) {
                        const peg = await pegRes.json();
                        if (peg && typeof peg === 'object') previousExamGroups = peg;
                    }
                } catch (e) {
                    console.warn("Previous exam groups fetch error:", e);
                }
            }
            if ((!previousExamGroups || Object.keys(previousExamGroups).length === 0) && previousExamUsed && (!groupOriginExam || previousExamUsed.id !== groupOriginExam.id)) {
                try {
                    const segRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${previousExamUsed.id}.json`);
                    if (segRes.ok) {
                        const seg = await segRes.json();
                        if (seg && typeof seg === 'object') previousExamGroups = seg;
                    }
                } catch (e) {
                    console.warn("Source exam groups fetch error:", e);
                }
            }

            if (previousExamUsed) {
                studentScores = await fetchExamStudentTotalMarks(previousExamUsed.id, previousExamUsed);

                try {
                    const pmoRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${previousExamUsed.id}_merit_order.json`);
                    if (pmoRes.ok) {
                        const pmo = await pmoRes.json();
                        if (Array.isArray(pmo) && pmo.length > 0) {
                            pmo.forEach((sid, idx) => prevMeritIndex.set(String(sid).trim(), idx));
                        }
                    }
                } catch (e) {
                    console.warn("Previous exam merit order fetch error:", e);
                }
            }

            try {
                const mtRes = await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${examId}_manual_transfers.json`);
                if (mtRes.ok) {
                    const mt = await mtRes.json();
                    if (mt && typeof mt === 'object') manualTransfers = mt;
                }
            } catch (e) {}
        }

        // Step 4: Build studentMap
        const studentMap = new Map();
        students.forEach(st => {
            const sId = getStudentId(st);
            if (!sId) return;

            let assignedGroup;
            if (isWeeklyPromotionMode) {
                assignedGroup = studentOverrides[sId] || dailyTest01Allocations[sId] || 'Group A (Science)';
            } else if (previousExamGroups && previousExamGroups[sId]) {
                assignedGroup = (manualTransfers && manualTransfers[sId]) || previousExamGroups[sId];
            } else {
                assignedGroup = (manualTransfers && manualTransfers[sId]) || studentOverrides[sId] || dailyTest01Allocations[sId] || 'Group A (Science)';
            }

            studentMap.set(sId, {
                raw: st,
                id: sId,
                name: String(st.name_english || st.student_name || st.name || st['Name (English) *'] || 'Student').trim(),
                group: assignedGroup,
                originalRank: dailyTest01OrderIndex.has(sId) ? dailyTest01OrderIndex.get(sId) : 999
            });
        });

        if (isWeeklyPromotionMode) {
            const meritIndex = new Map(weeklyMeritOrder.map((sid, idx) => [sid, idx]));
            studentMap.forEach(stu => {
                stu.weeklyMeritPos = meritIndex.has(stu.id) ? meritIndex.get(stu.id) : 99999;
            });
        }

        // Step 5: Update info badge in English
        const infoBadge = document.getElementById('s27SeatingInfoBadge');
        if (infoBadge) {
            if (isWeeklyPromotionMode) {
                infoBadge.innerHTML = `<i class="fa-solid fa-trophy" style="color:#f59e0b;"></i> <span style="color:#b45309; font-weight:800;">Weekly Cumulative Merit Group Promotion &amp; Seating Active</span>`;
            } else if (previousExamUsed) {
                infoBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Groups Locked • Bench seating by <strong>${previousExamUsed.name}</strong> marks (Highest Score = Bench #1)`;
            } else {
                infoBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Groups Locked • Internal seating according to Baseline Merit List`;
            }
        }

        // Step 6: Allocate seats per group
        const allocated = [];
        const groupNames = [
            'Group A (Science)',
            'Group B (Science)',
            'Group C (Science)',
            'Group D (Humanities)',
            'Group D (Business Studies)'
        ];

        groupNames.forEach(grpName => {
            const grpStudents = Array.from(studentMap.values()).filter(s => s.group === grpName);

            if (isWeeklyPromotionMode) {
                grpStudents.sort((a, b) => {
                    if (a.weeklyMeritPos !== b.weeklyMeritPos) return a.weeklyMeritPos - b.weeklyMeritPos;
                    return a.originalRank - b.originalRank;
                });
            } else if (dailyTest01 || !previousExamUsed) {
                grpStudents.sort((a, b) => a.originalRank - b.originalRank);
            } else {
                grpStudents.sort((a, b) => {
                    const scoreA = (studentScores[a.id] !== undefined && studentScores[a.id] !== null) ? studentScores[a.id] : -1;
                    const scoreB = (studentScores[b.id] !== undefined && studentScores[b.id] !== null) ? studentScores[b.id] : -1;
                    if (scoreB !== scoreA) return scoreB - scoreA;

                    if (prevMeritIndex.size > 0) {
                        const idxA = prevMeritIndex.has(a.id) ? prevMeritIndex.get(a.id) : 99999;
                        const idxB = prevMeritIndex.has(b.id) ? prevMeritIndex.get(b.id) : 99999;
                        if (idxA !== idxB) return idxA - idxB;
                    }

                    if (a.originalRank !== b.originalRank) return a.originalRank - b.originalRank;
                    return a.id.localeCompare(b.id);
                });
            }

            grpStudents.forEach((st, idx) => {
                allocated.push({
                    sl: idx + 1,
                    id: st.id,
                    name: st.name,
                    group: st.group,
                    score: (studentScores[st.id] !== undefined && studentScores[st.id] !== null) ? studentScores[st.id] : null,
                    prevExamName: previousExamUsed ? previousExamUsed.name : null,
                    isWeeklyMode: isWeeklyPromotionMode
                });
            });
        });

        s27AllocatedStudents = allocated;

        // Step 7: Persist Mode 2 (Daily Seating)
        if (!isWeeklyPromotionMode) {
            const newMeritOrder = allocated.map(s => s.id);
            const newAllocations = {};
            allocated.forEach(s => {
                if (!studentOverrides[s.id]) newAllocations[s.id] = s.group;
            });
            if (Object.keys(newAllocations).length > 0 || (newMeritOrder && newMeritOrder.length > 0)) {
                try {
                    await saveSSC27Overrides(examId, newAllocations, newMeritOrder, true, true, false);
                } catch (err) {
                    console.error("Group note:", err);
                }
            }
        }

        renderSSC27FilterPills(configuredGroups);
        renderSSC27StudentTable();
    };
    // =========================================================================
    // END PROTECTED ZONE
    // =========================================================================

    function renderSSC27FilterPills(configuredGroups) {
        const container = document.getElementById('s27GroupFilterPills');
        if (!container) return;

        let html = `
            <button type="button" class="s27-btn-add ${s27CurrentGroupFilter === 'all' ? 'active' : ''}" onclick="window.setSSC27Filter('all')">
                All Students (${s27AllocatedStudents.length})
            </button>
        `;

        const shortLabels = {
            'Group A (Science)': 'A (Science)',
            'Group B (Science)': 'B (Science)',
            'Group C (Science)': 'C (Science)',
            'Group D (Humanities)': 'D (Humanities)',
            'Group D (Business Studies)': 'D (Business)'
        };

        configuredGroups.forEach(g => {
            const count = s27AllocatedStudents.filter(s => s.group === g.name).length;
            const isActive = s27CurrentGroupFilter === g.name;
            const label = shortLabels[g.name] || g.name;
            html += `
                <button type="button" class="s27-btn-add ${isActive ? 'active' : ''}" onclick="window.setSSC27Filter('${g.name}')">
                    ${label} (${count})
                </button>
            `;
        });
        container.innerHTML = html;
    }

    window.setSSC27Filter = function (grp) {
        s27CurrentGroupFilter = grp;
        const exam = s27ExamRegistry.find(x => x.id === document.getElementById('s27TargetExamSelect').value);
        renderSSC27FilterPills(exam ? (exam.groups || DEFAULT_SSC27_GROUPS) : DEFAULT_SSC27_GROUPS);
        renderSSC27StudentTable();
    };

    window.filterSSC27Students = function () {
        renderSSC27StudentTable();
    };

    function renderSSC27StudentTable() {
        const tbody = document.getElementById('s27StudentTableTbody');
        if (!tbody) return;
        tbody.innerHTML = '';

        const searchVal = (document.getElementById('s27StudentSearch') || {}).value || '';
        const q = searchVal.trim().toLowerCase();

        let filtered = s27AllocatedStudents.filter(s => {
            return (s27CurrentGroupFilter === 'all' || s.group === s27CurrentGroupFilter);
        });

        if (q) {
            filtered = filtered.filter(s =>
                s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
            );
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:25px; color:#94a3b8;">No students found in this group.</td></tr>`;
            return;
        }

        filtered.forEach(st => {
            const isSelected = s27SelectedStudentId === st.id;
            const tr = document.createElement('tr');
            if (isSelected) tr.classList.add('selected');
            tr.onclick = () => {
                s27SelectedStudentId = isSelected ? null : st.id;
                document.getElementById('s27SelectedLabel').innerText = s27SelectedStudentId ? `Selected: ${st.name}` : `0 Selected`;
                renderSSC27StudentTable();
            };
            const scoreTxt = (st.score !== undefined && st.score !== null)
                ? `<span class="s27-score-badge" title="Marks from ${st.prevExamName || 'Previous Exam'}">${st.prevExamName ? st.prevExamName + ' ' : ''}Marks: ${st.score}</span>`
                : (st.prevExamName ? `<span class="s27-score-badge" style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5;">No Marks</span>` : '');
            tr.innerHTML = `
                <td><strong>#${st.sl}</strong></td>
                <td><strong>${st.id}</strong></td>
                <td><span style="font-weight:600;">${st.name}</span> ${scoreTxt}</td>
                <td style="text-align: right;"><span class="s27-group-badge">${st.group}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    window.moveSelectedStudentToGroup = async function () {
        if (!s27SelectedStudentId) {
            showToast("Please select a student from the table first!", "error");
            return;
        }
        const targetGroup = document.getElementById('s27TransferGroupSelect').value;
        if (!targetGroup) {
            showToast("Please select a target group to transfer!", "error");
            return;
        }

        const examId = document.getElementById('s27TargetExamSelect').value;
        const student = s27AllocatedStudents.find(s => s.id === s27SelectedStudentId);
        if (student) {
            student.group = targetGroup;
            try {
                await fetch(`${FIREBASE_BASE_URL}/cpscl_exam_group_overrides/${examId}_manual_transfers/${student.id}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(targetGroup)
                });
                await saveSSC27Overrides(examId, { [student.id]: targetGroup }, null, false);
            } catch (error) {
                console.error('SSC-27 student group override error:', error);
            }

            s27SelectedStudentId = null;
            document.getElementById('s27SelectedLabel').innerText = '0 Selected';
            const exam = s27ExamRegistry.find(x => x.id === examId);
            renderSSC27FilterPills(exam ? (exam.groups || DEFAULT_SSC27_GROUPS) : DEFAULT_SSC27_GROUPS);
            renderSSC27StudentTable();
        }
    };

    // =========================================================================
    // INIT
    // =========================================================================
    function init() {
        injectSSC27Styles();
        injectSSC27Sidebar();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 300);
    }
})();
