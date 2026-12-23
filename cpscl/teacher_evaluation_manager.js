/* ==========================================================================
   MODULE  : CPSCL Academic ERP — Teacher Evaluation & Audit Suite
   VERSION : 3.0  (Enterprise Audit & Evaluation Edition)
   PATH    : cpscl/teacher_evaluation_manager.js
   ARCH    : 100% Direct Firebase REST | Integrated with CPSCL_MASTER
   TABS    :
     1 — Teacher Directory & Security PIN
     2 — Teacher Marks Entry & Evaluation Audit Report
         (10-Column Live Report & A4 Landscape Vector Print)
     3 — Student Religion Setup  (1-Click IME / HME Toggle)
   LANG    : 100% Corporate English  (Zero Bengali)
   SAFETY  : Strictly Additive — NEVER deletes or overwrites cpscl_exam_marks
   ========================================================================== */

(function () {
    "use strict";

    console.log("[CPSCL] Teacher Evaluation & Audit Suite v3.0 — Loading...");

    /* -----------------------------------------------------------------------
       CONSTANTS & FIREBASE CONFIG
    ----------------------------------------------------------------------- */
    const DB = "https://mousumi-computer-default-rtdb.firebaseio.com";
    const TEACHER_PATHS = ["cpscl_teachers", "cpscl_teacher_directory", "teachers"];
    const DEFAULT_PIN   = "2212";

    // Standard Group Definitions (used for assignment fallback only)
    const GROUPS = [
        "Group A (Science)", "Group B (Science)", "Group C (Science)",
        "Group D (Humanities)", "Group D (Business Studies)"
    ];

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
        if (typeof window.cpsclShowToast === 'function' && window.cpsclShowToast !== showToast) {
            window.cpsclShowToast(message, type);
            return;
        }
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
        if (typeof window.cpsclShowConfirm === 'function' && window.cpsclShowConfirm !== showConfirmDialog) {
            return window.cpsclShowConfirm({ title, message, confirmText, cancelText, isDestructive });
        }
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

    /* -----------------------------------------------------------------------
       UTILITY HELPERS
    ----------------------------------------------------------------------- */
    const cleanKey = s  => String(s || "").replace(/[/#$\[\].]/g, "-").replace(/\s+/g, "_").trim();
    const norm     = s  => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const esc      = s  => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const asList   = d  => {
        if (!d) return [];
        if (Array.isArray(d)) {
            return d
                .map((v, idx) => (v && typeof v === "object" ? { ...v, _fbKey: String(idx) } : null))
                .filter(Boolean);
        }
        if (typeof d === "object") {
            return Object.entries(d).map(([k, v]) => {
                if (!v || typeof v !== "object") return null;
                const id = v.emp_id || v.empId || v.EMP_ID || v["EMP ID"] || v.teacher_id || v.id || k;
                return { ...v, _fbKey: String(k), emp_id: id, id: id };
            }).filter(Boolean);
        }
        return [];
    };
    const fmtDate  = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const fmtTime  = () => new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    /* -----------------------------------------------------------------------
       FIREBASE REST WRAPPERS  (read-only for cpscl_exam_marks)
    ----------------------------------------------------------------------- */
    async function getJSON(path) {
        try {
            const r = await fetch(`${DB}/${path}.json`);
            return r.ok ? await r.json() : null;
        } catch (e) {
            console.warn(`[CPSCL][FETCH] ${path}:`, e);
            return null;
        }
    }

    async function patchJSON(path, body) {
        const r = await fetch(`${DB}/${path}.json`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        if (!r.ok) {
            let detail = "";
            try { const e = await r.json(); detail = e.error || JSON.stringify(e); }
            catch (_) { detail = await r.text(); }
            throw new Error(`Firebase PATCH error (${r.status}): ${detail}`);
        }
    }

    async function putJSON(path, body) {
        const r = await fetch(`${DB}/${path}.json`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        if (!r.ok) {
            let detail = "";
            try { const e = await r.json(); detail = e.error || JSON.stringify(e); }
            catch (_) { detail = await r.text(); }
            throw new Error(`Firebase PUT error (${r.status}): ${detail}`);
        }
    }

    async function deleteJSON(path) {
        const r = await fetch(`${DB}/${path}.json`, { method: "DELETE" });
        if (!r.ok) {
            let detail = "";
            try { const e = await r.json(); detail = e.error || JSON.stringify(e); }
            catch (_) { detail = await r.text(); }
            throw new Error(`Firebase DELETE error (${r.status}): ${detail}`);
        }
    }

    /* -----------------------------------------------------------------------
       TEACHER FIELD EXTRACTORS
    ----------------------------------------------------------------------- */
    const teacherId     = t => String(t.emp_id || t.empId || t.EMP_ID || t["EMP ID"] || t.teacher_id || t.id || "").trim();
    const teacherName   = t => String(t.name   || t.Name  || t.teacher_name || t.name_english || "Teacher").trim();
    const teacherMobile = t => String(t.mobile || t.Mobile || t.phone || t.contact || "").trim();

    function getTeacherSubjects(t) {
        if (Array.isArray(t.primary_subjects) && t.primary_subjects.length) return t.primary_subjects;
        if (t.primary_subject && typeof t.primary_subject === "string")
            return t.primary_subject.split(",").map(s => s.trim()).filter(Boolean);
        if (Array.isArray(t.subjects) && t.subjects.length) return t.subjects;
        if (t.subject && typeof t.subject === "string")
            return t.subject.split(",").map(s => s.trim()).filter(Boolean);
        // Fallback: scan teaching_assignments
        const tid = teacherId(t);
        const set = new Set();
        Object.values(assignments).forEach(a => { if (a && a.teacherId === tid && a.subject) set.add(a.subject); });
        return Array.from(set);
    }

    /* -----------------------------------------------------------------------
       MARK SUBMISSION DETECTOR  (read-only — NEVER writes cpscl_exam_marks)
    ----------------------------------------------------------------------- */
    function isMarkSubmitted(rec) {
        if (rec == null) return false;
        if (typeof rec === "number") return true;
        if (typeof rec === "string" && rec.trim() !== "") return true;
        if (typeof rec === "object") {
            const fields = ["rawMark", "cq", "mark", "marks", "total"];
            return fields.some(f => rec[f] !== undefined && rec[f] !== null && String(rec[f]).trim() !== "");
        }
        return false;
    }

    /* -----------------------------------------------------------------------
       MODULE STATE
    ----------------------------------------------------------------------- */
    let teachers          = [];
    let teacherPathUsed   = "cpscl_teachers";
    let assignments       = {};         // teaching_assignments map
    let subjectsMaster    = [];         // [{key, name, code}]
    let examList          = [];
    let allStudents       = [];
    let isDataLoaded      = false;
    let revealedPins      = new Set();

    // Audit state
    let auditRecords         = [];
    let filteredAuditRecords = [];
    let shallowMarksKeys     = [];
    let examOverridesCache   = {};
    let marksDataCache       = {};
    let isAuditAggregating   = false;

    // Subject-tag modal state
    let modalTeacher          = null;
    let modalSelectedSubjects = new Set();

    /* -----------------------------------------------------------------------
       STYLES  (injected once)
    ----------------------------------------------------------------------- */
    function injectStyles() {
        if (document.getElementById("cpscl-te-style")) return;
        const st = document.createElement("style");
        st.id = "cpscl-te-style";
        st.innerHTML = `
        /* ---- Fonts & Base ---- */
        .te-wrap { padding: 15px 5px; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }

        /* ---- Header Bar ---- */
        .te-head { background: #fff; border: 1.5px solid #e2e8f0; padding: 18px 24px; border-radius: 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; box-shadow: 0 2px 6px rgba(0,0,0,.03); }
        .te-head h1 { font-size: 1.25rem; font-weight: 800; margin: 0; color: #0f172a; display: flex; align-items: center; gap: 10px; }
        .te-head h1 i { color: #7c3aed; }
        .te-badge { font-size: .8rem; font-weight: 700; color: #6d28d9; background: #f5f3ff; border: 1px solid #ddd6fe; padding: 6px 16px; border-radius: 50px; }

        /* ---- Tab Nav ---- */
        .te-tabs { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
        .te-tab { background: #fff; border: 1.5px solid #cbd5e1; color: #64748b; padding: 10px 22px; border-radius: 50px; font-weight: 700; font-size: .88rem; cursor: pointer; transition: all .2s ease; display: inline-flex; align-items: center; gap: 8px; }
        .te-tab:hover { border-color: #7c3aed; color: #7c3aed; transform: translateY(-1px); }
        .te-tab.active { background: #7c3aed !important; border-color: #7c3aed !important; color: #fff !important; box-shadow: 0 4px 14px rgba(124,58,237,.25); }

        /* ---- Cards ---- */
        .te-card { background: #fff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 22px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,.03); }
        .te-title { font-weight: 800; color: #0f172a; font-size: 1.05rem; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }

        /* ---- Table ---- */
        .te-table-wrap { overflow-x: auto; border-radius: 14px; border: 1px solid #e2e8f0; }
        .te-table { width: 100%; border-collapse: collapse; background: #fff; font-size: .86rem; }
        .te-table th { font-size: .74rem; text-transform: uppercase; letter-spacing: .5px; color: #475569; background: #f8fafc; text-align: left; padding: 12px 14px; border-bottom: 1.5px solid #e2e8f0; font-weight: 800; white-space: nowrap; }
        .te-table td { padding: 12px 14px; border-bottom: 1px solid #f1f5f9; color: #334155; font-weight: 500; }
        .te-table tbody tr:hover { background-color: #f8fafc; }
        .te-table td.center, .te-table th.center { text-align: center; }
        .te-table td.right, .te-table th.right { text-align: right; }

        /* ---- Controls ---- */
        .te-ctl { height: 40px; border: 1.5px solid #cbd5e1; border-radius: 50px; padding: 0 16px; font-size: .86rem; outline: none; background: #fff; color: #1e293b; transition: border-color .2s; }
        .te-ctl:focus { border-color: #7c3aed; box-shadow: 0 0 0 3px rgba(124,58,237,.12); }
        select.te-ctl { padding: 0 36px 0 16px; appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%2364748b' d='M6 8L0 0h12z'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; }

        /* ---- Buttons ---- */
        .te-btn { height: 38px; padding: 0 18px; border-radius: 50px; border: none; font-weight: 700; font-size: .82rem; cursor: pointer; background: #7c3aed; color: #fff; transition: all .2s ease; display: inline-flex; align-items: center; gap: 7px; text-decoration: none; white-space: nowrap; }
        .te-btn:hover { background: #6d28d9; transform: translateY(-1px); }
        .te-btn.ghost  { background: #f1f5f9; color: #334155; }
        .te-btn.ghost:hover { background: #e2e8f0; color: #0f172a; }
        .te-btn.green  { background: #059669; }
        .te-btn.green:hover  { background: #047857; }
        .te-btn.orange { background: #ea580c; }
        .te-btn.orange:hover { background: #c2410c; }
        .te-btn.danger { background: #dc2626; }
        .te-btn.danger:hover { background: #b91c1c; }
        .te-btn:disabled { opacity: .55; cursor: not-allowed; transform: none; }

        /* ---- Chips & Tags ---- */
        .te-chip { display: inline-flex; align-items: center; background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; border-radius: 50px; padding: 3px 10px; font-size: .75rem; font-weight: 700; margin: 2px 4px 2px 0; }
        .te-chip-rm { margin-left: 6px; cursor: pointer; opacity: .6; transition: opacity .2s; }
        .te-chip-rm:hover { opacity: 1; color: #dc2626; }
        .te-tag-grid { display: flex; flex-wrap: wrap; gap: 8px; max-height: 260px; overflow-y: auto; padding: 12px; border: 1.5px solid #e2e8f0; border-radius: 14px; background: #f8fafc; margin-top: 10px; }
        .te-tag-btn { border: 1.5px solid #cbd5e1; background: #fff; color: #475569; padding: 6px 14px; border-radius: 50px; font-size: .8rem; font-weight: 700; cursor: pointer; transition: all .15s ease; display: inline-flex; align-items: center; gap: 6px; }
        .te-tag-btn:hover { border-color: #7c3aed; color: #7c3aed; }
        .te-tag-btn.selected { background: #7c3aed; border-color: #7c3aed; color: #fff; box-shadow: 0 2px 6px rgba(124,58,237,.25); }

        /* ---- PIN Badges ---- */
        .te-pin-badge { display: inline-flex; align-items: center; gap: 6px; font-size: .75rem; font-weight: 800; padding: 4px 12px; border-radius: 50px; border: 1px solid #e2e8f0; }
        .te-pin-default { background: #fef3c7; color: #b45309; border-color: #fde68a; }
        .te-pin-custom  { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }

        /* ---- Audit Status Badges ---- */
        .te-status-badge { display: inline-flex; align-items: center; gap: 5px; font-size: .75rem; font-weight: 800; padding: 4px 12px; border-radius: 50px; text-transform: uppercase; letter-spacing: .4px; }
        .te-status-completed { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
        .te-status-partial   { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
        .te-status-pending   { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }

        /* ---- Metric Cards ---- */
        .te-metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 20px; }
        .te-metric-card { background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 14px 18px; }
        .te-metric-val { font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-top: 2px; }
        .te-metric-lbl { font-size: .75rem; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: #64748b; }

        /* ---- Modal ---- */
        .te-modal { position: fixed; inset: 0; background: rgba(15,23,42,.65); backdrop-filter: blur(4px); z-index: 999999; display: none; align-items: center; justify-content: center; padding: 16px; }
        .te-modal-box { background: #fff; border-radius: 24px; width: 100%; max-width: 820px; max-height: 90vh; overflow-y: auto; padding: 26px; box-shadow: 0 25px 50px -12px rgba(0,0,0,.3); border: 1px solid #e2e8f0; }

        /* ---- Religion Toggles ---- */
        .te-toggle-pill { display: inline-flex; align-items: center; gap: 8px; padding: 5px 16px; border-radius: 50px; font-size: .8rem; font-weight: 800; cursor: pointer; border: 1.5px solid #cbd5e1; background: #fff; transition: all .2s ease; }
        .te-toggle-pill.islam  { background: #ecfdf5; color: #059669; border-color: #a7f3d0; }
        .te-toggle-pill.hindu  { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
        .te-toggle-pill:hover  { transform: translateY(-1px); }

        /* ---- Misc ---- */
        .te-filter-bar { background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 16px; margin-bottom: 20px; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; align-items: end; }
        .te-filter-label { font-size: .75rem; font-weight: 700; text-transform: uppercase; color: #475569; display: block; margin-bottom: 5px; }
        .te-empty-state { padding: 36px; text-align: center; color: #64748b; background: #f8fafc; border-radius: 14px; border: 1px dashed #cbd5e1; }
        .te-info-box { background: #f8fafc; padding: 12px 16px; border-radius: 12px; border: 1.5px solid #e2e8f0; font-size: .8rem; color: #475569; }

        @media (max-width: 768px) {
            .te-head  { border-radius: 16px; }
            .te-metrics-grid { grid-template-columns: 1fr 1fr; }
            .te-filter-bar { grid-template-columns: 1fr; }
        }
        `;
        document.head.appendChild(st);
    }

    /* -----------------------------------------------------------------------
       SIDEBAR INJECTION
    ----------------------------------------------------------------------- */
    function injectSidebar() {
        const sub = document.getElementById("trust-exam-submenu-items");
        if (!sub) { setTimeout(injectSidebar, 250); return; }
        if (document.getElementById("te-parent-menu")) return;

        const examParent = sub.closest("li") || sub.parentElement;
        const li = document.createElement("li");
        li.id = "te-parent-menu";
        li.className = "trust-module-wrapper";
        li.innerHTML = `
            <a class="trust-parent-btn" onclick="this.parentElement.classList.toggle('expanded')">
                <span class="trust-parent-left">
                    <i class="fa-solid fa-user-check"></i>
                    <span>Teacher Evaluation &amp; Audit</span>
                </span>
                <i class="fa-solid fa-chevron-down chevron-arrow"></i>
            </a>
            <ul id="te-submenu" class="trust-submenu-box">
                <li><a class="trust-sub-link" id="te-link-dir"    onclick="window.openTeacherEval('dir',this)"><span class="trust-sub-indicator"></span><span>Teacher Directory &amp; PIN</span></a></li>
                <li><a class="trust-sub-link" id="te-link-audit"  onclick="window.openTeacherEval('audit',this)"><span class="trust-sub-indicator"></span><span>Marks Entry &amp; Audit Report</span></a></li>
                <li><a class="trust-sub-link" id="te-link-rel"    onclick="window.openTeacherEval('religion',this)"><span class="trust-sub-indicator"></span><span>Student Religion Setup</span></a></li>
            </ul>`;
        if (examParent && examParent.parentElement && examParent !== sub) {
            examParent.parentElement.insertBefore(li, examParent.nextSibling);
        } else {
            sub.parentElement.appendChild(li);
        }
    }

    /* -----------------------------------------------------------------------
       DATA LOADER
    ----------------------------------------------------------------------- */
    async function loadAll() {
        // Seed master data if available
        if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.seed === "function") {
            await window.CPSCL_MASTER.seed();
        }

        // 1. Teachers — iterate paths until a non-empty list is found
        teachers = [];
        for (const p of TEACHER_PATHS) {
            const d    = await getJSON(p);
            const list = asList(d).filter(t => t && typeof t === "object" && teacherId(t));
            if (list.length) { teachers = list; teacherPathUsed = p; break; }
        }
        teachers.sort((a, b) => teacherName(a).localeCompare(teacherName(b)));

        // 2. Historical teaching assignments (read-only baseline)
        assignments = (await getJSON("teaching_assignments")) || {};

        // 3. Subject master list
        const masterSubjectsMap = new Map();
        if (window.CPSCL_MASTER && Array.isArray(window.CPSCL_MASTER.SUBJECTS)) {
            window.CPSCL_MASTER.SUBJECTS.forEach(s => {
                masterSubjectsMap.set(cleanKey(s.name), { key: s.key, name: s.name, code: s.code });
            });
        }
        const cloudMaster = (await getJSON("subjects_master")) || {};
        Object.entries(cloudMaster).forEach(([k, v]) => {
            if (v && v.name && !masterSubjectsMap.has(cleanKey(v.name)))
                masterSubjectsMap.set(k, { key: k, name: v.name, code: v.code || v.name });
        });
        subjectsMaster = Array.from(masterSubjectsMap.values()).sort((a, b) => a.name.localeCompare(b.name));

        // 4. Active / recent exams from both collections
        const ex1 = asList(await getJSON("cpscl_ssc27_exams"));
        const ex2 = asList(await getJSON("cpscl_exams"));
        const exMap = new Map();
        [...ex2, ...ex1].forEach(x => { if (x && x.id) exMap.set(String(x.id), x); });
        examList = Array.from(exMap.values())
            .sort((a, b) => String(b.date || b.exam_date || "").localeCompare(String(a.date || a.exam_date || "")));

        // 5. Class 10 / SSC 27 students (preserve exact Firebase node key as _fbKey)
        const stdRaw = await getJSON("cpscl_students");
        const normalizeStudentRecord = (fbKey, v) => {
            if (!v || typeof v !== "object") return null;
            const keyStr = String(fbKey);
            const realStuId = [v.id, v.stu_id, keyStr].find(x => x && String(x).startsWith("stu_")) || v.id || keyStr;
            return { ...v, _fbKey: keyStr, id: realStuId };
        };
        const rawStudentEntries = Array.isArray(stdRaw)
            ? stdRaw.map((v, idx) => [idx, v])
            : (stdRaw && typeof stdRaw === "object" ? Object.entries(stdRaw) : []);
        allStudents = rawStudentEntries
            .map(([k, v]) => normalizeStudentRecord(k, v))
            .filter(Boolean)
            .filter(s => {
                const cName = String(s.class_name || s.class || s["Class Name *"] || "").trim().toLowerCase();
                const bName = String(s.section_batch || s.section || s.batch || s["Section/Batch *"] || "").trim().toLowerCase();
                return (cName.includes("10") || cName.includes("ssc") || bName.includes("ssc") || bName.includes("27")) && !cName.includes("8");
            });

        // 6. Shallow index of cpscl_exam_marks keys (read-only — no writes)
        try {
            const sr = await fetch(`${DB}/cpscl_exam_marks.json?shallow=true`);
            if (sr.ok) {
                const sObj = await sr.json();
                shallowMarksKeys = sObj && typeof sObj === "object" ? Object.keys(sObj) : [];
            }
        } catch (e) {
            console.warn("[CPSCL] Shallow marks key fetch failed:", e);
            shallowMarksKeys = [];
        }
    }

    /* -----------------------------------------------------------------------
       ENTRY POINT — openTeacherEval
    ----------------------------------------------------------------------- */
    window.openTeacherEval = async function (tab, el, forceRefresh = false) {
        if (tab === "duty") tab = "audit";   // legacy alias
        if (!tab) tab = "dir";

        document.querySelectorAll(".trust-sub-link").forEach(l => l.classList.remove("active"));
        if (el) el.classList.add("active");
        document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));

        const top = document.getElementById("top-title");
        if (top) top.innerText = "CPSCL — Teacher Evaluation & Audit Suite";

        const mw = document.querySelector(".main-wrapper");
        if (!mw) return;

        let view = document.getElementById("cpscl-te-main-view");
        if (!view) {
            view = document.createElement("div");
            view.id        = "cpscl-te-main-view";
            view.className = "view-panel";
            mw.appendChild(view);
        }
        view.classList.add("active");

        if (!isDataLoaded || forceRefresh) {
            view.innerHTML = `
            <div class="te-wrap">
                <div style="padding:60px;text-align:center;color:#64748b;">
                    <i class="fa-solid fa-circle-notch fa-spin" style="font-size:1.6rem;color:#7c3aed;"></i>
                    <div style="margin-top:12px;font-weight:700;">Initialising Teacher Evaluation &amp; Audit Suite…</div>
                    <div style="font-size:.8rem;margin-top:4px;opacity:.7;">Fetching teachers, exams, students and marks index from Cloud.</div>
                </div>
            </div>`;
            await loadAll();
            isDataLoaded = true;
        }

        renderShell(tab);
    };

    /* -----------------------------------------------------------------------
       SHELL RENDERER
    ----------------------------------------------------------------------- */
    function renderShell(tab) {
        const view = document.getElementById("cpscl-te-main-view");
        view.innerHTML = `
        <div class="te-wrap">
            <div class="te-head">
                <h1><i class="fa-solid fa-clipboard-check"></i> Teacher Evaluation &amp; Audit Suite <span style="font-size:.7rem;font-weight:600;color:#7c3aed;background:#f5f3ff;border:1px solid #ddd6fe;padding:3px 10px;border-radius:50px;margin-left:6px;">v3.0</span></h1>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                    <span class="te-badge">${teachers.length} Teachers &nbsp;•&nbsp; ${examList.length} Exams &nbsp;•&nbsp; ${allStudents.length} Students (SSC&nbsp;27)</span>
                    <button class="te-btn ghost" style="height:34px;padding:0 14px;font-size:.75rem;" onclick="window.openTeacherEval('${tab}',null,true)">
                        <i class="fa-solid fa-arrows-rotate"></i> Cloud Refresh
                    </button>
                </div>
            </div>
            <div class="te-tabs">
                <button class="te-tab ${tab === "dir"      ? "active" : ""}" onclick="window.openTeacherEval('dir')">
                    <i class="fa-solid fa-users-gear"></i> Tab 1 &nbsp;—&nbsp; Teacher Directory &amp; Security PIN
                </button>
                <button class="te-tab ${tab === "audit"    ? "active" : ""}" onclick="window.openTeacherEval('audit')">
                    <i class="fa-solid fa-chart-pie"></i> Tab 2 &nbsp;—&nbsp; Marks Entry &amp; Evaluation Audit Report
                </button>
                <button class="te-tab ${tab === "religion" ? "active" : ""}" onclick="window.openTeacherEval('religion')">
                    <i class="fa-solid fa-hands-praying"></i> Tab 3 &nbsp;—&nbsp; Student Religion Setup
                </button>
            </div>
            <div id="te-body"></div>
        </div>
        <div class="te-modal" id="te-modal"><div class="te-modal-box" id="te-modal-box"></div></div>`;

        if (tab === "dir")      renderDirectory();
        else if (tab === "audit")    renderAuditView();
        else if (tab === "religion") renderReligionSetup();
    }

    /* =======================================================================
       TAB 1 — TEACHER DIRECTORY & SECURITY PIN
    ======================================================================= */
    function renderDirectory() {
        const body = document.getElementById("te-body");

        if (!teachers.length) {
            body.innerHTML = `
            <div class="te-card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px;">
                    <span style="color:#b45309;font-weight:700;font-size:.9rem;">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                        No teachers found in: ${TEACHER_PATHS.join(", ")}.
                    </span>
                    <button class="te-btn green" onclick="window.teOpenAddTeacherModal()">
                        <i class="fa-solid fa-user-plus"></i> + Add First Teacher
                    </button>
                </div>
            </div>`;
            return;
        }

        const rows = teachers.map(t => {
            const tid     = teacherId(t);
            const tmob    = teacherMobile(t) || "No Mobile Registered";
            const subs    = getTeacherSubjects(t);
            const chips   = subs.length
                ? subs.map(s => `<span class="te-chip"><i class="fa-solid fa-book-bookmark" style="font-size:10px;margin-right:4px;"></i>${esc(s)}</span>`).join("")
                : `<span style="color:#94a3b8;font-weight:600;font-size:.8rem;">Not assigned</span>`;
            const isPinDefault = t.must_change_pin !== false;
            const currentPin   = String(t.pin || DEFAULT_PIN);
            const isRevealed   = revealedPins.has(tid);
            const pinDisplay   = isRevealed ? currentPin : "••••";
            const eyeIcon      = isRevealed ? "fa-eye-slash" : "fa-eye";

            return `
            <tr>
                <td><strong>${esc(tid)}</strong></td>
                <td>
                    <strong>${esc(teacherName(t))}</strong><br>
                    <small style="color:#64748b;"><i class="fa-solid fa-phone" style="font-size:10px;"></i> ${esc(tmob)}</small>
                </td>
                <td>
                    <div style="display:inline-flex;align-items:center;gap:6px;">
                        <span class="te-pin-badge ${isPinDefault ? "te-pin-default" : "te-pin-custom"}">
                            <i class="fa-solid ${isPinDefault ? "fa-key" : "fa-shield-halved"}"></i>
                            PIN: <strong style="letter-spacing:1px;">${esc(pinDisplay)}</strong>
                            <small style="opacity:.75;">(${isPinDefault ? "Default — Change Required" : "Custom"})</small>
                        </span>
                        <button type="button" class="te-btn ghost"
                            style="height:28px;width:28px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;"
                            onclick="window.teTogglePinVisibility('${esc(tid)}')" title="${isRevealed ? "Hide PIN" : "Show PIN"}">
                            <i class="fa-solid ${eyeIcon}" style="font-size:11px;"></i>
                        </button>
                    </div>
                </td>
                <td>${chips}</td>
                <td style="text-align:right;white-space:nowrap;">
                    <button class="te-btn ghost" style="margin-right:5px;" onclick="window.teResetTeacherPin('${esc(tid)}')" title="Reset PIN to '${DEFAULT_PIN}'">
                        <i class="fa-solid fa-rotate-left" style="color:#ea580c;"></i> Reset PIN
                    </button>
                    <button class="te-btn" style="margin-right:5px;" onclick="window.teOpenSubjectTagModal('${esc(tid)}')" title="Assign primary subject tags">
                        <i class="fa-solid fa-tags"></i> Assign Subjects
                    </button>
                    <button class="te-btn ghost" style="color:#dc2626;" onclick="window.teDeleteTeacher('${esc(tid)}')" title="Permanently delete teacher">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>`;
        }).join("");

        body.innerHTML = `
        <div class="te-card">
            <div class="te-title">
                <div>
                    <span>Teacher Directory &amp; Security PINs</span>
                    <div style="font-size:.8rem;font-weight:600;color:#64748b;margin-top:3px;">
                        Manage faculty directory, reset default PINs, and tag primary subject specialisations.
                    </div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <input class="te-ctl" style="width:300px;" placeholder="Search teacher by name, EMP ID or mobile…"
                        oninput="document.querySelectorAll('#te-dir-tbody tr').forEach(r=>r.style.display=r.innerText.toLowerCase().includes(this.value.toLowerCase())?'':'none')">
                    <button class="te-btn green" onclick="window.teOpenAddTeacherModal()">
                        <i class="fa-solid fa-user-plus"></i> + Add Teacher
                    </button>
                </div>
            </div>
            <div class="te-table-wrap">
                <table class="te-table">
                    <thead>
                        <tr>
                            <th>EMP ID</th>
                            <th>Teacher Name &amp; Mobile</th>
                            <th>Security PIN Status</th>
                            <th>Primary Subject Tag</th>
                            <th style="text-align:right;">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="te-dir-tbody">${rows}</tbody>
                </table>
            </div>
        </div>`;
    }

    /* ---- PIN Visibility Toggle ---- */
    window.teTogglePinVisibility = function (tid) {
        if (revealedPins.has(tid)) revealedPins.delete(tid);
        else revealedPins.add(tid);
        renderDirectory();
    };

    /* ---- Reset PIN ---- */
    window.teResetTeacherPin = async function (tid) {
        const teacher = teachers.find(t => teacherId(t) === tid);
        if (!teacher) return;
        const tname = teacherName(teacher);
        const confirmed = await showConfirmDialog({
            title: "Reset Teacher PIN",
            message: `Reset PIN to default '${DEFAULT_PIN}' for ${tname} (${tid})?\n\nThis will force the teacher to set a new PIN on next login.`,
            confirmText: "Reset PIN",
            cancelText: "Cancel",
            isDestructive: false
        });
        if (!confirmed) return;
        try {
            const payload = {
                pin:            DEFAULT_PIN,
                must_change_pin: true,
                session_epoch:  Date.now(),
                pin_reset_at:   new Date().toISOString()
            };
            await patchJSON(`${teacherPathUsed}/${tid}`, payload);
            Object.assign(teacher, payload);
            showToast(`PIN for ${tname} has been reset to default '${DEFAULT_PIN}'.`, "success");
            renderDirectory();
        } catch (e) {
            showToast("Reset failed: " + e.message, "error");
        }
    };

    /* ---- Add Teacher Modal ---- */
    window.teOpenAddTeacherModal = function () {
        document.getElementById("te-modal-box").innerHTML = `
        <div class="te-title">
            <span><i class="fa-solid fa-user-plus" style="color:#059669;"></i> Add New Teacher</span>
            <button class="te-btn ghost" onclick="window.teCloseModal()">✕</button>
        </div>
        <form onsubmit="window.teSaveNewTeacher(event)" style="display:flex;flex-direction:column;gap:14px;margin-top:10px;">
            <div style="display:flex;flex-direction:column;gap:4px;">
                <label class="te-filter-label">EMP ID *</label>
                <input id="te-add-id" class="te-ctl" placeholder="e.g. 205, EMP1024" required style="border-radius:12px;">
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;">
                <label class="te-filter-label">Teacher Full Name *</label>
                <input id="te-add-name" class="te-ctl" placeholder="e.g. A. N. M. Sheblee Mondol" required style="border-radius:12px;">
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;">
                <label class="te-filter-label">Mobile Number * (11-digit login username)</label>
                <input id="te-add-mob" class="te-ctl" type="tel" placeholder="01XXXXXXXXX" pattern="[0-9]{11}" required style="border-radius:12px;">
            </div>
            <div class="te-info-box">
                <i class="fa-solid fa-shield-halved" style="color:#7c3aed;margin-right:6px;"></i>
                Default Security PIN will be initialised to <strong>${DEFAULT_PIN}</strong>. The teacher must change it on first login.
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:4px;">
                <button type="button" class="te-btn ghost" onclick="window.teCloseModal()">Cancel</button>
                <button type="submit" class="te-btn green" id="te-add-save-btn">
                    <i class="fa-solid fa-check"></i> Save Teacher
                </button>
            </div>
        </form>`;
        document.getElementById("te-modal").style.display = "flex";
    };

    window.teSaveNewTeacher = async function (e) {
        if (e && e.preventDefault) e.preventDefault();
        const emp_id = document.getElementById("te-add-id").value.trim();
        const name   = document.getElementById("te-add-name").value.trim();
        const mobile = document.getElementById("te-add-mob").value.trim();
        const btn    = document.getElementById("te-add-save-btn");

        if (!emp_id || !name || !mobile) { showToast("All fields are required.", "error"); return; }
        if (teachers.some(t => teacherId(t) === emp_id)) {
            showToast(`A teacher with EMP ID '${emp_id}' already exists.`, "error"); return;
        }

        const newTeacher = {
            emp_id, name, mobile,
            pin:            DEFAULT_PIN,
            must_change_pin: true,
            session_epoch:  Date.now(),
            createdAt:      new Date().toISOString()
        };

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Saving…`;

        try {
            await putJSON(`${teacherPathUsed}/${emp_id}`, newTeacher);
            teachers.push(newTeacher);
            teachers.sort((a, b) => teacherName(a).localeCompare(teacherName(b)));
            window.teCloseModal();
            renderDirectory();
            showToast(`Teacher '${name}' added successfully with default PIN ${DEFAULT_PIN}.`, "success");
        } catch (err) {
            showToast("Failed to add teacher: " + err.message, "error");
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-check"></i> Save Teacher`;
        }
    };

    /* ---- Delete Teacher ---- */
    window.teDeleteTeacher = async function (tid) {
        // 1. Identify the teacher being deleted
        const teacher = teachers.find(t => teacherId(t) === tid);
        const tname = teacher ? teacherName(teacher) : "";
        const tmob  = teacher ? teacherMobile(teacher) : "";

        const confirmed = await showConfirmDialog({
            title: "Delete Teacher",
            message: `Permanently delete ${tname || "Teacher"} (${tid}) from the directory?\n\nThis removes the teacher record from all cloud collections. Student marks (cpscl_exam_marks) are NOT affected.`,
            confirmText: "Delete Teacher",
            cancelText: "Cancel",
            isDestructive: true
        });
        if (!confirmed) return;

        try {
            // 2. Search and purge across ALL teacher paths (Deep Scan & Purge)
            const paths = ["cpscl_teachers", "teachers", "cpscl_teacher_directory"];
            await Promise.all(paths.map(async (path) => {
                const data = await getJSON(path);
                if (data) {
                    if (Array.isArray(data)) {
                        const cleaned = data.filter(v => v && teacherId(v) !== tid && (!tmob || (v.mobile !== tmob && v.phone !== tmob)));
                        await putJSON(path, cleaned);
                    } else if (typeof data === "object") {
                        const deleteKeys = new Set();
                        Object.entries(data).forEach(([k, v]) => {
                            if (
                                k === tid ||
                                (v && (teacherId(v) === tid || v.emp_id === tid || v.id === tid || v.teacher_id === tid || (tmob && (v.mobile === tmob || v.phone === tmob))))
                            ) {
                                deleteKeys.add(k);
                            }
                        });
                        // Also always execute deleteJSON(`${path}/${tid}`) as a failsafe
                        deleteKeys.add(tid);
                        await Promise.all(Array.from(deleteKeys).map(k => deleteJSON(`${path}/${k}`)));
                    }
                } else {
                    await deleteJSON(`${path}/${tid}`).catch(() => {});
                }
            }));

            // 3. Clean up teaching_assignments
            const freshAssignments = (await getJSON("teaching_assignments")) || assignments || {};
            const patch = {};
            Object.entries(freshAssignments).forEach(([k, a]) => {
                if (a && (a.teacherId === tid || a.empId === tid || a.teacher_id === tid || a.id === tid)) {
                    patch[k] = null;
                }
            });
            if (assignments) {
                Object.entries(assignments).forEach(([k, a]) => {
                    if (a && (a.teacherId === tid || a.empId === tid || a.teacher_id === tid || a.id === tid)) {
                        patch[k] = null;
                    }
                });
            }
            if (Object.keys(patch).length > 0) {
                await patchJSON("teaching_assignments", patch);
                Object.keys(patch).forEach(k => delete assignments[k]);
            }
            if (assignments) {
                Object.keys(assignments).forEach(k => {
                    const a = assignments[k];
                    if (a && (a.teacherId === tid || a.empId === tid || a.teacher_id === tid || a.id === tid)) {
                        delete assignments[k];
                    }
                });
            }

            // 4. Update local state and UI
            teachers = teachers.filter(t => teacherId(t) !== tid);
            revealedPins.delete(tid);
            renderDirectory();
            showToast(`${tname || 'Teacher'} permanently deleted from Cloud.`, "success");
        } catch (err) {
            console.error("[CPSCL][DELETE_TEACHER] Error:", err);
            showToast("Failed to delete teacher: " + err.message, "error");
        }
    };

    /* ---- Subject Tag Modal (Simplified — no matrix) ---- */
    window.teOpenSubjectTagModal = function (tid) {
        modalTeacher = teachers.find(t => teacherId(t) === tid);
        if (!modalTeacher) return;
        modalSelectedSubjects = new Set(getTeacherSubjects(modalTeacher));
        renderSubjectTagModal();
        document.getElementById("te-modal").style.display = "flex";
    };

    function renderSubjectTagModal() {
        if (!modalTeacher) return;
        const tid   = teacherId(modalTeacher);
        const tname = teacherName(modalTeacher);

        const selectedChips = Array.from(modalSelectedSubjects).map(s => `
            <span class="te-chip" style="font-size:.82rem;padding:4px 12px;">
                ${esc(s)}
                <i class="fa-solid fa-xmark te-chip-rm" onclick="window.teToggleSubjectTag('${esc(s)}')"></i>
            </span>`).join("")
            || `<span style="color:#94a3b8;font-size:.85rem;font-weight:600;">No subjects assigned yet. Select below or add a custom tag.</span>`;

        const tagButtons = subjectsMaster.map(s => {
            const sel = modalSelectedSubjects.has(s.name);
            return `<button type="button" class="te-tag-btn ${sel ? "selected" : ""}" onclick="window.teToggleSubjectTag('${esc(s.name)}')">
                <i class="fa-solid ${sel ? "fa-check" : "fa-plus"}"></i> ${esc(s.name)}
            </button>`;
        }).join("");

        document.getElementById("te-modal-box").innerHTML = `
        <div class="te-title">
            <div>
                <span>Assign Primary Subjects — ${esc(tname)} (${esc(tid)})</span>
                <div style="font-size:.78rem;font-weight:600;color:#64748b;margin-top:2px;">
                    Click subject tags below to toggle them on or off for this teacher.
                </div>
            </div>
            <button class="te-btn ghost" onclick="window.teCloseModal()">✕</button>
        </div>
        <div style="margin-top:14px;">
            <label class="te-filter-label">Selected Primary Subject Tags</label>
            <div style="min-height:46px;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:14px;background:#fff;margin-top:5px;display:flex;flex-wrap:wrap;align-items:center;">
                ${selectedChips}
            </div>
        </div>
        <div style="margin-top:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <label class="te-filter-label">Available Subjects (Click to Toggle)</label>
                <input class="te-ctl" style="height:32px;width:200px;font-size:.78rem;" placeholder="Filter list…"
                    oninput="document.querySelectorAll('.te-tag-btn').forEach(b=>b.style.display=b.innerText.toLowerCase().includes(this.value.toLowerCase())?'inline-flex':'none')">
            </div>
            <div class="te-tag-grid">${tagButtons}</div>
        </div>
        <div style="margin-top:14px;background:#f8fafc;padding:12px 14px;border-radius:14px;border:1.5px solid #e2e8f0;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input id="te-custom-sub-input" class="te-ctl" style="flex:1;min-width:200px;border-radius:12px;" placeholder="Or type a custom subject name…">
            <button type="button" class="te-btn green" onclick="window.teAddCustomSubjectTag()">
                <i class="fa-solid fa-plus"></i> Add Custom Tag
            </button>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
            <button type="button" class="te-btn ghost" onclick="window.teCloseModal()">Cancel</button>
            <button type="button" class="te-btn" id="te-save-sub-btn" onclick="window.teSaveSubjectTags()">
                <i class="fa-solid fa-cloud-arrow-up"></i> Save Primary Subjects
            </button>
        </div>`;
    }

    window.teToggleSubjectTag = function (subName) {
        if (modalSelectedSubjects.has(subName)) modalSelectedSubjects.delete(subName);
        else modalSelectedSubjects.add(subName);
        renderSubjectTagModal();
    };

    window.teAddCustomSubjectTag = async function () {
        const inp = document.getElementById("te-custom-sub-input");
        if (!inp) return;
        const raw = inp.value.trim();
        if (!raw) return;
        modalSelectedSubjects.add(raw);
        if (!subjectsMaster.find(s => norm(s.name) === norm(raw))) {
            const key = cleanKey(raw);
            try {
                await patchJSON("subjects_master", { [key]: { name: raw, code: raw.substring(0, 6), active: true, createdAt: new Date().toISOString() } });
                subjectsMaster.push({ key, name: raw, code: raw.substring(0, 6) });
                subjectsMaster.sort((a, b) => a.name.localeCompare(b.name));
            } catch (e) { console.warn("[CPSCL] subjects_master sync failed:", e); }
        }
        renderSubjectTagModal();
    };

    window.teSaveSubjectTags = async function () {
        if (!modalTeacher) return;
        const tid   = teacherId(modalTeacher);
        const tname = teacherName(modalTeacher);
        const btn   = document.getElementById("te-save-sub-btn");
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Saving…`;

        const subArray = Array.from(modalSelectedSubjects);
        const updates  = {
            primary_subjects: subArray,
            primary_subject:  subArray.join(", "),
            subject:          subArray.join(", "),
            updatedAt:        new Date().toISOString()
        };

        try {
            await patchJSON(`${teacherPathUsed}/${tid}`, updates);
            Object.assign(modalTeacher, updates);

            // Strictly additive sync to teaching_assignments (backward compat)
            const patch = {};
            subArray.forEach(sub => {
                GROUPS.forEach(g => {
                    const key = cleanKey(`${tid}_${sub}_${g}`);
                    if (!assignments[key]) {
                        patch[key] = { teacherId: tid, teacherName: tname, subject: sub, group: g, updatedAt: new Date().toISOString() };
                    }
                });
            });
            if (Object.keys(patch).length) {
                await patchJSON("teaching_assignments", patch);
                Object.assign(assignments, patch);
            }

            window.teCloseModal();
            renderDirectory();
            showToast(`Primary subject tags saved for ${tname}.`, "success");
        } catch (e) {
            showToast("Failed to save subjects: " + e.message, "error");
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> Save Primary Subjects`;
        }
    };

    window.teCloseModal = function () {
        const m = document.getElementById("te-modal");
        if (m) m.style.display = "none";
        modalTeacher = null;
        modalSelectedSubjects.clear();
    };

    /* =======================================================================
       TAB 2 — MARKS ENTRY & EVALUATION AUDIT REPORT
       Realtime Aggregator: 10-Column Live Report & A4 Landscape Vector Print
    ======================================================================= */

    /* ---- Audit Aggregation Engine ---- */
    async function aggregateAuditData(targetExamId = "ALL") {
        if (isAuditAggregating) return;
        isAuditAggregating = true;

        const container = document.getElementById("te-audit-data-container");
        if (container) container.innerHTML = `
            <div class="te-empty-state">
                <i class="fa-solid fa-circle-notch fa-spin" style="font-size:1.4rem;color:#7c3aed;"></i>
                <div style="margin-top:10px;font-weight:700;">Aggregating live duty allocations and marks from Cloud…</div>
                <div style="font-size:.8rem;opacity:.7;margin-top:4px;">
                    Reading exam duties, candidate counts and submitted marks (read-only).
                </div>
            </div>`;

        const examsToAudit = (targetExamId && targetExamId !== "ALL")
            ? examList.filter(e => e.id === targetExamId)
            : examList.slice(0, 15);       // audit up to 15 most recent

        const newRecords = [];

        for (const exam of examsToAudit) {
            const examId   = exam.id;
            const examDate = exam.date || exam.exam_date || "N/A";

            // 1. Fetch duty allocations from exam_teacher_assignments/${examId}
            const dutyAllocations = [];
            const etaData = await getJSON(`exam_teacher_assignments/${examId}`);

            if (etaData) {
                const rows = etaData.subjects && typeof etaData.subjects === "object"
                    ? Object.values(etaData.subjects)
                    : Object.values(etaData).filter(s => s && typeof s === "object" && (s.subject || s.teacherId || s.teacher_id));

                rows.forEach(s => {
                    if (!s || typeof s !== "object") return;
                    dutyAllocations.push({
                        subject:     s.subject || s.name || "",
                        group:       s.group   || s.track || "All Groups",
                        teacherId:   s.teacherId || s.teacher_id || s.emp_id || "",
                        teacherName: s.teacherName || s.teacher_name || "",
                        empId:       s.emp_id || s.empId || s.teacherId || s.teacher_id || ""
                    });
                });
            }

            // Fallback: infer duties from exam.subjects + teaching_assignments
            if (!dutyAllocations.length && exam.subjects) {
                const examGroups = Array.isArray(exam.groups) && exam.groups.length
                    ? exam.groups.map(g => typeof g === "object" ? g.name : g)
                    : GROUPS;
                Object.keys(exam.subjects).forEach(sub => {
                    examGroups.forEach(g => {
                        const match = Object.values(assignments).find(a => a && norm(a.subject) === norm(sub) && norm(a.group) === norm(g));
                        if (match) dutyAllocations.push({
                            subject: sub, group: g,
                            teacherId:   match.teacherId,
                            teacherName: match.teacherName,
                            empId:       match.teacherId
                        });
                    });
                });
            }

            if (!dutyAllocations.length) continue;

            // 2. Fetch group overrides: cpscl_exam_group_overrides/${examId}
            if (!examOverridesCache[examId]) {
                const ov = await getJSON(`cpscl_exam_group_overrides/${examId}`);
                examOverridesCache[examId] = ov && typeof ov === "object" ? ov : {};
            }
            const overrides = examOverridesCache[examId];

            // 3. Per-duty: count candidates & read marks (READ-ONLY on cpscl_exam_marks)
            for (const duty of dutyAllocations) {
                const cleanSubName = duty.subject.trim();
                const dutyGroup    = duty.group.trim();

                // Determine group-specific student IDs
                let groupStudentIds = [];
                if (dutyGroup && dutyGroup !== "All Groups") {
                    groupStudentIds = Object.keys(overrides).filter(sId => norm(overrides[sId]) === norm(dutyGroup));
                }

                // Fallback: filter allStudents by track keywords
                if (!groupStudentIds.length) {
                    const gLower = dutyGroup.toLowerCase();
                    if (gLower.includes("science")) {
                        groupStudentIds = allStudents.filter(s => {
                            const sec = String(s.section_batch || s.section || s.group || "").toLowerCase();
                            return sec.includes("sci") || (!sec.includes("hum") && !sec.includes("bus"));
                        }).map(s => String(s.student_id || s.std_id || s.id));
                    } else if (gLower.includes("humanities") || gLower.includes("arts")) {
                        groupStudentIds = allStudents.filter(s => {
                            const sec = String(s.section_batch || s.section || s.group || "").toLowerCase();
                            return sec.includes("hum") || sec.includes("arts");
                        }).map(s => String(s.student_id || s.std_id || s.id));
                    } else if (gLower.includes("business") || gLower.includes("commerce")) {
                        groupStudentIds = allStudents.filter(s => {
                            const sec = String(s.section_batch || s.section || s.group || "").toLowerCase();
                            return sec.includes("bus") || sec.includes("com");
                        }).map(s => String(s.student_id || s.std_id || s.id));
                    } else {
                        groupStudentIds = allStudents.map(s => String(s.student_id || s.std_id || s.id));
                    }
                }

                const totalStudents = groupStudentIds.length;

                // 4. Query cpscl_exam_marks/${examId}_${subject} (READ-ONLY)
                const cacheKey = `${examId}__${cleanSubName}`;
                if (!marksDataCache[cacheKey]) {
                    const targetPrefix = `${examId}_`;
                    let matchedKey = shallowMarksKeys.find(k =>
                        k.startsWith(targetPrefix) && norm(k.replace(targetPrefix, "")) === norm(cleanSubName));
                    if (!matchedKey) matchedKey = `${examId}_${cleanKey(cleanSubName)}`;

                    const mData = await getJSON(`cpscl_exam_marks/${encodeURIComponent(matchedKey)}`);
                    marksDataCache[cacheKey] = mData && typeof mData === "object" ? mData : {};
                }
                const marksObj = marksDataCache[cacheKey];

                // Count submitted marks
                let marksSubmitted = 0;
                if (groupStudentIds.length) {
                    groupStudentIds.forEach(sId => { if (isMarkSubmitted(marksObj[sId])) marksSubmitted++; });
                } else {
                    Object.values(marksObj).forEach(rec => { if (isMarkSubmitted(rec)) marksSubmitted++; });
                }

                const pendingEntries = Math.max(0, totalStudents - marksSubmitted);
                let remarks = "Pending";
                if (pendingEntries === 0 && marksSubmitted > 0) remarks = "Completed";
                else if (marksSubmitted > 0 && pendingEntries > 0) remarks = "Partial";

                // Resolve teacher identity from directory
                const matchedTeacher = teachers.find(t =>
                    teacherId(t) === duty.teacherId || teacherMobile(t) === duty.teacherId || teacherId(t) === duty.empId);
                const finalEmpId       = matchedTeacher ? teacherId(matchedTeacher)   : (duty.empId || duty.teacherId || "N/A");
                const finalTeacherName = matchedTeacher ? teacherName(matchedTeacher) : (duty.teacherName || "Faculty");

                newRecords.push({
                    examId, examDate,
                    empId:          finalEmpId,
                    teacherName:    finalTeacherName,
                    subject:        cleanSubName,
                    group:          dutyGroup,
                    totalStudents,
                    marksSubmitted,
                    pendingEntries,
                    remarks
                });
            }
        }

        auditRecords = newRecords;
        isAuditAggregating = false;
        filterAndRenderAuditTable();
    }

    /* ---- Audit Tab Shell ---- */
    function renderAuditView() {
        const body = document.getElementById("te-body");

        const examOptions = `
            <option value="ALL">All Active &amp; Recent Exams (Consolidated)</option>
            ${examList.map(e => `<option value="${esc(e.id)}">[${esc(e.date || "No Date")}] ${esc(e.name || e.id)} (${esc(e.class || "Class 10")})</option>`).join("")}`;

        const teacherOptions = `
            <option value="ALL">All Teachers</option>
            ${teachers.map(t => `<option value="${esc(teacherId(t))}">${esc(teacherName(t))} (${esc(teacherId(t))})</option>`).join("")}`;

        body.innerHTML = `
        <div class="te-card">
            <div class="te-title">
                <div>
                    <span>Teacher Marks Entry &amp; Evaluation Audit Report</span>
                    <div style="font-size:.8rem;font-weight:600;color:#64748b;margin-top:3px;">
                        Live 10-Column Audit Aggregator &nbsp;•&nbsp; Candidate Duty Verification &nbsp;•&nbsp; A4 Landscape Vector Print Engine
                    </div>
                </div>
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                    <button class="te-btn orange" onclick="window.tePrintAuditReport()">
                        <i class="fa-solid fa-print"></i> 🖨️ Print Audit Report
                    </button>
                    <button class="te-btn ghost" onclick="window.teRefreshAuditEngine()">
                        <i class="fa-solid fa-rotate"></i> Refresh Audit
                    </button>
                </div>
            </div>

            <!-- Filter Bar -->
            <div class="te-filter-bar">
                <div>
                    <label class="te-filter-label">Select Target Exam</label>
                    <select id="te-filter-exam" class="te-ctl" style="width:100%;" onchange="window.teOnAuditExamChange()">${examOptions}</select>
                </div>
                <div>
                    <label class="te-filter-label">Filter by Teacher</label>
                    <select id="te-filter-teacher" class="te-ctl" style="width:100%;" onchange="window.teFilterAuditReport()">${teacherOptions}</select>
                </div>
                <div>
                    <label class="te-filter-label">Filter by Status</label>
                    <select id="te-filter-status" class="te-ctl" style="width:100%;" onchange="window.teFilterAuditReport()">
                        <option value="ALL">All Statuses</option>
                        <option value="Completed">Completed</option>
                        <option value="Partial">Partial</option>
                        <option value="Pending">Pending</option>
                    </select>
                </div>
                <div>
                    <label class="te-filter-label">Search Subject / Group</label>
                    <input id="te-filter-search" class="te-ctl" style="width:100%;" placeholder="e.g. Physics, Group A…"
                        oninput="window.teFilterAuditReport()">
                </div>
            </div>

            <!-- Realtime Metric Cards -->
            <div id="te-audit-metrics" class="te-metrics-grid"></div>

            <!-- 10-Column Audit Table -->
            <div id="te-audit-data-container"></div>
        </div>`;

        const examSelect = document.getElementById("te-filter-exam");
        aggregateAuditData(examSelect ? examSelect.value : "ALL");
    }

    window.teOnAuditExamChange = function () {
        const examId = document.getElementById("te-filter-exam").value;
        examOverridesCache = {};
        marksDataCache     = {};
        aggregateAuditData(examId);
    };

    window.teRefreshAuditEngine = function () {
        examOverridesCache = {};
        marksDataCache     = {};
        const examId = document.getElementById("te-filter-exam")?.value || "ALL";
        aggregateAuditData(examId);
    };

    window.teFilterAuditReport = function () { filterAndRenderAuditTable(); };

    function filterAndRenderAuditTable() {
        const teacherFilter = document.getElementById("te-filter-teacher")?.value || "ALL";
        const statusFilter  = document.getElementById("te-filter-status")?.value  || "ALL";
        const searchTxt     = (document.getElementById("te-filter-search")?.value || "").toLowerCase().trim();

        filteredAuditRecords = auditRecords.filter(r => {
            if (teacherFilter !== "ALL" && r.empId !== teacherFilter) return false;
            if (statusFilter  !== "ALL" && r.remarks !== statusFilter) return false;
            if (searchTxt) {
                const haystack = `${r.subject} ${r.group} ${r.teacherName} ${r.empId} ${r.examDate}`.toLowerCase();
                if (!haystack.includes(searchTxt)) return false;
            }
            return true;
        });

        const totalDuties          = filteredAuditRecords.length;
        const completedCount       = filteredAuditRecords.filter(r => r.remarks === "Completed").length;
        const partialCount         = filteredAuditRecords.filter(r => r.remarks === "Partial").length;
        const pendingCount         = filteredAuditRecords.filter(r => r.remarks === "Pending").length;
        const totalExpectedMarks   = filteredAuditRecords.reduce((a, r) => a + r.totalStudents, 0);
        const totalMarksSubmitted  = filteredAuditRecords.reduce((a, r) => a + r.marksSubmitted, 0);
        const pct = totalExpectedMarks ? Math.round((totalMarksSubmitted / totalExpectedMarks) * 100) : 0;

        const metricsEl = document.getElementById("te-audit-metrics");
        if (metricsEl) metricsEl.innerHTML = `
            <div class="te-metric-card" style="border-left:4px solid #7c3aed;">
                <div class="te-metric-lbl">Total Exam Duties</div>
                <div class="te-metric-val">${totalDuties}</div>
            </div>
            <div class="te-metric-card" style="border-left:4px solid #059669;">
                <div class="te-metric-lbl">Completed</div>
                <div class="te-metric-val" style="color:#059669;">${completedCount}</div>
            </div>
            <div class="te-metric-card" style="border-left:4px solid #ea580c;">
                <div class="te-metric-lbl">Partial</div>
                <div class="te-metric-val" style="color:#ea580c;">${partialCount}</div>
            </div>
            <div class="te-metric-card" style="border-left:4px solid #dc2626;">
                <div class="te-metric-lbl">Pending</div>
                <div class="te-metric-val" style="color:#dc2626;">${pendingCount}</div>
            </div>
            <div class="te-metric-card" style="border-left:4px solid #0284c7;">
                <div class="te-metric-lbl">Student Marks Live Sync</div>
                <div class="te-metric-val" style="font-size:1.1rem;color:#0284c7;">
                    ${totalMarksSubmitted} / ${totalExpectedMarks}
                    <small style="font-size:.72rem;color:#64748b;">(${pct}%)</small>
                </div>
            </div>`;

        const container = document.getElementById("te-audit-data-container");
        if (!container) return;

        if (!filteredAuditRecords.length) {
            container.innerHTML = `
                <div class="te-empty-state">
                    <i class="fa-solid fa-magnifying-glass" style="font-size:1.5rem;opacity:.4;"></i>
                    <div style="margin-top:8px;font-weight:700;">No audit records match the active filter criteria.</div>
                    <div style="font-size:.8rem;opacity:.7;margin-top:4px;">
                        ${auditRecords.length ? "Adjust the filters or change the target exam." : "No duty allocations found for the selected exam(s)."}
                    </div>
                </div>`;
            return;
        }

        // Exact 10-Column Table
        const rows = filteredAuditRecords.map((r, idx) => {
            let badge = "";
            if      (r.remarks === "Completed") badge = `<span class="te-status-badge te-status-completed"><i class="fa-solid fa-circle-check"></i> Completed</span>`;
            else if (r.remarks === "Partial")   badge = `<span class="te-status-badge te-status-partial"><i class="fa-solid fa-clock-rotate-left"></i> Partial</span>`;
            else                                badge = `<span class="te-status-badge te-status-pending"><i class="fa-solid fa-circle-exclamation"></i> Pending</span>`;

            return `
            <tr>
                <td class="center" style="font-weight:700;color:#64748b;">${idx + 1}</td>
                <td class="center"><strong>${esc(r.empId)}</strong></td>
                <td><strong>${esc(r.teacherName)}</strong></td>
                <td class="center"><span style="font-size:.8rem;color:#475569;">${esc(r.examDate)}</span></td>
                <td><strong>${esc(r.subject)}</strong></td>
                <td><span style="font-size:.82rem;font-weight:600;color:#475569;">${esc(r.group)}</span></td>
                <td class="center" style="font-weight:700;">${r.totalStudents}</td>
                <td class="center" style="font-weight:700;color:#059669;">${r.marksSubmitted}</td>
                <td class="center" style="font-weight:700;color:${r.pendingEntries > 0 ? "#dc2626" : "#64748b"};">${r.pendingEntries}</td>
                <td class="center">${badge}</td>
            </tr>`;
        }).join("");

        container.innerHTML = `
        <div class="te-table-wrap">
            <table class="te-table">
                <thead>
                    <tr>
                        <th class="center" style="width:45px;">SL</th>
                        <th class="center" style="width:85px;">EMP ID</th>
                        <th>Teacher Name</th>
                        <th class="center" style="width:100px;">Exam Date</th>
                        <th>Subject Name</th>
                        <th>Track / Group</th>
                        <th class="center" style="width:90px;">Total Students</th>
                        <th class="center" style="width:105px;">Marks Submitted</th>
                        <th class="center" style="width:100px;">Pending Entries</th>
                        <th class="center" style="width:115px;">Remarks</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>`;
    }

    /* ---- A4 Landscape Vector Print ---- */
    window.tePrintAuditReport = function () {
        if (!filteredAuditRecords.length) {
            showToast("No audit records available to print. Run the audit aggregation first.", "error");
            return;
        }

        const examSelect   = document.getElementById("te-filter-exam");
        const examLabel    = examSelect && examSelect.value !== "ALL"
            ? examSelect.options[examSelect.selectedIndex].text
            : "Consolidated Active Exams";

        const totalDuties         = filteredAuditRecords.length;
        const completedCount      = filteredAuditRecords.filter(r => r.remarks === "Completed").length;
        const partialCount        = filteredAuditRecords.filter(r => r.remarks === "Partial").length;
        const pendingCount        = filteredAuditRecords.filter(r => r.remarks === "Pending").length;
        const totalExpectedMarks  = filteredAuditRecords.reduce((a, r) => a + r.totalStudents, 0);
        const totalMarksSubmitted = filteredAuditRecords.reduce((a, r) => a + r.marksSubmitted, 0);
        const pct = totalExpectedMarks ? Math.round((totalMarksSubmitted / totalExpectedMarks) * 100) : 0;

        const rowsHtml = filteredAuditRecords.map((r, idx) => `
            <tr>
                <td class="ctr" style="font-weight:bold;">${idx + 1}</td>
                <td class="ctr" style="font-weight:bold;">${esc(r.empId)}</td>
                <td style="font-weight:600;">${esc(r.teacherName)}</td>
                <td class="ctr">${esc(r.examDate)}</td>
                <td style="font-weight:600;">${esc(r.subject)}</td>
                <td>${esc(r.group)}</td>
                <td class="ctr" style="font-weight:bold;">${r.totalStudents}</td>
                <td class="ctr" style="font-weight:bold;color:#047857;">${r.marksSubmitted}</td>
                <td class="ctr" style="font-weight:bold;color:${r.pendingEntries > 0 ? "#b91c1c" : "#000"};">${r.pendingEntries}</td>
                <td class="ctr"><span class="badge badge-${r.remarks.toLowerCase()}">${esc(r.remarks)}</span></td>
            </tr>`).join("");

        // Remove any stale print frame
        const oldFrame = document.getElementById("te-audit-print-frame");
        if (oldFrame) oldFrame.remove();

        const iframe = document.createElement("iframe");
        iframe.id = "te-audit-print-frame";
        Object.assign(iframe.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "none" });
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Teacher Marks Entry Audit Report — CPSCL SSC-27</title>
<style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Plus Jakarta Sans', Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; margin: 0; padding: 0; }

    /* Header */
    .print-header { text-align: center; margin-bottom: 10px; border-bottom: 2px solid #0f172a; padding-bottom: 7px; }
    .print-header h1 { font-size: 15px; font-weight: 900; text-transform: uppercase; margin: 0 0 2px; letter-spacing: .6px; }
    .print-header h2 { font-size: 12px; font-weight: 700; margin: 0; color: #334155; }
    .print-header .subtitle { font-size: 9.5px; color: #64748b; margin-top: 3px; }

    /* Meta bar */
    .meta-bar { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; align-items: center;
                border: 1.5px solid #0f172a; background: #f8fafc; padding: 5px 12px; margin-bottom: 10px;
                font-size: 9.5px; font-weight: 700; border-radius: 4px; }
    .meta-bar span { display: inline-flex; align-items: center; gap: 4px; }

    /* Audit Table */
    table { width: 100%; border-collapse: collapse; font-size: 9px; }
    th, td { border: 1px solid #1e293b !important; padding: 4px 6px; text-align: left; }
    th { background: #f1f5f9 !important; font-weight: 800; text-transform: uppercase; font-size: 8.5px; letter-spacing: .3px; }
    td.ctr, th.ctr { text-align: center !important; }

    /* Badges */
    .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-weight: 800; font-size: 8px; text-transform: uppercase; }
    .badge-completed { background: #ecfdf5 !important; color: #047857 !important; border: 1px solid #a7f3d0; }
    .badge-partial   { background: #fef3c7 !important; color: #b45309 !important; border: 1px solid #fde68a; }
    .badge-pending   { background: #fef2f2 !important; color: #dc2626 !important; border: 1px solid #fecaca; }

    /* Signatures */
    .print-signatures { display: flex; justify-content: space-between; margin-top: 44px; padding: 0 60px 10px; page-break-inside: avoid !important; }
    .sig-box { text-align: center; min-width: 200px; }
    .sig-line { border-top: 1.5px solid #0f172a; margin-bottom: 5px; }
    .sig-title { font-size: 10.5px; font-weight: 800; text-transform: uppercase; }
    .sig-sub   { font-size: 8.5px; color: #475569; margin-top: 2px; }
</style>
</head>
<body>
    <div class="print-header">
        <h1>CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT</h1>
        <h2>SSC-27 Preparatory Examination — Teacher Marks Entry Audit Report</h2>
        <div class="subtitle">
            Scope: ${esc(examLabel)} &nbsp;&nbsp;•&nbsp;&nbsp; Generated: ${fmtDate()} at ${fmtTime()}
        </div>
    </div>

    <div class="meta-bar">
        <span>Total Exam Duties: <strong>${totalDuties}</strong></span>
        <span>Completed: <strong style="color:#047857;">${completedCount}</strong></span>
        <span>Partial: <strong style="color:#b45309;">${partialCount}</strong></span>
        <span>Pending: <strong style="color:#dc2626;">${pendingCount}</strong></span>
        <span>Candidate Marks Sync: <strong>${totalMarksSubmitted} / ${totalExpectedMarks}</strong> (${pct}%)</span>
    </div>

    <table>
        <thead>
            <tr>
                <th class="ctr" style="width:28px;">SL</th>
                <th class="ctr" style="width:62px;">EMP ID</th>
                <th>Teacher Name</th>
                <th class="ctr" style="width:72px;">Exam Date</th>
                <th>Subject Name</th>
                <th>Track / Group</th>
                <th class="ctr" style="width:62px;">Total Students</th>
                <th class="ctr" style="width:72px;">Marks Submitted</th>
                <th class="ctr" style="width:62px;">Pending Entries</th>
                <th class="ctr" style="width:78px;">Remarks</th>
            </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
    </table>

    <div class="print-signatures">
        <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-title">Prepared By (Exam Cell)</div>
            <div class="sig-sub">Cantonment Public School and College, Lalmonirhat</div>
        </div>
        <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-title">Principal / In-Charge</div>
            <div class="sig-sub">Cantonment Public School and College, Lalmonirhat</div>
        </div>
    </div>
</body>
</html>`);
        doc.close();
        setTimeout(() => { iframe.contentWindow.focus(); iframe.contentWindow.print(); }, 400);
    };

    /* =======================================================================
       TAB 3 — STUDENT RELIGION SETUP  (Preserved — 1-Click IME / HME Toggle)
       SAFETY: Writes only to cpscl_students/${fbKey}/religion — NEVER marks.
    ======================================================================= */
    function renderReligionSetup() {
        const body = document.getElementById("te-body");

        if (!allStudents.length) {
            body.innerHTML = `
            <div class="te-card">
                <div class="te-empty-state" style="color:#b45309;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size:1.4rem;"></i>
                    <div style="margin-top:8px;font-weight:700;">No Class 10 / SSC 27 students found in <code>cpscl_students</code>.</div>
                </div>
            </div>`;
            return;
        }

        const counts = { islam: 0, hinduism: 0 };
        allStudents.forEach(st => {
            const rel = norm(st.religion) === "hinduism" || norm(st.religion) === "hindu" ? "hinduism" : "islam";
            counts[rel]++;
        });

        const rows = allStudents.map(st => {
            const displayId = String(st.student_id || st.std_id || st.id || st._fbKey || "").trim();
            const toggleKey = String(st._fbKey || st.id || st.student_id || st.std_id || "").trim();
            const sName     = String(st.student_name || st.name_english || st.name || "Student").trim();
            const isHindu   = norm(st.religion) === "hinduism" || norm(st.religion) === "hindu";

            return `
            <tr>
                <td><strong>${esc(displayId)}</strong></td>
                <td><strong>${esc(sName)}</strong></td>
                <td><span style="font-weight:700;color:#64748b;">${esc(st.class_name || "Class 10")} (${esc(st.section_batch || "SSC 27")})</span></td>
                <td>
                    <button type="button" class="te-toggle-pill ${isHindu ? "hindu" : "islam"}"
                        onclick="window.teToggleReligion('${esc(toggleKey)}', ${!isHindu})">
                        <i class="fa-solid ${isHindu ? "fa-om" : "fa-star-and-crescent"}"></i>
                        <span>${isHindu ? "Hinduism" : "Islam"}</span>
                        <span style="opacity:.65;font-size:.72rem;">(Click to Switch)</span>
                    </button>
                </td>
            </tr>`;
        }).join("");

        body.innerHTML = `
        <div class="te-card">
            <div class="te-title">
                <div>
                    <span>Student Religion Setup — IME / HME Paper Filtering</span>
                    <div style="font-size:.8rem;font-weight:700;color:#059669;margin-top:3px;">
                        Audience Summary: &nbsp;
                        <i class="fa-solid fa-star-and-crescent"></i> Islam — ${counts.islam} candidates &nbsp;•&nbsp;
                        <i class="fa-solid fa-om"></i> Hinduism — ${counts.hinduism} candidates
                    </div>
                </div>
                <input class="te-ctl" style="width:300px;" placeholder="Search student by name or ID…"
                    oninput="document.querySelectorAll('#te-rel-tbody tr').forEach(r=>r.style.display=r.innerText.toLowerCase().includes(this.value.toLowerCase())?'':'none')">
            </div>
            <div class="te-table-wrap">
                <table class="te-table">
                    <thead>
                        <tr>
                            <th>Student ID</th>
                            <th>Student Name</th>
                            <th>Class &amp; Batch</th>
                            <th>Current Religion (1-Click Toggle)</th>
                        </tr>
                    </thead>
                    <tbody id="te-rel-tbody">${rows}</tbody>
                </table>
            </div>
        </div>`;
    }

    function syncStudentReligionCache(fbKey, student, sId, newRel, nowIso) {
        try {
            const rawCache = localStorage.getItem("cpscl_students_cache");
            if (!rawCache) return;
            const parsed = JSON.parse(rawCache);
            const targetKeys = [fbKey, student._fbKey, student.id, student.stu_id, student.student_id, student.std_id, sId]
                .filter(v => v !== undefined && v !== null && String(v).trim() !== "")
                .map(v => String(v).trim());

            const matchesStudent = item => {
                if (!item || typeof item !== "object") return false;
                const itemKeys = [item._fbKey, item.id, item.stu_id, item.student_id, item.std_id]
                    .filter(v => v !== undefined && v !== null && String(v).trim() !== "")
                    .map(v => String(v).trim());
                return itemKeys.some(k => targetKeys.includes(k));
            };

            if (Array.isArray(parsed)) {
                let changed = false;
                const updated = parsed.map(item => {
                    if (matchesStudent(item)) {
                        changed = true;
                        return { ...item, religion: newRel, updatedAt: nowIso };
                    }
                    return item;
                });
                if (changed) localStorage.setItem("cpscl_students_cache", JSON.stringify(updated));
            } else if (parsed && typeof parsed === "object") {
                let changed = false;
                Object.keys(parsed).forEach(k => {
                    if (k === fbKey || matchesStudent(parsed[k])) {
                        parsed[k] = { ...parsed[k], religion: newRel, updatedAt: nowIso };
                        changed = true;
                    }
                });
                if (changed) localStorage.setItem("cpscl_students_cache", JSON.stringify(parsed));
            }
        } catch (err) {
            console.warn("[CPSCL] Failed to update cpscl_students_cache:", err);
        }
    }

    async function cleanupOrphanStudentNodes(fbKey, candidateIds) {
        const uniqueCandidates = Array.from(new Set(
            candidateIds
                .filter(v => v !== undefined && v !== null && String(v).trim() !== "")
                .map(v => String(v).trim())
                .filter(k => k !== fbKey)
        ));
        for (const orphanKey of uniqueCandidates) {
            try {
                const node = await getJSON(`cpscl_students/${encodeURIComponent(orphanKey)}`);
                if (!node || typeof node !== "object") continue;
                const hasClassOrIdentity = Boolean(
                    node.class_name || node.class || node["Class Name *"] ||
                    node.student_name || node.name_english || node.name ||
                    node.std_id || node.student_id
                );
                if (!hasClassOrIdentity) {
                    if (typeof window.writeToFirebase === "function") {
                        await window.writeToFirebase(`cpscl_students/${orphanKey}`, null);
                    } else {
                        await deleteJSON(`cpscl_students/${encodeURIComponent(orphanKey)}`);
                    }
                }
            } catch (err) {
                console.warn(`[CPSCL] Orphan cleanup skipped for ${orphanKey}:`, err);
            }
        }
    }

    window.teToggleReligion = async function (sId, makeHindu) {
        const lookupKey = String(sId || "").trim();
        const student = allStudents.find(s =>
            [s._fbKey, s.id, s.stu_id, s.student_id, s.std_id]
                .some(v => v != null && String(v).trim() === lookupKey)
        );
        if (!student) return;

        const prevRel       = student.religion;
        const prevUpdatedAt = student.updatedAt;
        const newRel        = makeHindu ? "Hinduism" : "Islam";
        const nowIso        = new Date().toISOString();
        const fbKey         = String(student._fbKey || student.id || lookupKey).trim();
        const sName         = String(student.student_name || student.name_english || student.name || "Student").trim();

        student.religion  = newRel;
        student.updatedAt = nowIso;

        try {
            // SAFE: updates only religion & updatedAt under exact student node, never touches cpscl_exam_marks
            if (typeof window.writeToFirebase === "function") {
                await window.writeToFirebase(`cpscl_students/${fbKey}/religion`, newRel);
                await window.writeToFirebase(`cpscl_students/${fbKey}/updatedAt`, nowIso);
            } else {
                await patchJSON(`cpscl_students/${encodeURIComponent(fbKey)}`, {
                    religion: newRel,
                    updatedAt: nowIso
                });
            }

            await cleanupOrphanStudentNodes(fbKey, [lookupKey, student.student_id, student.std_id]);
            syncStudentReligionCache(fbKey, student, lookupKey, newRel, nowIso);
            renderReligionSetup();
            showToast(`Religion updated to ${newRel} for ${sName}.`, "success");
        } catch (e) {
            student.religion  = prevRel;
            student.updatedAt = prevUpdatedAt;
            showToast("Religion update failed: " + e.message, "error");
            renderReligionSetup();
        }
    };

    /* =======================================================================
       OPTIONAL HOOK — Blank Print Teacher Name Preservation
    ======================================================================= */
    const origBlankPrint = window.executeSSC27BlankPrint;
    if (typeof origBlankPrint === "function") {
        window.executeSSC27BlankPrint = async function () {
            let teacherLabel = "";
            try {
                const g   = document.getElementById("s27ModalGroupSelect")?.value;
                const s   = document.getElementById("s27ModalSubjectSelect")?.value;
                const all = (await getJSON("teaching_assignments")) || {};
                const hit = Object.values(all).find(a => a && a.group === g && norm(a.subject) === norm(s));
                if (hit) teacherLabel = hit.teacherName;
            } catch (_) {}
            origBlankPrint();
            if (teacherLabel) {
                const f   = document.getElementById("s27-print-frame");
                const bar = f && f.contentWindow.document.querySelector(".meta-bar");
                if (bar) bar.insertAdjacentHTML("beforeend", `<div>Teacher: ${esc(teacherLabel)}</div>`);
            }
        };
    }

    /* -----------------------------------------------------------------------
       BOOTSTRAP
    ----------------------------------------------------------------------- */
    function init() {
        injectStyles();
        injectSidebar();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else setTimeout(init, 350);

})();
