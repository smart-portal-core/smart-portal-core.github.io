/* ==========================================================================
   MODULE  : CPSCL Academic ERP — Teacher Evaluation & Duty Matrix Register
   VERSION : 2.1
   PATH    : cpscl/teacher_duty_matrix_manager.js
   ARCH    : 100% Direct Firebase REST | Strictly Read-Only on cpscl_exam_marks
   FEATURES:
     - 100% English Corporate UI & A4 Landscape Vector Print Engine
     - Dynamic Class Selector (Class 6-12 / SSC / HSC + Auto-Discovered Classes)
     - In-Memory State Caching with Instant Tab Switching & Manual Refresh Button
     - Interactive Inline "Edit Duties" Mode with Highlighted Edits & Batch Save
     - Vertical Teacher Headers (Space-Saving Orientation)
     - 3-Letter Subject Code Sub-Headers (BGS, GEO, PHY, MAT, etc.)
     - Multi-Subject Teacher Support (Merged Colspan Header + Independent Columns)
     - Full Chronological Daily Test / Exam Discovery (Legacy + Modern Fallback)
   ========================================================================== */

(function () {
    "use strict";

    console.log("[CPSCL] Teacher Duty Matrix Register v2.0 — Loading...");

    /* -----------------------------------------------------------------------
       CONSTANTS & FIREBASE CONFIG
    ----------------------------------------------------------------------- */
    const DB = "https://mousumi-computer-default-rtdb.firebaseio.com";
    const TEACHER_PATHS = ["cpscl_teachers", "cpscl_teacher_directory", "teachers"];
    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const BASE_CLASSES = [
        { key: "class_6",  label: "Class 6",                  order: 6 },
        { key: "class_7",  label: "Class 7",                  order: 7 },
        { key: "class_8",  label: "Class 8 (Scholarship)",    order: 8 },
        { key: "class_9",  label: "Class 9",                  order: 9 },
        { key: "class_10", label: "Class 10 (SSC)",           order: 10 },
        { key: "class_11", label: "Class 11 (HSC 1st Year)",  order: 11 },
        { key: "class_12", label: "Class 12 (HSC 2nd Year)",  order: 12 }
    ];

    const DEFAULT_SSC27_GROUPS = [
        "Group A (Science)",
        "Group B (Science)",
        "Group C (Science)",
        "Group D (Humanities)",
        "Group D (Business Studies)"
    ];

    // 3-letter subject code mapping (strictly 3 uppercase characters)
    const SUBJECT_CODE_MAP = {
        ban1: "BN1",
        ban2: "BN2",
        bangla: "BAN",
        eng1: "EN1",
        eng2: "EN2",
        english: "ENG",
        math: "MAT",
        mathematics: "MAT",
        generalmath: "MAT",
        generalmathematics: "MAT",
        ict: "ICT",
        ime: "IME",
        hme: "HME",
        bme: "BME",
        cme: "CME",
        religion: "IME",
        reli: "IME",
        bgs: "BGS",
        phy: "PHY",
        physics: "PHY",
        physics1st: "PH1",
        physics1stpaper: "PH1",
        physics2nd: "PH2",
        physics2ndpaper: "PH2",
        che: "CHE",
        chemistry: "CHE",
        chemistry1st: "CH1",
        chemistry1stpaper: "CH1",
        chemistry2nd: "CH2",
        chemistry2ndpaper: "CH2",
        bio: "BIO",
        biology: "BIO",
        biology1st: "BI1",
        biology1stpaper: "BI1",
        biology2nd: "BI2",
        biology2ndpaper: "BI2",
        hm: "HMA",
        highermath: "HMA",
        highermathematics: "HMA",
        highermath1st: "HM1",
        highermath2nd: "HM2",
        sci: "SCI",
        science: "SCI",
        generalscience: "SCI",
        acc: "ACC",
        accounting: "ACC",
        accounting1st: "AC1",
        accounting2nd: "AC2",
        fin: "FIN",
        finance: "FIN",
        financebanking: "FIN",
        bent: "ENT",
        businessent: "ENT",
        businessentrepreneurship: "ENT",
        his: "HIS",
        history: "HIS",
        geo: "GEO",
        geography: "GEO",
        civ: "CIV",
        civics: "CIV",
        eco: "ECO",
        economics: "ECO",
        soc: "SOC",
        sociology: "SOC",
        logic: "LOG",
        sta: "STA",
        statistics: "STA",
        agri: "AGR",
        agriculture: "AGR",
        agriculturestudies: "AGR",
        hs: "HMS",
        homescience: "HMS",
        homesci: "HMS",
        ped: "PED",
        physicaleducation: "PED",
        art: "ART"
    };

    /* -----------------------------------------------------------------------
       IN-MEMORY CACHE STATE (Persists across tab switches until Refresh)
    ----------------------------------------------------------------------- */
    const TDM_CACHE = {
        loaded: false,
        loadingPromise: null,
        fetchedAt: null,
        teacherById: new Map(),
        teacherIdByMobile: new Map(),
        allTeachers: [],
        assignments: {},
        subjectsMaster: [],
        rawExams: [],
        rawStudents: [],
        shallowMarksKeys: [],
        etaByExamId: new Map(),
        overridesByExamId: new Map(),
        dutyOverridesByExamId: new Map(), // examId -> { [safeColKey]: { colKey, dutyCount, ... } }
        marksByNodeKey: new Map(),
        classOptions: [],          // [{ key, label, order, examCount }]
        classMatrixCache: new Map(), // classKey -> { teacherGroups, columns, rows }
        selectedClassKey: "",
        fromDate: "",
        toDate: "",
        searchTeacher: ""
    };

    let currentFilteredRows = [];
    let currentFilteredTeacherGroups = [];
    let currentFilteredColumns = [];
    let activeBuildToken = 0;

    // Interactive inline edit mode state
    let isEditMode = false;
    const pendingEdits = new Map(); // `${examId}:::${colKey}` -> { examId, colKey, originalCount, newCount, col }

    /* -----------------------------------------------------------------------
       TOAST HELPER (Reuses global cpsclShowToast if present)
    ----------------------------------------------------------------------- */
    function showToast(message, type = "info") {
        if (typeof window.cpsclShowToast === "function") {
            window.cpsclShowToast(message, type);
            return;
        }
        console.log(`[CPSCL][TDM][${type.toUpperCase()}] ${message}`);
    }

    /* -----------------------------------------------------------------------
       UTILITY HELPERS
    ----------------------------------------------------------------------- */
    const cleanKey = s => String(s || "").replace(/[/#$\[\].]/g, "-").replace(/\s+/g, "_").trim();
    const cleanSubjectRaw = s => String(s || "").replace(/[/#$\[\].]/g, "-").trim();
    const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    const asList = d => {
        if (!d) return [];
        if (Array.isArray(d)) return d.filter(Boolean);
        if (typeof d === "object") {
            return Object.entries(d).map(([k, v]) => {
                if (!v || typeof v !== "object") return null;
                return { _fbKey: k, ...v };
            }).filter(Boolean);
        }
        return [];
    };

    const teacherIdOf = t => String(
        t.emp_id || t.empId || t.EMP_ID || t["EMP ID"] || t.teacher_id || t.teacherId || t.id || t._fbKey || ""
    ).trim();

    const teacherNameOf = t => String(
        t.name || t.Name || t.teacher_name || t.teacherName || t.name_english || "Teacher"
    ).trim();

    const teacherMobileOf = t => String(
        t.mobile || t.Mobile || t.phone || t.contact || ""
    ).trim();

    const studentIdOf = s => String(
        s.student_id || s.std_id || s.id || s["Student ID *"] || ""
    ).trim();

    function parseLocalDate(dateStr) {
        if (!dateStr) return null;
        const s = String(dateStr).trim();

        // YYYY-MM-DD or YYYY/MM/DD
        const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
        if (isoMatch) {
            const y = parseInt(isoMatch[1], 10);
            const m = parseInt(isoMatch[2], 10) - 1;
            const d = parseInt(isoMatch[3], 10);
            const dt = new Date(y, m, d);
            if (!isNaN(dt.getTime())) return dt;
        }

        // DD-MM-YYYY or DD/MM/YYYY
        const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
        if (dmyMatch) {
            const d = parseInt(dmyMatch[1], 10);
            const m = parseInt(dmyMatch[2], 10) - 1;
            const y = parseInt(dmyMatch[3], 10);
            const dt = new Date(y, m, d);
            if (!isNaN(dt.getTime())) return dt;
        }

        const dt = new Date(s);
        return isNaN(dt.getTime()) ? null : dt;
    }

    function formatDisplayDate(dateStr) {
        const dt = parseLocalDate(dateStr);
        if (!dt) return String(dateStr || "N/A");
        const dayNum = String(dt.getDate()).padStart(2, "0");
        return `${dayNum} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
    }

    function formatDayShort(dateStr) {
        const dt = parseLocalDate(dateStr);
        return dt ? DAYS[dt.getDay()] : "—";
    }

    function formatIsoDate(dateStr) {
        const dt = parseLocalDate(dateStr);
        if (!dt) return "";
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, "0");
        const d = String(dt.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    function extractExamSeqNumber(examName) {
        const s = String(examName || "");
        const m = s.match(/(?:daily\s*test|model\s*test|weekly\s*test|fortnightly\s*test|test|dt|mt)\s*[-–#:]*\s*0*(\d+)/i);
        if (m) return parseInt(m[1], 10);
        const tail = s.match(/(\d+)\s*$/);
        return tail ? parseInt(tail[1], 10) : Number.MAX_SAFE_INTEGER;
    }

    function isMarkSubmitted(rec) {
        if (rec === null || rec === undefined) return false;
        if (typeof rec === "number") return !isNaN(rec);
        if (typeof rec === "string") return rec.trim() !== "" && !isNaN(Number(rec));
        if (typeof rec === "object") {
            const fields = ["rawMark", "cq", "mcq", "practical", "mark", "marks", "total"];
            return fields.some(f => rec[f] !== undefined && rec[f] !== null && String(rec[f]).trim() !== "");
        }
        return false;
    }

    /* -----------------------------------------------------------------------
       CLASS CANONICALIZATION & SUBJECT 3-LETTER CODE HELPERS
    ----------------------------------------------------------------------- */
    function canonicalizeClass(rawClass, fallbackHint = "") {
        const raw = String(rawClass || "").trim();
        const combined = `${raw} ${String(fallbackHint || "")}`.trim();
        const lower = combined.toLowerCase();

        if (!lower) return null;

        // Strip 4-digit academic years (e.g. 2026) and ssc-27 suffix before digit checks
        const stripped = lower
            .replace(/\b20\d{2}\b/g, " ")
            .replace(/\bssc[\s\-_]*27\b/g, " ssc ");

        if (lower.includes("scholarship") || lower.includes("eight") || /\b(class\s*)?8\b/.test(stripped)) {
            return { key: "class_8", label: "Class 8 (Scholarship)", order: 8 };
        }
        if (/\b(hsc\s*2|hsc\s*ii|2nd\s*year|class\s*12|xii)\b/.test(stripped) || /\b12\b/.test(stripped)) {
            return { key: "class_12", label: "Class 12 (HSC 2nd Year)", order: 12 };
        }
        if (/\b(hsc\s*1|hsc\s*i|1st\s*year|class\s*11|xi)\b/.test(stripped) || /\b11\b/.test(stripped)) {
            return { key: "class_11", label: "Class 11 (HSC 1st Year)", order: 11 };
        }
        if (stripped.includes("ssc") || lower.includes("ten") || /\b(class\s*)?10\b/.test(stripped)) {
            return { key: "class_10", label: "Class 10 (SSC)", order: 10 };
        }
        if (lower.includes("nine") || /\b(class\s*)?9\b/.test(stripped)) {
            return { key: "class_9", label: "Class 9", order: 9 };
        }
        if (lower.includes("seven") || /\b(class\s*)?7\b/.test(stripped)) {
            return { key: "class_7", label: "Class 7", order: 7 };
        }
        if (lower.includes("six") || /\b(class\s*)?6\b/.test(stripped)) {
            return { key: "class_6", label: "Class 6", order: 6 };
        }

        const display = raw || String(fallbackHint || "").trim();
        const numMatch = display.match(/\b([1-5])\b/);
        return {
            key: `custom_${norm(display)}`,
            label: display,
            order: numMatch ? parseInt(numMatch[1], 10) : 50
        };
    }

    function examClassInfo(ex) {
        const raw = ex.class || ex.class_name || ex.className || "";
        const idStr = String(ex.id || ex._fbKey || "");
        if (ex._fromSsc27 || idStr.toLowerCase().includes("ssc27")) {
            return canonicalizeClass(raw || "Class 10", idStr);
        }
        return canonicalizeClass(raw, idStr);
    }

    function studentClassInfo(st) {
        const raw = st.class_name || st.class || st["Class Name *"] || "";
        const batch = st.section_batch || st.section || st.batch || st["Section/Batch *"] || "";
        return canonicalizeClass(raw, batch);
    }

    function canonicalSubjectKey(subjectName) {
        const s = String(subjectName || "").trim();
        if (!s) return "";
        if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.subjectKey === "function") {
            const mk = window.CPSCL_MASTER.subjectKey(s);
            if (mk) return mk;
        }
        const n = norm(s);
        // Handle numbered papers cleanly even without CPSCL_MASTER
        if (/^bangla1(st)?(paper)?$/.test(n) || n === "b1" || n === "ban1") return "ban1";
        if (/^bangla2(nd)?(paper)?$/.test(n) || n === "b2" || n === "ban2") return "ban2";
        if (/^english1(st)?(paper)?$/.test(n) || n === "e1" || n === "eng1") return "eng1";
        if (/^english2(nd)?(paper)?$/.test(n) || n === "e2" || n === "eng2") return "eng2";
        return n;
    }

    function canonicalSubjectName(subjectName) {
        const key = canonicalSubjectKey(subjectName);
        if (key && window.CPSCL_MASTER && typeof window.CPSCL_MASTER.getSubject === "function") {
            const sub = window.CPSCL_MASTER.getSubject(key);
            if (sub && sub.name) return sub.name;
        }
        return String(subjectName || "").trim();
    }

    function getSubjectCode3(subjectName) {
        const raw = String(subjectName || "").trim();
        if (!raw) return "SUB";

        const canonKey = canonicalSubjectKey(raw);
        if (canonKey && SUBJECT_CODE_MAP[canonKey]) {
            return SUBJECT_CODE_MAP[canonKey];
        }

        const n = norm(raw);
        if (SUBJECT_CODE_MAP[n]) {
            return SUBJECT_CODE_MAP[n];
        }

        // Check subjects_master code if it happens to be 3 letters
        const masterHit = TDM_CACHE.subjectsMaster.find(m =>
            norm(m.name) === n || canonicalSubjectKey(m.name) === canonKey
        );
        if (masterHit && masterHit.code) {
            const cleanCode = String(masterHit.code).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
            if (cleanCode.length === 3) return cleanCode;
        }

        // Paper-aware fallback (e.g. "Physics 1st Paper" -> "PH1", "Chemistry 2nd" -> "CH2")
        const words = raw.replace(/&/g, " ").replace(/[^a-zA-Z0-9\s]/g, " ").trim().split(/\s+/).filter(Boolean);
        const paperNum = /\b(1st|1|i)\b/i.test(raw) ? "1" : (/\b(2nd|2|ii)\b/i.test(raw) ? "2" : "");
        if (paperNum && words.length >= 1) {
            const prefix = words[0].replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase().padEnd(2, "X");
            return `${prefix}${paperNum}`;
        }

        // Multi-word initials or first 3 uppercase chars
        if (words.length >= 3) {
            const stop = new Set(["and", "of", "the", "for", "in"]);
            const sig = words.filter(w => !stop.has(w.toLowerCase()));
            if (sig.length >= 3) {
                return (sig[0][0] + sig[1][0] + sig[2][0]).toUpperCase();
            }
        }
        const letters = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        return (letters.slice(0, 3) || "SUB").padEnd(3, "X");
    }

    function isElectiveSubject(subjectName) {
        const key = canonicalSubjectKey(subjectName);
        if (["hm", "agri", "hs"].includes(key)) return true;
        return /\b(higher\s*math|agriculture|home\s*sc|optional|elective)\b/i.test(String(subjectName || ""));
    }

    function isSubjectAllowedForGroup(subjectName, groupName) {
        if (!groupName || norm(groupName) === "allgroups" || norm(groupName) === "all") return true;
        if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.subjectsForGroup === "function") {
            const allowed = window.CPSCL_MASTER.subjectsForGroup(groupName, { includeElectives: true });
            if (allowed && allowed.length > 0) {
                const subKey = canonicalSubjectKey(subjectName);
                return allowed.some(a => a.key === subKey || norm(a.name) === norm(subjectName));
            }
        }
        return true;
    }

    function isLegacyReligionSubject(subjectName) {
        const k = canonicalSubjectKey(subjectName);
        const n = norm(subjectName);
        return k === "religion" || k === "reli" || n === "rel" || n === "religion" || n === "reli" || n === "religionandmoraleducation";
    }

    function subjectMatchesAlias(a, b) {
        const ka = canonicalSubjectKey(a);
        const kb = canonicalSubjectKey(b);
        if (ka && kb && ka === kb) return true;
        const na = norm(a);
        const nb = norm(b);
        return Boolean(na && nb && (na === nb || na.replace("and", "") === nb.replace("and", "")));
    }

    function formatTeacherHeaderHtml(rawName) {
        const name = String(rawName || "").trim();
        if (!name) return "";
        if (norm(name) === norm("Abu Selim Md. Al Mamun Ar Rashid")) {
            return `${esc("Abu Selim")}<br>${esc("Md. Al Mamun Ar Rashid")}`;
        }
        if (name.length > 22) {
            const words = name.split(/\s+/).filter(Boolean);
            if (words.length >= 2) {
                const mid = Math.ceil(name.length / 2);
                let line1 = "";
                let splitIdx = 1;
                let bestDiff = Infinity;
                for (let i = 0; i < words.length - 1; i++) {
                    line1 = line1 ? `${line1} ${words[i]}` : words[i];
                    const diff = Math.abs(line1.length - mid);
                    if (diff <= bestDiff) {
                        bestDiff = diff;
                        splitIdx = i + 1;
                    }
                }
                const firstLine = words.slice(0, splitIdx).join(" ");
                const secondLine = words.slice(splitIdx).join(" ");
                return `${esc(firstLine)}<br>${esc(secondLine)}`;
            }
        }
        return esc(name);
    }

    /* -----------------------------------------------------------------------
       FIREBASE REST READ & BATCH WRITE WRAPPERS
       (Strictly Read-Only on cpscl_exam_marks; batch writes to duty overrides)
    ----------------------------------------------------------------------- */
    async function getJSON(path) {
        try {
            const cleanPath = String(path || "").replace(/^\/+/, "");
            const urlPath = cleanPath.includes(".json") ? cleanPath : `${cleanPath}.json`;
            const sep = urlPath.includes("?") ? "&" : "?";
            const r = await fetch(`${DB}/${urlPath}${sep}t=${Date.now()}`, { cache: "no-cache" });
            return r.ok ? await r.json() : null;
        } catch (e) {
            console.warn(`[CPSCL][TDM] Fetch failed (${path}):`, e);
            return null;
        }
    }

    async function patchJSON(path, body) {
        const cleanPath = String(path || "").replace(/^\/+/, "");
        const urlPath = cleanPath.includes(".json") ? cleanPath : `${cleanPath}.json`;
        const r = await fetch(`${DB}/${urlPath}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        if (!r.ok) {
            let detail = "";
            try {
                const errObj = await r.json();
                detail = errObj.error || JSON.stringify(errObj);
            } catch (_) {
                detail = await r.text();
            }
            throw new Error(`Firebase PATCH failed (${r.status}): ${detail}`);
        }
        return await r.json();
    }

    /* -----------------------------------------------------------------------
       SCOPED STYLES
    ----------------------------------------------------------------------- */
    function injectStyles() {
        if (document.getElementById("cpscl-tdm-style")) return;
        const st = document.createElement("style");
        st.id = "cpscl-tdm-style";
        st.innerHTML = `
        .tdm-wrap { padding: 15px 5px; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
        .tdm-head { background: #ffffff; border: 1.5px solid #e2e8f0; padding: 16px 22px; border-radius: 20px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; box-shadow: 0 2px 6px rgba(0,0,0,.03); }
        .tdm-head h1 { font-size: 1.2rem; font-weight: 800; margin: 0; color: #0f172a; display: flex; align-items: center; gap: 10px; }
        .tdm-head h1 i { color: #2563eb; }
        .tdm-badge { font-size: .78rem; font-weight: 700; color: #1d4ed8; background: #eff6ff; border: 1px solid #bfdbfe; padding: 6px 14px; border-radius: 50px; }
        .tdm-cache-pill { font-size: .72rem; font-weight: 700; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 5px 12px; border-radius: 50px; display: inline-flex; align-items: center; gap: 5px; }

        .tdm-card { background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 18px 20px; margin-bottom: 18px; box-shadow: 0 2px 8px rgba(0,0,0,.03); }
        .tdm-toolbar { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; padding: 14px 16px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px; }
        .tdm-filter-group { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; flex: 1; }
        .tdm-field { display: flex; flex-direction: column; gap: 4px; min-width: 145px; }
        .tdm-field.tdm-class-field { min-width: 205px; }
        .tdm-field label { font-size: .7rem; font-weight: 800; text-transform: uppercase; letter-spacing: .4px; color: #475569; padding-left: 8px; }
        .tdm-ctl { height: 38px; border: 1.5px solid #cbd5e1; border-radius: 50px; padding: 0 14px; font-size: .82rem; font-weight: 600; outline: none; background: #ffffff; color: #1e293b; transition: border-color .2s; }
        .tdm-ctl:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.12); }

        .tdm-btn-group { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .tdm-btn { height: 38px; padding: 0 16px; border-radius: 50px; border: none; font-weight: 700; font-size: .8rem; cursor: pointer; background: #2563eb; color: #ffffff; transition: all .2s ease; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
        .tdm-btn:hover { background: #1d4ed8; transform: translateY(-1px); }
        .tdm-btn:disabled { opacity: .65; cursor: not-allowed; transform: none; }
        .tdm-btn.orange { background: #ea580c; }
        .tdm-btn.orange:hover { background: #c2410c; }
        .tdm-btn.refresh { background: #0f766e; color: #ffffff; }
        .tdm-btn.refresh:hover { background: #0d9488; }
        .tdm-btn.edit { background: #2563eb; color: #ffffff; }
        .tdm-btn.edit:hover { background: #1d4ed8; }
        .tdm-btn.save { background: #059669; color: #ffffff; box-shadow: 0 2px 6px rgba(5,150,105,.25); }
        .tdm-btn.save:hover { background: #047857; }
        .tdm-btn.cancel { background: #e2e8f0; color: #1e293b; border: 1.5px solid #cbd5e1; }
        .tdm-btn.cancel:hover { background: #cbd5e1; color: #0f172a; }
        .tdm-btn.ghost { background: #ffffff; border: 1.5px solid #cbd5e1; color: #334155; }
        .tdm-btn.ghost:hover { background: #f1f5f9; border-color: #94a3b8; color: #0f172a; }

        .tdm-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 16px; }
        .tdm-metric { background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 11px 15px; }
        .tdm-metric-lbl { font-size: .69rem; font-weight: 800; text-transform: uppercase; letter-spacing: .4px; color: #64748b; }
        .tdm-metric-val { font-size: 1.3rem; font-weight: 800; color: #0f172a; margin-top: 2px; }

        .tdm-table-wrap { overflow-x: auto; border: 1.5px solid #cbd5e1; border-radius: 14px; background: #ffffff; max-width: 100%; }
        .tdm-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: .8rem; }
        .tdm-table th, .tdm-table td { border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 6px 4px; text-align: center; vertical-align: middle; }
        .tdm-table th { background: #f1f5f9; color: #1e293b; font-size: .72rem; font-weight: 800; letter-spacing: .25px; }

        /* Vertical Teacher Header + 3-Letter Subject Sub-Header */
        .tdm-table th.tdm-teacher-th {
            padding: 8px 3px 4px;
            vertical-align: bottom;
            background: #f1f5f9;
            border-right: 2px solid #cbd5e1 !important;
            border-bottom: 1px solid #cbd5e1;
            min-width: 40px;
        }
        .tdm-vtext-wrap {
            display: flex;
            align-items: flex-end;
            justify-content: center;
            min-height: 120px;
            height: auto;
            padding-bottom: 4px;
            margin: 0 auto;
        }
        .tdm-vtext {
            writing-mode: vertical-rl;
            transform: rotate(180deg);
            white-space: normal;
            font-size: .72rem;
            font-weight: 800;
            line-height: 1.1;
            padding-bottom: 4px;
            color: #0f172a;
            text-align: left;
            display: inline-block;
        }
        .tdm-table th.tdm-sub-th {
            background: #e2e8f0;
            color: #1e3a8a;
            font-size: .68rem;
            font-weight: 900;
            letter-spacing: .5px;
            text-transform: uppercase;
            padding: 5px 3px;
            min-width: 40px;
            width: 42px;
            white-space: nowrap;
            border-bottom: 2px solid #94a3b8;
        }
        .tdm-table th.tdm-group-end,
        .tdm-table td.tdm-group-end {
            border-right: 2px solid #cbd5e1 !important;
        }
        .tdm-table td.tdm-data-cell {
            min-width: 40px;
            width: 42px;
            padding: 6px 3px;
        }

        .tdm-table tbody tr:hover td { background: #f8fafc; }
        .tdm-table tfoot td { background: #eff6ff !important; color: #1e3a8a; font-weight: 900; border-top: 2px solid #93c5fd; border-bottom: none; font-size: .8rem; padding: 8px 4px; }

        .tdm-sticky-col-1 { position: sticky; left: 0; z-index: 2; background: #ffffff; min-width: 40px; width: 40px; }
        .tdm-sticky-col-2 { position: sticky; left: 40px; z-index: 2; background: #ffffff; min-width: 132px; width: 132px; text-align: left !important; padding: 6px 10px !important; }
        .tdm-sticky-col-3 { position: sticky; left: 172px; z-index: 2; background: #ffffff; min-width: 48px; width: 48px; border-right: 2px solid #cbd5e1 !important; }
        .tdm-table thead th.tdm-sticky-col-1,
        .tdm-table thead th.tdm-sticky-col-2,
        .tdm-table thead th.tdm-sticky-col-3 { background: #f1f5f9; z-index: 4; border-bottom: 2px solid #94a3b8; text-align: center !important; text-transform: uppercase; }
        .tdm-table tfoot td.tdm-sticky-footer { position: sticky; left: 0; z-index: 3; background: #dbeafe !important; border-right: 2px solid #93c5fd !important; text-align: right; padding-right: 12px; }

        .tdm-sticky-right { position: sticky; right: 0; z-index: 2; background: #f8fafc; border-left: 2px solid #cbd5e1 !important; min-width: 68px; width: 68px; font-weight: 900; color: #0f172a; }
        .tdm-table thead th.tdm-sticky-right { background: #e2e8f0; z-index: 4; border-bottom: 2px solid #94a3b8; text-transform: uppercase; }
        .tdm-table tfoot td.tdm-sticky-right { background: #bfdbfe !important; color: #1e3a8a; border-left: 2px solid #60a5fa !important; font-size: .88rem; }

        .tdm-exam-name { font-weight: 800; color: #0f172a; font-size: .77rem; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 118px; }
        .tdm-exam-date { font-size: .7rem; font-weight: 600; color: #64748b; margin-top: 2px; white-space: nowrap; }

        .tdm-count-pill { display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 22px; padding: 0 5px; border-radius: 50px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; font-weight: 800; font-size: .76rem; cursor: default; }
        .tdm-count-pill.tdm-manual { background: #eff6ff; color: #1d4ed8; border-color: #93c5fd; }
        .tdm-dash { color: #94a3b8; font-weight: 600; }
        .tdm-empty { padding: 38px 20px; text-align: center; color: #64748b; background: #f8fafc; border-radius: 14px; border: 1.5px dashed #cbd5e1; }

        /* Interactive Edit Mode Cells */
        .tdm-table td.tdm-edit-cell { padding: 4px 2px !important; background: #ffffff; }
        .tdm-table td.tdm-cell-modified { background: #fef9c3 !important; box-shadow: inset 0 0 0 1.5px #f59e0b; }
        .tdm-duty-input {
            width: 34px;
            height: 26px;
            border: 1.5px solid #cbd5e1;
            border-radius: 6px;
            text-align: center;
            font-weight: 800;
            font-size: .76rem;
            color: #0f172a;
            background: #f8fafc;
            outline: none;
            padding: 0 2px;
            transition: all .15s ease;
            -moz-appearance: textfield;
        }
        .tdm-duty-input::-webkit-outer-spin-button,
        .tdm-duty-input::-webkit-inner-spin-button {
            -webkit-appearance: none;
            margin: 0;
        }
        .tdm-duty-input:focus {
            border-color: #2563eb;
            background: #ffffff;
            box-shadow: 0 0 0 2px rgba(37,99,235,.18);
        }
        .tdm-table td.tdm-cell-modified .tdm-duty-input {
            border-color: #d97706;
            background: #fef08a;
            color: #92400e;
        }
        .tdm-edit-banner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 8px;
            background: #fefce8;
            border: 1.5px solid #fde047;
            color: #854d0e;
            padding: 8px 14px;
            border-radius: 12px;
            font-size: .78rem;
            font-weight: 700;
            margin-bottom: 12px;
        }

        @media (max-width: 768px) {
            .tdm-head { border-radius: 16px; }
            .tdm-field, .tdm-field.tdm-class-field { min-width: 100%; }
            .tdm-sticky-col-1, .tdm-sticky-col-2, .tdm-sticky-col-3, .tdm-sticky-right, .tdm-table tfoot td.tdm-sticky-footer { position: static; }
        }
        `;
        document.head.appendChild(st);
    }

    /* -----------------------------------------------------------------------
       SIDEBAR INJECTION (Under #te-submenu, fallback to #trust-exam-submenu-items)
    ----------------------------------------------------------------------- */
    function injectSidebar(attempts = 0) {
        if (document.getElementById("te-link-duty-matrix")) return;

        const teSubmenu = document.getElementById("te-submenu");
        if (teSubmenu) {
            const li = document.createElement("li");
            li.innerHTML = `
                <a class="trust-sub-link" id="te-link-duty-matrix" onclick="window.openTeacherDutyMatrix(this)">
                    <span class="trust-sub-indicator"></span>
                    <span>Teacher Duty Matrix Register</span>
                </a>`;
            teSubmenu.appendChild(li);
            return;
        }

        if (attempts < 25) {
            setTimeout(() => injectSidebar(attempts + 1), 250);
            return;
        }

        const fallbackMenu = document.getElementById("trust-exam-submenu-items");
        if (fallbackMenu) {
            const li = document.createElement("li");
            li.innerHTML = `
                <a class="trust-sub-link" id="te-link-duty-matrix" onclick="window.openTeacherDutyMatrix(this)">
                    <span class="trust-sub-indicator"></span>
                    <span>Teacher Duty Matrix Register</span>
                </a>`;
            fallbackMenu.appendChild(li);
        }
    }

    /* -----------------------------------------------------------------------
       BASE CLOUD FETCH (Runs once, cached in TDM_CACHE until manual Refresh)
    ----------------------------------------------------------------------- */
    async function loadBaseCloudData(forceRefresh = false) {
        if (TDM_CACHE.loaded && !forceRefresh) return;
        if (TDM_CACHE.loadingPromise && !forceRefresh) return TDM_CACHE.loadingPromise;

        TDM_CACHE.loadingPromise = (async () => {
            if (typeof window.waitForAdminLogin === "function") {
                try { await window.waitForAdminLogin(); } catch (_) {}
            }

            const [teacherResults, assignmentsRaw, subjectsMasterRaw, ssc27Raw, allExRaw, stdRaw, shallowObj, dutyOverridesRaw, allEtaRaw, allGroupOverridesRaw] = await Promise.all([
                Promise.all(TEACHER_PATHS.map(p => getJSON(p))),
                getJSON("teaching_assignments"),
                getJSON("subjects_master"),
                getJSON("cpscl_ssc27_exams"),
                getJSON("cpscl_exams"),
                getJSON("cpscl_students"),
                getJSON("cpscl_exam_marks.json?shallow=true"),
                getJSON("cpscl_duty_matrix_overrides"),
                getJSON("exam_teacher_assignments"),
                getJSON("cpscl_exam_group_overrides")
            ]);

            const teacherById = new Map();
            const teacherIdByMobile = new Map();
            teacherResults.forEach(raw => {
                asList(raw).forEach(t => {
                    if (!t || typeof t !== "object" || t.status === "Inactive") return;
                    const tid = teacherIdOf(t);
                    if (!tid) return;
                    const tname = teacherNameOf(t);
                    const mob = teacherMobileOf(t);
                    const existing = teacherById.get(tid) || {};
                    const mergedSubs = Array.from(new Set([
                        ...(Array.isArray(existing.primary_subjects) ? existing.primary_subjects : []),
                        ...(Array.isArray(t.primary_subjects) ? t.primary_subjects : [])
                    ]));
                    teacherById.set(tid, {
                        ...existing,
                        ...t,
                        id: tid,
                        name: tname !== "Teacher" ? tname : (existing.name || tname),
                        primary_subjects: mergedSubs.length ? mergedSubs : (t.primary_subjects || existing.primary_subjects || [])
                    });
                    if (mob) teacherIdByMobile.set(mob, tid);
                });
            });

            TDM_CACHE.teacherById = teacherById;
            TDM_CACHE.teacherIdByMobile = teacherIdByMobile;
            TDM_CACHE.allTeachers = Array.from(teacherById.values());
            TDM_CACHE.assignments = (assignmentsRaw && typeof assignmentsRaw === "object") ? assignmentsRaw : {};

            const smList = [];
            if (window.CPSCL_MASTER && Array.isArray(window.CPSCL_MASTER.SUBJECTS)) {
                window.CPSCL_MASTER.SUBJECTS.forEach(s => smList.push({ key: s.key, name: s.name, code: s.code, order: s.order || 99 }));
            }
            if (subjectsMasterRaw && typeof subjectsMasterRaw === "object") {
                Object.entries(subjectsMasterRaw).forEach(([k, v]) => {
                    if (v && v.name && !smList.some(x => norm(x.name) === norm(v.name))) {
                        smList.push({ key: k, name: v.name, code: v.code || v.name, order: v.order || 100 });
                    }
                });
            }
            TDM_CACHE.subjectsMaster = smList;

            const exMap = new Map();
            asList(allExRaw).forEach(ex => {
                if (!ex || typeof ex !== "object" || ex.deleted === true) return;
                const eid = String(ex.id || ex._fbKey || "").trim();
                if (!eid) return;
                exMap.set(eid, { ...ex, id: eid, _fromSsc27: false });
            });
            asList(ssc27Raw).forEach(ex => {
                if (!ex || typeof ex !== "object" || ex.deleted === true) return;
                const eid = String(ex.id || ex._fbKey || "").trim();
                if (!eid) return;
                const prev = exMap.get(eid) || {};
                exMap.set(eid, { ...prev, ...ex, id: eid, _fromSsc27: true });
            });
            TDM_CACHE.rawExams = Array.from(exMap.values());
            TDM_CACHE.rawStudents = asList(stdRaw);
            TDM_CACHE.shallowMarksKeys = (shallowObj && typeof shallowObj === "object") ? Object.keys(shallowObj) : [];

            const dutyOvMap = new Map();
            if (dutyOverridesRaw && typeof dutyOverridesRaw === "object") {
                Object.entries(dutyOverridesRaw).forEach(([exKey, exOverrides]) => {
                    if (exOverrides && typeof exOverrides === "object") dutyOvMap.set(exKey, exOverrides);
                });
            }
            TDM_CACHE.dutyOverridesByExamId = dutyOvMap;

            if (allEtaRaw && typeof allEtaRaw === "object") {
                Object.entries(allEtaRaw).forEach(([eid, edata]) => {
                    if (edata) TDM_CACHE.etaByExamId.set(eid, edata);
                });
            }
            if (allGroupOverridesRaw && typeof allGroupOverridesRaw === "object") {
                Object.entries(allGroupOverridesRaw).forEach(([eid, odata]) => {
                    if (odata) TDM_CACHE.overridesByExamId.set(eid, odata);
                });
            }

            const classMap = new Map();
            BASE_CLASSES.forEach(c => classMap.set(c.key, { ...c, examCount: 0 }));
            TDM_CACHE.rawStudents.forEach(st => {
                const info = studentClassInfo(st);
                if (info && !classMap.has(info.key)) classMap.set(info.key, { ...info, examCount: 0 });
            });
            TDM_CACHE.rawExams.forEach(ex => {
                const info = examClassInfo(ex);
                if (!info) return;
                if (!classMap.has(info.key)) classMap.set(info.key, { ...info, examCount: 0 });
                classMap.get(info.key).examCount += 1;
            });

            TDM_CACHE.classOptions = Array.from(classMap.values()).sort((a, b) => {
                if (a.order !== b.order) return a.order - b.order;
                return a.label.localeCompare(b.label);
            });

            if (!TDM_CACHE.selectedClassKey) {
                const sscClass = TDM_CACHE.classOptions.find(c => c.key === "class_10" && c.examCount > 0);
                const firstWithExams = TDM_CACHE.classOptions.find(c => c.examCount > 0);
                TDM_CACHE.selectedClassKey = (sscClass || firstWithExams || TDM_CACHE.classOptions[0] || { key: "class_10" }).key;
            }

            TDM_CACHE.loaded = true;
            TDM_CACHE.fetchedAt = new Date();
        })();

        try {
            await TDM_CACHE.loadingPromise;
        } finally {
            TDM_CACHE.loadingPromise = null;
        }
    }

    /* -----------------------------------------------------------------------
       TEACHER, SUBJECT & GROUP RESOLUTION HELPERS
    ----------------------------------------------------------------------- */
    function resolveCanonicalTeacher(rawIdInput, rawNameInput) {
        const rawId = String(rawIdInput || "").trim();
        const rawName = String(rawNameInput || "").trim();

        let resolvedId = rawId;
        if (resolvedId && !TDM_CACHE.teacherById.has(resolvedId) && TDM_CACHE.teacherIdByMobile.has(resolvedId)) {
            resolvedId = TDM_CACHE.teacherIdByMobile.get(resolvedId);
        }

        if (resolvedId && TDM_CACHE.teacherById.has(resolvedId)) {
            const t = TDM_CACHE.teacherById.get(resolvedId);
            return { key: resolvedId, id: resolvedId, name: t.name };
        }

        if (rawName) {
            const nameMatch = TDM_CACHE.allTeachers.find(t => norm(t.name) === norm(rawName));
            if (nameMatch) {
                return { key: nameMatch.id, id: nameMatch.id, name: nameMatch.name };
            }
        }

        const fallbackKey = resolvedId || `NAME_${norm(rawName) || "UNASSIGNED"}`;
        return {
            key: fallbackKey,
            id: resolvedId || "N/A",
            name: rawName || resolvedId || "Unassigned"
        };
    }

    function teacherProfileHasSubject(t, subjectName) {
        if (!t) return false;
        const fields = [t.primary_subjects, t.primary_subject, t.subjects, t.subject];
        for (const val of fields) {
            if (!val) continue;
            if (Array.isArray(val)) {
                if (val.some(item => subjectMatchesAlias(item, subjectName))) return true;
            } else if (typeof val === "string") {
                const parts = val.split(",").map(p => p.trim()).filter(Boolean);
                if (parts.some(p => subjectMatchesAlias(p, subjectName))) return true;
            }
        }
        return false;
    }

    function isGroupDHumanitiesBranch(groupName) {
        const raw = String(groupName || "").trim();
        if (!raw) return false;
        const lower = raw.toLowerCase();
        return /\b(humanities|humanity|arts|hum)\b/i.test(lower)
            || norm(raw).includes("humanities");
    }

    function isGroupDBusinessBranch(groupName) {
        const raw = String(groupName || "").trim();
        if (!raw) return false;
        const lower = raw.toLowerCase();
        return /\b(business\s*studies|business|commerce|b\.?\s*studies|bus|com)\b/i.test(lower)
            || norm(raw).includes("business");
    }

    /**
     * Returns true when a group/section label belongs to Group D
     * (either Humanities, Business Studies, or combined Group D).
     */
    function isGroupDBranch(groupName) {
        const raw = String(groupName || "").trim();
        if (!raw) return false;
        if (isGroupDHumanitiesBranch(raw) || isGroupDBusinessBranch(raw)) return true;
        const lower = raw.toLowerCase();
        const n = norm(raw);
        return /(?:^|[\s_-])group[\s_-]*d(?:$|[\s_(-])/i.test(lower)
            || /^d\s*\(/i.test(lower)
            || n === "groupd"
            || n.startsWith("groupd");
    }

    function findTeacherByCanonicalName(targetName) {
        const targetNorm = norm(targetName);
        const hit = TDM_CACHE.allTeachers.find(t => norm(t.name) === targetNorm)
            || TDM_CACHE.allTeachers.find(t => norm(t.name).includes(targetNorm));
        if (hit) return { key: hit.id, id: hit.id, name: hit.name };
        return resolveCanonicalTeacher("", targetName);
    }

    /**
     * Maps any legacy REL / Religion duty to IME or HME under the authoritative teacher.
     */
    function resolveLegacyReligionDuty(subjectName, groupName, tId, tName) {
        const grp = String(groupName || "").trim();
        const grpLower = grp.toLowerCase();
        const grpNorm = norm(grp);
        const resolvedInputTeacher = (tId || tName) ? resolveCanonicalTeacher(tId, tName) : null;
        const tNorm = norm(resolvedInputTeacher ? resolvedInputTeacher.name : tName);

        // c. Hindu candidates or Anil Chandra Barman -> HME under Anil Chandra Barman
        if (tNorm.includes("anil") || /hindu|hme/i.test(grpLower)) {
            return {
                subject: "Hindu Religion & Moral Education",
                tInfo: findTeacherByCanonicalName("Anil Chandra Barman")
            };
        }

        // b. Humanities / Business Studies (Group D) or Al Motashim Billha -> IME under Al Motashim Billha
        if (tNorm.includes("motashim") || isGroupDBranch(grp)) {
            return {
                subject: "Islam & Moral Education",
                tInfo: findTeacherByCanonicalName("Al Motashim Billha")
            };
        }

        // a. Science groups (Group A, B, C) or Md. Nazmul Huda -> IME under Md. Nazmul Huda
        if (tNorm.includes("nazmul") || /\bgroup\s*[abc]\b|science/i.test(grpLower) || /group[abc]/.test(grpNorm)) {
            return {
                subject: "Islam & Moral Education",
                tInfo: findTeacherByCanonicalName("Md. Nazmul Huda")
            };
        }

        return {
            subject: "Islam & Moral Education",
            tInfo: (resolvedInputTeacher && resolvedInputTeacher.key !== "NAME_UNASSIGNED")
                ? resolvedInputTeacher
                : findTeacherByCanonicalName("Md. Nazmul Huda")
        };
    }

    /**
     * Maps a duty's group/section string to its canonical institutional section key
     * so Science A, B, C remain 3 distinct duties while Group D (Humanities +
     * Business Studies) merges into a single combined Group D section ("group_d").
     */
    function getDutySectionKey(groupName) {
        if (isGroupDBranch(groupName)) return "group_d";
        const raw = String(groupName || "").trim();
        const lower = raw.toLowerCase();
        if (/(?:^|[\s_-])group[\s_-]*a(?:$|[\s_(-])/i.test(lower) || /^a\s*\(/i.test(lower) || /\bscience\s*a\b/i.test(lower)) {
            return "group_a";
        }
        if (/(?:^|[\s_-])group[\s_-]*b(?:$|[\s_(-])/i.test(lower) || /^b\s*\(/i.test(lower) || /\bscience\s*b\b/i.test(lower)) {
            return "group_b";
        }
        if (/(?:^|[\s_-])group[\s_-]*c(?:$|[\s_(-])/i.test(lower) || /^c\s*\(/i.test(lower) || /\bscience\s*c\b/i.test(lower)) {
            return "group_c";
        }
        return norm(raw) || (raw ? raw.toLowerCase() : "allgroups");
    }

    function groupFuzzyMatch(recGroup, slotGroup) {
        const rawRec = String(recGroup || "").trim();
        const rawSlot = String(slotGroup || "").trim();
        const rg = norm(rawRec);
        const sg = norm(rawSlot);
        if (!rawRec || rg === "all" || rg === "allgroups" || !rawSlot || sg === "all" || sg === "allgroups") return true;
        if (rg && sg && rg === sg) return true;

        const shortG = (raw, n) => {
            const hasHum = isGroupDHumanitiesBranch(raw);
            const hasBus = isGroupDBusinessBranch(raw);
            if (hasHum && hasBus) return "groupdcombined";
            if (hasHum) return "groupdhumanities";
            if (hasBus) return "groupdbusiness";
            if (isGroupDBranch(raw)) return "groupdcombined";
            const m = n.match(/group([a-c])/);
            return m ? `group${m[1]}` : (n || raw.toLowerCase());
        };
        const rShort = shortG(rawRec, rg);
        const sShort = shortG(rawSlot, sg);
        if (rShort === "groupdcombined" && sShort.startsWith("groupd")) return true;
        if (sShort === "groupdcombined" && rShort.startsWith("groupd")) return true;
        return rShort === sShort;
    }

    function resolveTeachersForFallbackDuty(subjectName, groupName) {
        const matched = [];
        const seen = new Set();

        const pushTeacher = (tId, tName) => {
            const info = resolveCanonicalTeacher(tId, tName);
            if (!seen.has(info.key)) {
                seen.add(info.key);
                matched.push(info);
            }
        };

        // Tier 1: teaching_assignments matching both subject & group
        Object.values(TDM_CACHE.assignments).forEach(rec => {
            if (!rec || typeof rec !== "object") return;
            const recSub = rec.subject || rec.subjectName || "";
            if (!subjectMatchesAlias(recSub, subjectName)) return;
            if (!groupFuzzyMatch(rec.group || rec.groupName || "", groupName)) return;
            pushTeacher(rec.teacherId || rec.empId || rec.teacher_id || rec.emp_id || rec.id, rec.teacherName || rec.name || rec.teacher_name);
        });

        // Track-aware authoritative teacher fallback for IME / HME before cross-group fallback
        if (matched.length === 0) {
            const subKey = canonicalSubjectKey(subjectName);
            if (subKey === "hme") {
                const anil = findTeacherByCanonicalName("Anil Chandra Barman");
                if (anil) matched.push(anil);
            } else if (subKey === "ime") {
                const mapped = resolveLegacyReligionDuty("Religion", groupName, "", "");
                if (mapped && mapped.tInfo && mapped.tInfo.key !== "NAME_UNASSIGNED") {
                    matched.push(mapped.tInfo);
                }
            }
        }

        // Tier 2: teaching_assignments matching subject (any group)
        if (matched.length === 0) {
            Object.values(TDM_CACHE.assignments).forEach(rec => {
                if (!rec || typeof rec !== "object") return;
                const recSub = rec.subject || rec.subjectName || "";
                if (!subjectMatchesAlias(recSub, subjectName)) return;
                pushTeacher(rec.teacherId || rec.empId || rec.teacher_id || rec.emp_id || rec.id, rec.teacherName || rec.name || rec.teacher_name);
            });
        }

        // Tier 3: Teacher directory primary_subjects
        if (matched.length === 0) {
            TDM_CACHE.allTeachers.forEach(t => {
                if (teacherProfileHasSubject(t, subjectName)) {
                    pushTeacher(t.id, t.name);
                }
            });
        }

        if (matched.length === 0) {
            matched.push({ key: "NAME_UNASSIGNED", id: "N/A", name: "Unassigned" });
        }

        // Prefer single authoritative teacher per fallback slot to avoid inflating counts
        return [matched[0]];
    }

    async function getSubjectMarks(examId, subjectName) {
        const cleanSub = cleanSubjectRaw(subjectName);
        const underKey = cleanSub.replace(/\s+/g, "_");
        const subCanon = canonicalSubjectKey(subjectName);
        const cacheKey = `${examId}__${subCanon || cleanSub}`;
        if (TDM_CACHE.marksByNodeKey.has(cacheKey)) {
            return TDM_CACHE.marksByNodeKey.get(cacheKey);
        }

        const candidateKeys = [];
        const exactClean = `${examId}_${cleanSub}`;
        const exactUnder = `${examId}_${underKey}`;
        const shallow = TDM_CACHE.shallowMarksKeys;

        if (shallow.length > 0) {
            if (shallow.includes(exactClean)) candidateKeys.push(exactClean);
            if (underKey !== cleanSub && shallow.includes(exactUnder)) candidateKeys.push(exactUnder);

            // Alias / fuzzy match across all marks keys for this examId
            const prefix = `${examId}_`;
            shallow.forEach(k => {
                if (!k.startsWith(prefix)) return;
                if (candidateKeys.includes(k)) return;
                const suffix = k.slice(prefix.length);
                if (subjectMatchesAlias(suffix, subjectName)) {
                    candidateKeys.push(k);
                }
            });

            // Include legacy Religion/REL/Reli marks nodes after explicit IME/HME nodes
            if (subCanon === "ime" || subCanon === "hme") {
                shallow.forEach(k => {
                    if (!k.startsWith(prefix) || candidateKeys.includes(k)) return;
                    const suffix = k.slice(prefix.length);
                    if (isLegacyReligionSubject(suffix)) {
                        candidateKeys.push(k);
                    }
                });
            }
        } else {
            candidateKeys.push(exactClean);
            if (underKey !== cleanSub) candidateKeys.push(exactUnder);
        }

        const merged = {};
        if (candidateKeys.length > 0) {
            const fetched = await Promise.all(
                candidateKeys.map(k => getJSON(`cpscl_exam_marks/${encodeURIComponent(k)}.json`))
            );
            for (let i = fetched.length - 1; i >= 0; i--) {
                const obj = fetched[i];
                if (obj && typeof obj === "object") {
                    Object.keys(obj).forEach(sid => {
                        const cleanSid = String(sid).trim();
                        if (cleanSid) merged[cleanSid] = obj[sid];
                    });
                }
            }
        }

        TDM_CACHE.marksByNodeKey.set(cacheKey, merged);
        return merged;
    }

    function buildGroupCandidates(dutyGroup, subjectName, overrides, classStudents, examGroups) {
        const gTrim = String(dutyGroup || "").trim();
        const gNorm = norm(gTrim);
        const subKey = canonicalSubjectKey(subjectName);

        let usedOverrides = false;
        let candidates = [];

        if (gTrim && gNorm !== "allgroups" && gNorm !== "all" && overrides && typeof overrides === "object") {
            const ovIds = Object.keys(overrides).filter(sId => {
                const val = overrides[sId];
                if (typeof val !== "string") return false;
                return groupFuzzyMatch(val, gTrim);
            });
            if (ovIds.length > 0) {
                usedOverrides = true;
                const ovSet = new Set(ovIds);
                candidates = classStudents.filter(s => ovSet.has(studentIdOf(s)));
                // If student records are missing from cpscl_students, synthesize ID stubs
                if (candidates.length === 0) {
                    candidates = ovIds.map(id => ({ student_id: id }));
                }
            }
        }

        let trackGroupCount = 1;
        if (!usedOverrides) {
            const gLower = gTrim.toLowerCase();
            const isHum = isGroupDHumanitiesBranch(gTrim);
            const isBus = isGroupDBusinessBranch(gTrim);
            const isCombinedD = (isHum && isBus) || (!isHum && !isBus && isGroupDBranch(gTrim));
            const studentSec = s => String(s.section_batch || s.section || s.group || s.department || "").toLowerCase();

            if (gLower.includes("science")) {
                candidates = classStudents.filter(s => {
                    const sec = studentSec(s);
                    return sec.includes("sci")
                        || (!sec.includes("hum") && !sec.includes("arts") && !sec.includes("bus") && !sec.includes("com"));
                });
                const sciGroups = (examGroups || []).filter(g => /science/i.test(String(g.name || g)));
                trackGroupCount = Math.max(1, sciGroups.length || 3);
            } else if (isCombinedD) {
                candidates = classStudents.filter(s => {
                    const sec = studentSec(s);
                    return isGroupDBranch(sec) || sec.includes("hum") || sec.includes("arts") || sec.includes("bus") || sec.includes("com");
                });
                trackGroupCount = 1;
            } else if (isHum) {
                candidates = classStudents.filter(s => {
                    const sec = studentSec(s);
                    return sec.includes("hum") || sec.includes("arts");
                });
                const humGroups = (examGroups || []).filter(g => isGroupDHumanitiesBranch(String(g.name || g)));
                trackGroupCount = Math.max(1, humGroups.length || 1);
            } else if (isBus) {
                candidates = classStudents.filter(s => {
                    const sec = studentSec(s);
                    return sec.includes("bus") || sec.includes("com");
                });
                const busGroups = (examGroups || []).filter(g => isGroupDBusinessBranch(String(g.name || g)));
                trackGroupCount = Math.max(1, busGroups.length || 1);
            } else {
                candidates = classStudents.slice();
                if (/group\s*[a-d]/i.test(gLower) && Array.isArray(examGroups) && examGroups.length > 1) {
                    trackGroupCount = examGroups.length;
                }
            }
        }

        // Religion audience filtering (IME = Islam, HME = Hinduism)
        if (subKey === "ime") {
            candidates = candidates.filter(s => {
                const r = norm(s.religion);
                return !r || (r !== "hinduism" && r !== "hindu" && r !== "christian" && r !== "christianity" && r !== "buddhist" && r !== "buddhism");
            });
        } else if (subKey === "hme") {
            candidates = candidates.filter(s => {
                const r = norm(s.religion);
                return r === "hinduism" || r === "hindu";
            });
        }

        const ids = candidates.map(studentIdOf).filter(Boolean);
        const expectedSize = usedOverrides
            ? ids.length
            : Math.max(1, Math.round(ids.length / trackGroupCount));

        return { ids, usedOverrides, expectedSize };
    }

    /* -----------------------------------------------------------------------
       PER-CLASS MATRIX BUILDER (Cached per classKey in TDM_CACHE)
    ----------------------------------------------------------------------- */
    async function buildClassMatrix(classKey, onProgress = null) {
        if (TDM_CACHE.classMatrixCache.has(classKey)) {
            return TDM_CACHE.classMatrixCache.get(classKey);
        }

        const classExams = TDM_CACHE.rawExams.filter(ex => {
            const info = examClassInfo(ex);
            return info && info.key === classKey;
        });

        const classStudents = TDM_CACHE.rawStudents.filter(st => {
            const info = studentClassInfo(st);
            return info && info.key === classKey;
        });

        // Pre-fetch exam_teacher_assignments and overrides only for exams not yet in TDM_CACHE
        const missingEta = classExams.filter(ex => !TDM_CACHE.etaByExamId.has(ex.id));
        const missingOv = classExams.filter(ex => !TDM_CACHE.overridesByExamId.has(ex.id));

        if (missingEta.length > 0 || missingOv.length > 0) {
            await Promise.all([
                Promise.all(missingEta.map(async ex => {
                    const data = await getJSON(`exam_teacher_assignments/${encodeURIComponent(ex.id)}.json`);
                    TDM_CACHE.etaByExamId.set(ex.id, data || null);
                })),
                Promise.all(missingOv.map(async ex => {
                    const data = await getJSON(`cpscl_exam_group_overrides/${encodeURIComponent(ex.id)}.json`);
                    TDM_CACHE.overridesByExamId.set(ex.id, (data && typeof data === "object") ? data : {});
                }))
            ]);
        }

        const teacherGroupMap = new Map(); // teacherKey -> { key, id, name, columnsMap: Map }
        const rows = [];

        function getColumnMeta(tInfo, rawSubjectName) {
            let effectiveSubject = rawSubjectName;
            let effectiveTeacher = tInfo;
            if (isLegacyReligionSubject(effectiveSubject)) {
                const mapped = resolveLegacyReligionDuty(effectiveSubject, "All Groups", tInfo.id, tInfo.name);
                effectiveSubject = mapped.subject;
                effectiveTeacher = mapped.tInfo;
            }
            const subCanonKey = canonicalSubjectKey(effectiveSubject) || norm(effectiveSubject) || "sub";
            const subDisplayName = canonicalSubjectName(effectiveSubject) || effectiveSubject;
            const subCode = getSubjectCode3(subDisplayName);
            const colKey = `${effectiveTeacher.key}__${subCanonKey}`;
            return {
                colKey,
                tInfo: effectiveTeacher,
                subCanonKey,
                subDisplayName,
                subCode
            };
        }

        function ensureColumn(tInfo, rawSubjectName) {
            const meta = getColumnMeta(tInfo, rawSubjectName);
            const { colKey, tInfo: effTInfo, subCanonKey, subDisplayName, subCode } = meta;

            if (!teacherGroupMap.has(effTInfo.key)) {
                teacherGroupMap.set(effTInfo.key, {
                    key: effTInfo.key,
                    id: effTInfo.id,
                    name: effTInfo.name,
                    columnsMap: new Map()
                });
            }
            const tg = teacherGroupMap.get(effTInfo.key);
            if (!tg.columnsMap.has(colKey)) {
                const masterMatch = TDM_CACHE.subjectsMaster.find(m =>
                    m.key === subCanonKey || norm(m.name) === norm(subDisplayName)
                );
                tg.columnsMap.set(colKey, {
                    colKey,
                    teacherKey: effTInfo.key,
                    teacherId: effTInfo.id,
                    teacherName: effTInfo.name,
                    subjectKey: subCanonKey,
                    subjectName: subDisplayName,
                    subjectCode: subCode,
                    subjectOrder: masterMatch ? (masterMatch.order || 99) : 999
                });
            }
            return tg.columnsMap.get(colKey);
        }

        let examIndex = 0;
        for (const exam of classExams) {
            examIndex++;
            if (typeof onProgress === 'function') { onProgress(examIndex, classExams.length, exam.name || exam.id); }
            const examId = exam.id;
            const rawDate = exam.date || exam.exam_date || exam.createdAt || "";
            const isoDate = formatIsoDate(rawDate);
            const etaData = TDM_CACHE.etaByExamId.get(examId);
            const overrides = TDM_CACHE.overridesByExamId.get(examId) || {};

            const duties = [];
            const seenDutySig = new Set();
            const coveredSubGroupKeys = new Set();

            const addDuty = (subject, group, tId, tName) => {
                let subTrim = String(subject || "").trim();
                const grpTrim = String(group || "All Groups").trim();
                if (!subTrim) return;

                let tInfo;
                if (isLegacyReligionSubject(subTrim)) {
                    const mapped = resolveLegacyReligionDuty(subTrim, grpTrim, tId, tName);
                    subTrim = mapped.subject;
                    tInfo = mapped.tInfo;
                } else {
                    tInfo = resolveCanonicalTeacher(tId, tName);
                }

                const grpSig = norm(grpTrim) || grpTrim.toLowerCase();
                const sig = `${canonicalSubjectKey(subTrim)}__${grpSig}__${tInfo.key}`;
                if (seenDutySig.has(sig)) return;
                seenDutySig.add(sig);
                coveredSubGroupKeys.add(`${canonicalSubjectKey(subTrim)}__${grpSig}`);
                duties.push({ subject: subTrim, group: grpTrim, tInfo });
            };

            // 1. Primary source: exam_teacher_assignments/{examId}
            if (etaData && typeof etaData === "object") {
                const rawList = (etaData.subjects && typeof etaData.subjects === "object")
                    ? Object.values(etaData.subjects)
                    : Object.values(etaData);
                rawList.forEach(item => {
                    if (!item || typeof item !== "object") return;
                    const sub = item.subject || item.subjectName || item.name || "";
                    const grp = item.group || item.groupName || item.track || "All Groups";
                    const tId = item.teacherId || item.teacher_id || item.emp_id || item.empId || "";
                    const tName = item.teacherName || item.teacher_name || "";
                    if (sub && (tId || tName)) addDuty(sub, grp, tId, tName);
                });
            }

            // 2. Secondary source: exam.routine
            if (duties.length === 0 && Array.isArray(exam.routine)) {
                exam.routine.forEach(item => {
                    if (!item || typeof item !== "object") return;
                    const sub = item.subject || item.subjectName || "";
                    const grp = item.group || item.groupName || "All Groups";
                    const tId = item.teacherId || item.teacher_id || item.emp_id || item.empId || "";
                    const tName = item.teacherName || item.teacher_name || "";
                    if (sub && (tId || tName)) addDuty(sub, grp, tId, tName);
                });
            }

            // 3. Fallback for legacy exams (e.g., Daily Tests 1-7 without exam_teacher_assignments or routine):
            //    Reconstruct from exam.subjects AND any matching cpscl_exam_marks shallow keys!
            const rawSubjectCandidates = [];
            if (exam.subjects && typeof exam.subjects === "object") {
                const list = Array.isArray(exam.subjects) ? exam.subjects : Object.keys(exam.subjects);
                list.forEach(s => { if (s) rawSubjectCandidates.push(String(s).trim()); });
            }
            const prefix = `${examId}_`;
            TDM_CACHE.shallowMarksKeys.forEach(mk => {
                if (mk.startsWith(prefix)) {
                    const suffix = mk.slice(prefix.length).replace(/_/g, " ").trim();
                    if (suffix && !rawSubjectCandidates.some(x => subjectMatchesAlias(x, suffix))) {
                        rawSubjectCandidates.push(suffix);
                    }
                }
            });

            // Determine exam groups for fallback resolution
            let fallbackGroups = [];
            if (Array.isArray(exam.groups) && exam.groups.length > 0) {
                fallbackGroups = exam.groups.map(g => (typeof g === "object" ? (g.name || g.label || "") : String(g || ""))).filter(Boolean);
            }
            if (fallbackGroups.length === 0) {
                const ovGroups = Array.from(new Set(Object.values(overrides).filter(v => typeof v === "string" && v.trim())));
                if (ovGroups.length > 0) {
                    fallbackGroups = ovGroups;
                } else if (classKey === "class_10") {
                    fallbackGroups = DEFAULT_SSC27_GROUPS.slice();
                } else if (classKey === "class_8") {
                    fallbackGroups = ["Group A", "Group B"];
                } else {
                    fallbackGroups = ["All Groups"];
                }
            }

            if (duties.length === 0 && rawSubjectCandidates.length > 0) {
                rawSubjectCandidates.forEach(rawSub => {
                    fallbackGroups.forEach(grp => {
                        let expandedSubs = [rawSub];
                        if (isLegacyReligionSubject(rawSub)) {
                            expandedSubs = ["Islam & Moral Education", "Hindu Religion & Moral Education"];
                        } else if (window.CPSCL_MASTER && typeof window.CPSCL_MASTER.isLegacyCombined === "function" && window.CPSCL_MASTER.isLegacyCombined(rawSub)) {
                            const resolvedKeys = window.CPSCL_MASTER.resolveLegacy(rawSub, grp);
                            if (resolvedKeys && resolvedKeys.length > 0) {
                                expandedSubs = resolvedKeys.map(k => canonicalSubjectName(k) || k);
                            }
                        }

                        expandedSubs.forEach(sub => {
                            if (!isSubjectAllowedForGroup(sub, grp)) return;
                            const teachersForSlot = resolveTeachersForFallbackDuty(sub, grp);
                            teachersForSlot.forEach(tInfo => addDuty(sub, grp, tInfo.id, tInfo.name));
                        });
                    });
                });
            } else if (duties.length > 0) {
                // Ensure any subject that has marks in cpscl_exam_marks for this exam is not orphaned
                for (const mk of TDM_CACHE.shallowMarksKeys) {
                    if (!mk.startsWith(prefix)) continue;
                    const suffix = mk.slice(prefix.length).replace(/_/g, " ").trim();
                    if (!suffix) continue;

                    if (isLegacyReligionSubject(suffix)) {
                        const hasIme = duties.some(d => canonicalSubjectKey(d.subject) === "ime");
                        const hasHme = duties.some(d => canonicalSubjectKey(d.subject) === "hme");
                        if (!hasIme) {
                            fallbackGroups.forEach(grp => {
                                const teachersForSlot = resolveTeachersForFallbackDuty("Islam & Moral Education", grp);
                                teachersForSlot.forEach(tInfo => addDuty("Islam & Moral Education", grp, tInfo.id, tInfo.name));
                            });
                        }
                        if (!hasHme) {
                            const hmeMarks = (await getSubjectMarks(examId, "Hindu Religion & Moral Education")) || {};
                            const hinduIds = classStudents
                                .filter(s => {
                                    const r = norm(s.religion);
                                    return r === "hinduism" || r === "hindu";
                                })
                                .map(studentIdOf)
                                .filter(Boolean);
                            const hasHinduMarks = hinduIds.some(sId => isMarkSubmitted(hmeMarks ? hmeMarks[sId] : null));
                            if (hasHinduMarks) {
                                const anil = findTeacherByCanonicalName("Anil Chandra Barman");
                                if (anil && anil.id) {
                                    addDuty("Hindu Religion & Moral Education", "All Groups", anil.id, anil.name);
                                }
                            }
                        }
                        continue;
                    }

                    const alreadyCovered = duties.some(d => subjectMatchesAlias(d.subject, suffix));
                    if (!alreadyCovered) {
                        fallbackGroups.forEach(grp => {
                            if (!isSubjectAllowedForGroup(suffix, grp)) return;
                            const teachersForSlot = resolveTeachersForFallbackDuty(suffix, grp);
                            teachersForSlot.forEach(tInfo => addDuty(suffix, grp, tInfo.id, tInfo.name));
                        });
                    }
                }
            }

            // Build row object (do NOT silently drop exams that have subjects or marks)
            if (duties.length === 0 && rawSubjectCandidates.length === 0) {
                continue;
            }

            const rowObj = {
                examId,
                examName: exam.name || examId,
                seqNum: extractExamSeqNumber(exam.name),
                createdAt: exam.createdAt || "",
                isoDate,
                displayDate: isoDate ? formatDisplayDate(isoDate) : (rawDate || "N/A"),
                day: isoDate ? formatDayShort(isoDate) : "—",
                cellsByColKey: new Map() // colKey -> { dutyCount, marksSum, details: [] }
            };

            // Evaluate each duty slot, then aggregate per (teacher, subject) column.
            // Science Groups A, B, C count 1 each; Group D (Humanities + Business Studies)
            // is a single combined section and is capped/deduplicated at 1 duty per exam.
            const evaluatedSlots = await Promise.all(duties.map(async duty => {
                const colMeta = getColumnMeta(duty.tInfo, duty.subject);
                const marksObj = (await getSubjectMarks(examId, duty.subject)) || {};

                const { ids: groupStudentIds, usedOverrides, expectedSize } = buildGroupCandidates(
                    duty.group,
                    duty.subject,
                    overrides,
                    classStudents,
                    exam.groups
                );

                let marksSubmitted = 0;
                if (groupStudentIds.length > 0) {
                    groupStudentIds.forEach(sId => {
                        if (isMarkSubmitted(marksObj ? marksObj[sId] : null)) marksSubmitted++;
                    });
                } else if (classStudents.length === 0 && marksObj && typeof marksObj === "object") {
                    // Fallback when cpscl_students has no rows for this class yet
                    Object.values(marksObj).forEach(rec => {
                        if (isMarkSubmitted(rec)) marksSubmitted++;
                    });
                }

                let isEvaluated = false;
                if (marksSubmitted > 0) {
                    if (isElectiveSubject(duty.subject)) {
                        isEvaluated = marksSubmitted >= 1;
                    } else if (usedOverrides || groupStudentIds.length === 0) {
                        const denom = Math.max(1, groupStudentIds.length || marksSubmitted);
                        isEvaluated = (marksSubmitted / denom) > 0.50 || (groupStudentIds.length > 0 && groupStudentIds.length <= 4);
                    } else if (groupStudentIds.length > 0 && groupStudentIds.length <= 4) {
                        isEvaluated = (marksSubmitted / groupStudentIds.length) > 0.50 || marksSubmitted >= 1;
                    } else {
                        // Legacy exam without per-group overrides: compare against expected group size
                        const threshold = Math.max(3, Math.ceil(expectedSize * 0.40));
                        isEvaluated = marksSubmitted >= threshold;
                    }
                }

                return { colMeta, duty, marksSubmitted, isEvaluated };
            }));

            const countedSectionsByColKey = new Map(); // colKey -> Set<sectionKey>
            evaluatedSlots.forEach(({ colMeta, duty, marksSubmitted, isEvaluated }) => {
                if (!isEvaluated) return;

                if (!rowObj.cellsByColKey.has(colMeta.colKey)) {
                    rowObj.cellsByColKey.set(colMeta.colKey, { dutyCount: 0, marksSum: 0, details: [] });
                }
                if (!countedSectionsByColKey.has(colMeta.colKey)) {
                    countedSectionsByColKey.set(colMeta.colKey, new Set());
                }

                const cell = rowObj.cellsByColKey.get(colMeta.colKey);
                const countedSections = countedSectionsByColKey.get(colMeta.colKey);
                const sectionKey = getDutySectionKey(duty.group);

                if (!countedSections.has(sectionKey)) {
                    countedSections.add(sectionKey);
                    cell.dutyCount += 1;
                    cell.details.push(`${duty.group}: ${marksSubmitted} marks`);
                } else {
                    const mergeLabel = sectionKey === "group_d"
                        ? "merged into Group D (1 duty)"
                        : "merged";
                    cell.details.push(`${duty.group}: ${marksSubmitted} marks (${mergeLabel})`);
                }
                cell.marksSum += marksSubmitted;
            });

            // Apply any admin manual duty overrides stored in cpscl_duty_matrix_overrides/{examId}
            const overrideColumnsToEnsure = [];
            const manualExamOv = TDM_CACHE.dutyOverridesByExamId.get(examId)
                || TDM_CACHE.dutyOverridesByExamId.get(cleanKey(examId));
            if (manualExamOv && typeof manualExamOv === "object") {
                Object.entries(manualExamOv).forEach(([safeColKey, ov]) => {
                    if (!ov || typeof ov !== "object" || ov.dutyCount === undefined || ov.dutyCount === null) return;
                    const countVal = Math.max(0, parseInt(ov.dutyCount, 10) || 0);
                    let targetColKey = ov.colKey || "";
                    const ovSubRaw = ov.subjectName || ov.subjectKey || "";
                    const isLegacyRelOv = isLegacyReligionSubject(ovSubRaw);

                    if (isLegacyRelOv) {
                        const mapped = resolveLegacyReligionDuty(ovSubRaw, ov.group || "All Groups", ov.teacherId, ov.teacherName);
                        const meta = getColumnMeta(mapped.tInfo, mapped.subject);
                        targetColKey = meta.colKey;
                        if (countVal > 0) {
                            overrideColumnsToEnsure.push({ tInfo: meta.tInfo, subjectName: meta.subDisplayName });
                        }
                    } else if (targetColKey && ov.teacherName && ov.subjectName && countVal > 0) {
                        const tInfo = resolveCanonicalTeacher(ov.teacherId, ov.teacherName);
                        const meta = getColumnMeta(tInfo, ov.subjectName);
                        targetColKey = meta.colKey;
                        overrideColumnsToEnsure.push({ tInfo: meta.tInfo, subjectName: meta.subDisplayName });
                    } else if (!targetColKey) {
                        const hitSlot = evaluatedSlots.find(s => cleanKey(s.colMeta.colKey) === safeColKey);
                        if (hitSlot) targetColKey = hitSlot.colMeta.colKey;
                        if (!targetColKey) {
                            for (const tg of teacherGroupMap.values()) {
                                for (const col of tg.columnsMap.values()) {
                                    if (cleanKey(col.colKey) === safeColKey) {
                                        targetColKey = col.colKey;
                                        break;
                                    }
                                }
                                if (targetColKey) break;
                            }
                        }
                    }

                    if (!targetColKey) return;
                    const existing = rowObj.cellsByColKey.get(targetColKey) || { dutyCount: 0, marksSum: 0, details: [] };
                    if (isLegacyRelOv) {
                        if (countVal === 0 && existing.dutyCount > 0) return;
                        existing.dutyCount = existing.isManualOverride
                            ? existing.dutyCount + countVal
                            : Math.max(existing.dutyCount, countVal);
                    } else {
                        existing.dutyCount = countVal;
                    }
                    existing.isManualOverride = true;
                    const note = `Manual Override: ${existing.dutyCount} duty(ies)`;
                    existing.details = existing.details.filter(d => !d.startsWith("Manual Override:"));
                    existing.details.push(note);
                    rowObj.cellsByColKey.set(targetColKey, existing);
                });
            }

            // Omit empty dummy exams with zero total duties
            let totalDailyDuties = 0;
            rowObj.cellsByColKey.forEach(cell => {
                totalDailyDuties += (cell && cell.dutyCount ? cell.dutyCount : 0);
            });
            rowObj.totalDailyDuties = totalDailyDuties;
            if (totalDailyDuties === 0) {
                continue;
            }

            // Register columns only for conducted exams with >0 total duties
            duties.forEach(duty => ensureColumn(duty.tInfo, duty.subject));
            overrideColumnsToEnsure.forEach(ovCol => ensureColumn(ovCol.tInfo, ovCol.subjectName));

            rows.push(rowObj);
        }

        // Sort teacher groups alphabetically and their subject columns cleanly
        const teacherGroups = Array.from(teacherGroupMap.values())
            .sort((a, b) => {
                const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
                return cmp !== 0 ? cmp : String(a.id).localeCompare(String(b.id));
            })
            .map(tg => {
                const columns = Array.from(tg.columnsMap.values()).sort((a, b) => {
                    if (a.subjectOrder !== b.subjectOrder) return a.subjectOrder - b.subjectOrder;
                    return a.subjectCode.localeCompare(b.subjectCode);
                });
                return {
                    key: tg.key,
                    id: tg.id,
                    name: tg.name,
                    columns
                };
            });

        const columns = teacherGroups.flatMap(tg => tg.columns);

        // Sort rows CHRONOLOGICALLY (oldest to newest: Test 1 -> Test 11)
        rows.sort((a, b) => {
            if (a.isoDate && b.isoDate && a.isoDate !== b.isoDate) {
                return a.isoDate.localeCompare(b.isoDate);
            }
            if (a.isoDate && !b.isoDate) return -1;
            if (!a.isoDate && b.isoDate) return 1;
            if (a.seqNum !== b.seqNum) return a.seqNum - b.seqNum;
            if (a.createdAt && b.createdAt && a.createdAt !== b.createdAt) {
                return String(a.createdAt).localeCompare(String(b.createdAt));
            }
            return String(a.examName).localeCompare(String(b.examName));
        });

        const result = { teacherGroups, columns, rows };
        TDM_CACHE.classMatrixCache.set(classKey, result);
        return result;
    }

    /* -----------------------------------------------------------------------
       VIEW RENDERER & FILTERING
    ----------------------------------------------------------------------- */
    function getSelectedClassLabel() {
        const hit = TDM_CACHE.classOptions.find(c => c.key === TDM_CACHE.selectedClassKey);
        return hit ? hit.label : "Selected Class";
    }

    function getSelectedClassLabel() {
        const key = TDM_CACHE.selectedClassKey || "class_10";
        const hit = (TDM_CACHE.classOptions || []).find(c => c.key === key)
                 || BASE_CLASSES.find(c => c.key === key);
        return hit ? hit.label : (key || "Selected Class");
    }

    window.tdmShowEngineReady = function () {
        const container = document.getElementById("tdm-matrix-container");
        const metricsEl = document.getElementById("tdm-metrics-bar");
        const badgeEl = document.getElementById("tdm-summary-badge");

        if (metricsEl) metricsEl.innerHTML = "";
        if (badgeEl) badgeEl.textContent = "Engine Ready";

        if (container) {
            container.innerHTML = `
            <div class="tdm-card" style="padding:56px 24px; text-align:center; color:#64748b; margin-top:14px;">
                <div style="width:62px; height:62px; border-radius:50%; background:#ecfdf5; color:#059669; display:inline-flex; align-items:center; justify-content:center; font-size:1.6rem; margin-bottom:14px; box-shadow:0 2px 8px rgba(5,150,105,0.15);">
                    <i class="fa-solid fa-sliders"></i>
                </div>
                <div style="font-weight:800; font-size:1.15rem; color:#0f172a; margin-bottom:6px;">Duty Matrix Query Engine Ready</div>
                <div style="font-size:.85rem; max-width:540px; margin:0 auto 20px;">
                    Select your target class above and click <strong>Generate Matrix</strong>. The system will evaluate records for this specific class with real-time progress.
                </div>
                <button type="button" class="tdm-btn" style="background:#059669; color:#ffffff; font-weight:800; border:none; padding:10px 28px; border-radius:50px; display:inline-flex; align-items:center; gap:8px; cursor:pointer; box-shadow:0 3px 10px rgba(5,150,105,0.25);" onclick="window.tdmGenerateMatrix(false)">
                    <i class="fa-solid fa-bolt"></i> Generate Matrix Now
                </button>
            </div>`;
        }
    };

    window.tdmGenerateMatrix = async function (forceRecompute = false) {
        const classSelect = document.getElementById("tdm-filter-class");
        const classKey = classSelect ? classSelect.value : (TDM_CACHE.selectedClassKey || "class_10");
        TDM_CACHE.selectedClassKey = classKey;

        if (forceRecompute) {
            TDM_CACHE.classMatrixCache.delete(classKey);
        }

        const container = document.getElementById("tdm-matrix-container");
        const metricsEl = document.getElementById("tdm-metrics-bar");
        const badgeEl = document.getElementById("tdm-summary-badge");

        if (metricsEl) metricsEl.innerHTML = "";
        if (badgeEl) badgeEl.textContent = "Analyzing Records...";

        if (container) {
            container.innerHTML = `
            <div class="tdm-card" style="padding:48px 24px; text-align:center; max-width:640px; margin:28px auto;">
                <div style="display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:12px;">
                    <i class="fa-solid fa-bolt fa-fade" style="font-size:1.5rem; color:#059669;"></i>
                    <h3 style="margin:0; font-size:1.15rem; font-weight:800; color:#0f172a;">Building Duty Matrix for ${esc(getSelectedClassLabel())}</h3>
                </div>
                <div style="font-size:.84rem; color:#64748b; margin-bottom:20px;">
                    Evaluating exams and duty records for this selected class.
                </div>

                <!-- Animated Progress Pill -->
                <div style="position:relative; width:100%; height:16px; background:#e2e8f0; border-radius:999px; overflow:hidden; box-shadow:inset 0 1px 3px rgba(0,0,0,0.08); margin-bottom:14px;">
                    <div id="tdm-progress-fill" style="width:5%; height:100%; background:linear-gradient(90deg, #059669, #10b981); border-radius:999px; transition:width 0.25s ease-out;"></div>
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; font-size:.82rem; font-weight:700; color:#334155; padding:0 4px;">
                    <span id="tdm-progress-label"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px; color:#059669;"></i> Initializing Cloud Bridge...</span>
                    <span id="tdm-progress-pct" style="color:#059669;">5%</span>
                </div>
            </div>`;
        }

        const updateProgress = (done, total, examName) => {
            const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));
            const fillEl = document.getElementById("tdm-progress-fill");
            const labelEl = document.getElementById("tdm-progress-label");
            const pctEl = document.getElementById("tdm-progress-pct");

            if (fillEl) fillEl.style.width = `${pct}%`;
            if (pctEl) pctEl.innerText = `${pct}%`;
            if (labelEl) {
                labelEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px; color:#059669;"></i> Evaluating Exam ${done} of ${total}: <span style="color:#0f172a; font-weight:800;">${esc(examName || "")}</span>`;
            }
        };

        try {
            await loadBaseCloudData();
            await buildClassMatrix(classKey, updateProgress);
            window.tdmApplyFilters();
        } catch (err) {
            console.error("[CPSCL][TDM] Generate Matrix Failed:", err);
            if (container) {
                container.innerHTML = `
                <div class="tdm-card" style="padding:40px 24px; text-align:center;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size:2rem; color:#ef4444; margin-bottom:12px;"></i>
                    <div style="font-weight:800; font-size:1.1rem; color:#0f172a;">Matrix Generation Interrupted</div>
                    <div style="font-size:0.85rem; color:#64748b; margin:8px auto 18px; max-width:500px;">
                        ${(err && err.message) ? err.message : "An error occurred while analyzing matrix records."}
                    </div>
                    <button type="button" class="tdm-btn refresh" style="background:#059669; color:#fff; border:none; padding:8px 22px; border-radius:50px; cursor:pointer; font-weight:700;" onclick="window.tdmGenerateMatrix(true)">
                        <i class="fa-solid fa-arrows-rotate"></i> Retry Generation
                    </button>
                </div>`;
            }
        }
    };

    function renderShell() {
        const view = document.getElementById("cpscl-tdm-main-view");
        if (!view) return;

        const classList = (TDM_CACHE.classOptions && TDM_CACHE.classOptions.length > 0)
            ? TDM_CACHE.classOptions
            : BASE_CLASSES;
        const selectedKey = TDM_CACHE.selectedClassKey || "class_10";

        const classOptionsHtml = classList.map(c =>
            `<option value="${esc(c.key)}" ${c.key === selectedKey ? "selected" : ""}>${esc(c.label)}${c.examCount ? ` (${c.examCount})` : ""}</option>`
        ).join("");

        const syncTimeStr = TDM_CACHE.fetchedAt
            ? TDM_CACHE.fetchedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "Just now";

        view.innerHTML = `
        <div class="tdm-wrap">
            <div class="tdm-head">
                <h1><i class="fa-solid fa-table-cells"></i> Teacher Evaluation &amp; Duty Matrix Register</h1>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span class="tdm-cache-pill" title="Cached in memory for instant tab switching">
                        <i class="fa-solid fa-bolt"></i> Memory Cached (${esc(syncTimeStr)})
                    </span>
                    <span class="tdm-badge" id="tdm-summary-badge">Cloud Synced</span>
                </div>
            </div>

            <div class="tdm-card">
                <div class="tdm-toolbar">
                    <div class="tdm-filter-group">
                        <div class="tdm-field tdm-class-field">
                            <label for="tdm-filter-class">Select Class</label>
                            <select id="tdm-filter-class" class="tdm-ctl" onchange="window.tdmOnClassChange(this.value)">
                                ${classOptionsHtml}
                            </select>
                        </div>
                        <div class="tdm-field" style="min-width:auto;">
                            <label style="visibility:hidden;">Generate</label>
                            <button type="button" class="tdm-btn" style="background:#059669; color:#ffffff; font-weight:800; border:none; padding:0 22px; height:38px; border-radius:50px; display:inline-flex; align-items:center; gap:8px; cursor:pointer; box-shadow:0 2px 6px rgba(5,150,105,0.25);" onclick="window.tdmGenerateMatrix(false)">
                                <i class="fa-solid fa-bolt"></i> Generate Matrix
                            </button>
                        </div>
                        <div class="tdm-field" style="min-width:auto;">
                            <label style="visibility:hidden;">Actions</label>
                            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                                <button type="button" id="tdm-refresh-btn" class="tdm-btn refresh" onclick="window.tdmRefreshData()" title="Invalidate cache and fetch fresh data from Firebase">
                                    <i class="fa-solid fa-arrows-rotate"></i> Refresh
                                </button>
                                <button type="button" id="tdm-edit-btn" class="tdm-btn edit" onclick="window.tdmEnterEditMode()" style="${isEditMode ? "display:none;" : ""}" title="Edit duty counts inline directly on the matrix">
                                    <i class="fa-solid fa-pen-to-square"></i> Edit Duties
                                </button>
                                <button type="button" id="tdm-save-btn" class="tdm-btn save" onclick="window.tdmSaveDutyChanges()" style="${isEditMode ? "" : "display:none;"}" title="Save all modified duty assignments to Firebase">
                                    <i class="fa-solid fa-floppy-disk"></i> Save Changes
                                </button>
                                <button type="button" id="tdm-cancel-btn" class="tdm-btn cancel" onclick="window.tdmCancelEditMode()" style="${isEditMode ? "" : "display:none;"}" title="Discard unsaved changes and return to read-only view">
                                    <i class="fa-solid fa-xmark"></i> Cancel
                                </button>
                            </div>
                        </div>
                        <div class="tdm-field">
                            <label for="tdm-filter-from">From Date</label>
                            <input type="date" id="tdm-filter-from" class="tdm-ctl" value="${esc(TDM_CACHE.fromDate)}" onchange="window.tdmApplyFilters()">
                        </div>
                        <div class="tdm-field">
                            <label for="tdm-filter-to">To Date</label>
                            <input type="date" id="tdm-filter-to" class="tdm-ctl" value="${esc(TDM_CACHE.toDate)}" onchange="window.tdmApplyFilters()">
                        </div>
                        <div class="tdm-field" style="flex:1;min-width:190px;">
                            <label for="tdm-filter-teacher">Search Teacher / Subject</label>
                            <input type="text" id="tdm-filter-teacher" class="tdm-ctl" value="${esc(TDM_CACHE.searchTeacher)}" placeholder="Name, ID or subject code..." oninput="window.tdmApplyFilters()">
                        </div>
                    </div>
                    <div class="tdm-btn-group">
                        <button type="button" class="tdm-btn ghost" onclick="window.tdmClearFilters()">
                            <i class="fa-solid fa-filter-circle-xmark"></i> Reset
                        </button>
                        <button type="button" class="tdm-btn orange" onclick="window.tePrintDutyMatrix()">
                            <i class="fa-solid fa-print"></i> Print Matrix Report
                        </button>
                    </div>
                </div>

                <div class="tdm-metrics" id="tdm-metrics-bar"></div>
                <div id="tdm-matrix-container"></div>
            </div>
        </div>`;
    }

    function updateEditToolbarButtons() {
        const editBtn = document.getElementById("tdm-edit-btn");
        const saveBtn = document.getElementById("tdm-save-btn");
        const cancelBtn = document.getElementById("tdm-cancel-btn");
        if (editBtn) editBtn.style.display = isEditMode ? "none" : "";
        if (saveBtn) saveBtn.style.display = isEditMode ? "" : "none";
        if (cancelBtn) cancelBtn.style.display = isEditMode ? "" : "none";
    }

    window.tdmOnClassChange = async function (classKey) {
        if (!classKey) return;
        isEditMode = false;
        pendingEdits.clear();
        updateEditToolbarButtons();

        TDM_CACHE.selectedClassKey = classKey;
        const container = document.getElementById("tdm-matrix-container");
        const token = ++activeBuildToken;

        // Instant render if this class's matrix is already in memory cache
        if (!TDM_CACHE.classMatrixCache.has(classKey) && container) {
            container.innerHTML = `
                <div class="tdm-empty">
                    <i class="fa-solid fa-circle-notch fa-spin" style="font-size:1.5rem;color:#2563eb;"></i>
                    <div style="margin-top:8px;font-weight:700;">Loading ${esc(getSelectedClassLabel())} tests &amp; subject duties…</div>
                </div>`;
        }

        await buildClassMatrix(classKey);
        if (token !== activeBuildToken) return;
        window.tdmApplyFilters();
    };

    window.tdmRefreshData = async function () {
        isEditMode = false;
        pendingEdits.clear();
        updateEditToolbarButtons();

        const btn = document.getElementById("tdm-refresh-btn");
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Refreshing…`;
        }

        // Invalidate ALL cached Firebase & matrix state
        TDM_CACHE.loaded = false;
        TDM_CACHE.loadingPromise = null;
        TDM_CACHE.etaByExamId.clear();
        TDM_CACHE.overridesByExamId.clear();
        TDM_CACHE.dutyOverridesByExamId.clear();
        TDM_CACHE.marksByNodeKey.clear();
        TDM_CACHE.classMatrixCache.clear();

        try {
            await loadBaseCloudData(true);
            await buildClassMatrix(TDM_CACHE.selectedClassKey);
            renderShell();
            window.tdmApplyFilters();
            showToast("Fresh data synced from Firebase Cloud.", "success");
        } catch (err) {
            console.error("[CPSCL][TDM] Refresh error:", err);
            showToast("Refresh failed: " + (err.message || "Network error"), "error");
        } finally {
            const liveBtn = document.getElementById("tdm-refresh-btn");
            if (liveBtn) {
                liveBtn.disabled = false;
                liveBtn.innerHTML = `<i class="fa-solid fa-arrows-rotate"></i> Refresh`;
            }
        }
    };

    window.tdmEnterEditMode = function () {
        if (!currentFilteredRows.length || !currentFilteredColumns.length) {
            showToast("No matrix cells available to edit.", "info");
            return;
        }
        isEditMode = true;
        pendingEdits.clear();
        updateEditToolbarButtons();
        renderMatrixTable();
    };

    window.tdmCancelEditMode = function () {
        isEditMode = false;
        pendingEdits.clear();
        updateEditToolbarButtons();
        renderMatrixTable();
    };

    function getEffectiveCellCount(row, colKey) {
        const editKey = `${row.examId}:::${colKey}`;
        if (pendingEdits.has(editKey)) {
            return pendingEdits.get(editKey).newCount;
        }
        const cell = row.cellsByColKey.get(colKey);
        return cell ? cell.dutyCount : 0;
    }

    function recalculateLiveTotals() {
        const rows = currentFilteredRows;
        const cols = currentFilteredColumns;
        const colTotals = new Map();
        cols.forEach(c => colTotals.set(c.colKey, 0));

        let grandTotal = 0;
        rows.forEach(row => {
            let rowSum = 0;
            cols.forEach(c => {
                const cnt = getEffectiveCellCount(row, c.colKey);
                rowSum += cnt;
                colTotals.set(c.colKey, colTotals.get(c.colKey) + cnt);
            });
            grandTotal += rowSum;
            const rowTotalEl = document.querySelector(`[data-row-total="${CSS.escape(row.examId)}"]`);
            if (rowTotalEl) {
                rowTotalEl.innerHTML = rowSum > 0 ? String(rowSum) : '<span class="tdm-dash">-</span>';
            }
        });

        cols.forEach(c => {
            const total = colTotals.get(c.colKey) || 0;
            const colTotalEl = document.querySelector(`[data-col-total="${CSS.escape(c.colKey)}"]`);
            if (colTotalEl) {
                colTotalEl.innerHTML = total > 0 ? String(total) : '<span class="tdm-dash">-</span>';
            }
        });

        const grandTotalEl = document.getElementById("tdm-grand-total-cell");
        if (grandTotalEl) grandTotalEl.textContent = String(grandTotal);

        const metricGrandEl = document.getElementById("tdm-metric-grand-total");
        if (metricGrandEl) metricGrandEl.textContent = String(grandTotal);

        const modCountEl = document.getElementById("tdm-modified-count");
        if (modCountEl) {
            modCountEl.textContent = `${pendingEdits.size} cell(s) modified`;
        }
    }

    window.tdmOnCellInputChange = function (inputEl) {
        if (!inputEl) return;
        const examId = inputEl.getAttribute("data-exam-id") || "";
        const colKey = inputEl.getAttribute("data-col-key") || "";
        const origCount = Math.max(0, parseInt(inputEl.getAttribute("data-orig") || "0", 10) || 0);

        const rawStr = String(inputEl.value || "").trim();
        const parsed = rawStr === "" ? 0 : Math.max(0, Math.min(99, parseInt(rawStr, 10) || 0));
        const editKey = `${examId}:::${colKey}`;
        const td = inputEl.closest("td");

        if (parsed !== origCount) {
            const colObj = currentFilteredColumns.find(c => c.colKey === colKey) || null;
            pendingEdits.set(editKey, {
                examId,
                colKey,
                originalCount: origCount,
                newCount: parsed,
                col: colObj
            });
            if (td) td.classList.add("tdm-cell-modified");
        } else {
            pendingEdits.delete(editKey);
            if (td) td.classList.remove("tdm-cell-modified");
        }

        recalculateLiveTotals();
    };

    window.tdmNormalizeCellInput = function (inputEl) {
        if (!inputEl) return;
        const parsed = Math.max(0, Math.min(99, parseInt(inputEl.value, 10) || 0));
        inputEl.value = String(parsed);
        window.tdmOnCellInputChange(inputEl);
    };

    window.tdmSaveDutyChanges = async function () {
        if (pendingEdits.size === 0) {
            isEditMode = false;
            updateEditToolbarButtons();
            renderMatrixTable();
            showToast("No changes to save.", "info");
            return;
        }

        const saveBtn = document.getElementById("tdm-save-btn");
        const cancelBtn = document.getElementById("tdm-cancel-btn");
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Saving…`;
        }
        if (cancelBtn) cancelBtn.disabled = true;

        const batchPatch = {};
        const nowIso = new Date().toISOString();

        pendingEdits.forEach(edit => {
            const safeExamId = cleanKey(edit.examId);
            const safeColKey = cleanKey(edit.colKey);
            const col = edit.col || {};
            batchPatch[`${safeExamId}/${safeColKey}`] = {
                colKey: edit.colKey,
                dutyCount: edit.newCount,
                teacherKey: col.teacherKey || "",
                teacherId: col.teacherId || "",
                teacherName: col.teacherName || "",
                subjectKey: col.subjectKey || "",
                subjectName: col.subjectName || "",
                updatedAt: nowIso
            };
        });

        try {
            // Single atomic batch update to Firebase
            await patchJSON("cpscl_duty_matrix_overrides", batchPatch);

            // Update in-memory TDM_CACHE immediately (no page reload needed)
            const classMatrix = TDM_CACHE.classMatrixCache.get(TDM_CACHE.selectedClassKey);
            pendingEdits.forEach(edit => {
                const safeExamId = cleanKey(edit.examId);
                const safeColKey = cleanKey(edit.colKey);
                const overrideRecord = batchPatch[`${safeExamId}/${safeColKey}`];

                // Update dutyOverridesByExamId cache
                const existingOv = TDM_CACHE.dutyOverridesByExamId.get(edit.examId)
                    || TDM_CACHE.dutyOverridesByExamId.get(safeExamId)
                    || {};
                existingOv[safeColKey] = overrideRecord;
                TDM_CACHE.dutyOverridesByExamId.set(edit.examId, existingOv);

                // Update cached class matrix row cell
                if (classMatrix && Array.isArray(classMatrix.rows)) {
                    const row = classMatrix.rows.find(r => r.examId === edit.examId);
                    if (row) {
                        const existingCell = row.cellsByColKey.get(edit.colKey) || {
                            dutyCount: 0,
                            marksSum: 0,
                            details: []
                        };
                        existingCell.dutyCount = edit.newCount;
                        existingCell.isManualOverride = true;
                        const note = `Manual Override: ${edit.newCount} duty(ies)`;
                        existingCell.details = existingCell.details.filter(d => !d.startsWith("Manual Override:"));
                        existingCell.details.push(note);
                        row.cellsByColKey.set(edit.colKey, existingCell);
                        let rowSum = 0;
                        row.cellsByColKey.forEach(c => { rowSum += (c && c.dutyCount ? c.dutyCount : 0); });
                        row.totalDailyDuties = rowSum;
                    }
                }
            });

            pendingEdits.clear();
            isEditMode = false;
            updateEditToolbarButtons();
            window.tdmApplyFilters();
            showToast("Duty assignments saved successfully", "success");
        } catch (err) {
            console.error("[CPSCL][TDM] Batch save error:", err);
            showToast("Failed to save duty assignments: " + (err.message || "Network error"), "error");
        } finally {
            const liveSaveBtn = document.getElementById("tdm-save-btn");
            const liveCancelBtn = document.getElementById("tdm-cancel-btn");
            if (liveSaveBtn) {
                liveSaveBtn.disabled = false;
                liveSaveBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Save Changes`;
            }
            if (liveCancelBtn) liveCancelBtn.disabled = false;
        }
    };

    window.tdmClearFilters = function () {
        TDM_CACHE.fromDate = "";
        TDM_CACHE.toDate = "";
        TDM_CACHE.searchTeacher = "";
        const fromEl = document.getElementById("tdm-filter-from");
        const toEl = document.getElementById("tdm-filter-to");
        const teacherEl = document.getElementById("tdm-filter-teacher");
        if (fromEl) fromEl.value = "";
        if (toEl) toEl.value = "";
        if (teacherEl) teacherEl.value = "";
        window.tdmApplyFilters();
    };

    window.tdmApplyFilters = function () {
        const fromVal = (document.getElementById("tdm-filter-from") || {}).value || "";
        const toVal = (document.getElementById("tdm-filter-to") || {}).value || "";
        const searchRaw = (document.getElementById("tdm-filter-teacher") || {}).value || "";
        const searchVal = searchRaw.trim().toLowerCase();

        TDM_CACHE.fromDate = fromVal;
        TDM_CACHE.toDate = toVal;
        TDM_CACHE.searchTeacher = searchRaw;

        const matrix = TDM_CACHE.classMatrixCache.get(TDM_CACHE.selectedClassKey) || { teacherGroups: [], columns: [], rows: [] };

        currentFilteredRows = matrix.rows.filter(row => {
            if (row.totalDailyDuties !== undefined && row.totalDailyDuties === 0) return false;
            if (!row.isoDate) return !(fromVal || toVal);
            if (fromVal && row.isoDate < fromVal) return false;
            if (toVal && row.isoDate > toVal) return false;
            return true;
        });

        currentFilteredTeacherGroups = [];
        matrix.teacherGroups.forEach(tg => {
            const teacherMatches = !searchVal
                || tg.name.toLowerCase().includes(searchVal)
                || String(tg.id).toLowerCase().includes(searchVal);

            if (teacherMatches) {
                currentFilteredTeacherGroups.push(tg);
            } else {
                const matchingCols = tg.columns.filter(c =>
                    c.subjectName.toLowerCase().includes(searchVal)
                    || c.subjectCode.toLowerCase().includes(searchVal)
                );
                if (matchingCols.length > 0) {
                    currentFilteredTeacherGroups.push({
                        ...tg,
                        columns: matchingCols
                    });
                }
            }
        });

        currentFilteredColumns = currentFilteredTeacherGroups.flatMap(tg => tg.columns);
        renderMatrixTable();
    };

    function renderMatrixTable() {
        const container = document.getElementById("tdm-matrix-container");
        const metricsEl = document.getElementById("tdm-metrics-bar");
        const badgeEl = document.getElementById("tdm-summary-badge");
        if (!container) return;

        const rows = currentFilteredRows;
        const teacherGroups = currentFilteredTeacherGroups;
        const cols = currentFilteredColumns;
        const classLabel = getSelectedClassLabel();

        // Calculate totals per subject column and per test row (using effective edit values when in edit mode)
        const colTotals = new Map();
        cols.forEach(c => colTotals.set(c.colKey, 0));

        let grandTotal = 0;
        const rowTotals = rows.map(row => {
            let sum = 0;
            cols.forEach(c => {
                const cnt = isEditMode ? getEffectiveCellCount(row, c.colKey) : ((row.cellsByColKey.get(c.colKey) || {}).dutyCount || 0);
                sum += cnt;
                colTotals.set(c.colKey, colTotals.get(c.colKey) + cnt);
            });
            grandTotal += sum;
            return sum;
        });

        if (badgeEl) {
            badgeEl.textContent = `${classLabel} • ${rows.length} Test(s) • ${teacherGroups.length} Teacher(s) • ${cols.length} Subject Col(s)`;
        }

        if (metricsEl) {
            metricsEl.innerHTML = `
                <div class="tdm-metric" style="border-left:4px solid #2563eb;">
                    <div class="tdm-metric-lbl">Completed Tests (${esc(classLabel)})</div>
                    <div class="tdm-metric-val">${rows.length}</div>
                </div>
                <div class="tdm-metric" style="border-left:4px solid #7c3aed;">
                    <div class="tdm-metric-lbl">Teachers / Subject Columns</div>
                    <div class="tdm-metric-val">${teacherGroups.length} <span style="font-size:.82rem;color:#64748b;font-weight:700;">(${cols.length} cols)</span></div>
                </div>
                <div class="tdm-metric" style="border-left:4px solid #059669;">
                    <div class="tdm-metric-lbl">Grand Total Evaluated Duties</div>
                    <div class="tdm-metric-val" id="tdm-metric-grand-total" style="color:#059669;">${grandTotal}</div>
                </div>`;
        }

        if (rows.length === 0 || cols.length === 0) {
            container.innerHTML = `
                <div class="tdm-empty">
                    <i class="fa-solid fa-table-cells-large" style="font-size:1.6rem;opacity:.45;"></i>
                    <div style="margin-top:8px;font-weight:700;">No duty matrix records found for ${esc(classLabel)}.</div>
                    <div style="font-size:.8rem;opacity:.75;margin-top:4px;">Select a different class, adjust filters, or click "Refresh" to sync from Cloud.</div>
                </div>`;
            return;
        }

        // Row 1 of Header: Vertical Teacher Names with colspan = number of subjects
        const teacherHeaderHtml = teacherGroups.map(tg => `
            <th class="tdm-teacher-th" colspan="${tg.columns.length}" title="${esc(tg.name)} (${esc(tg.id)}) — ${tg.columns.length} subject(s)">
                <div class="tdm-vtext-wrap">
                    <span class="tdm-vtext">${formatTeacherHeaderHtml(tg.name)}</span>
                </div>
            </th>`
        ).join("");

        // Row 2 of Header: 3-Letter Subject Codes beneath each teacher
        const subjectSubHeaderHtml = teacherGroups.map(tg =>
            tg.columns.map((c, cIdx) => {
                const endCls = cIdx === tg.columns.length - 1 ? " tdm-group-end" : "";
                return `<th class="tdm-sub-th${endCls}" title="${esc(c.subjectName)} (${esc(tg.name)})">${esc(c.subjectCode)}</th>`;
            }).join("")
        ).join("");

        const bodyRowsHtml = rows.map((row, idx) => {
            const cellsHtml = teacherGroups.map(tg =>
                tg.columns.map((c, cIdx) => {
                    const endCls = cIdx === tg.columns.length - 1 ? " tdm-group-end" : "";
                    const cell = row.cellsByColKey.get(c.colKey);
                    const origCnt = cell ? cell.dutyCount : 0;
                    const tip = cell && cell.details.length
                        ? `${c.teacherName} — ${c.subjectName}: ${cell.details.join(" | ")}`
                        : `${c.teacherName} — ${c.subjectName}: No evaluated duty`;

                    if (isEditMode) {
                        const editKey = `${row.examId}:::${c.colKey}`;
                        const pending = pendingEdits.get(editKey);
                        const effectiveCnt = pending ? pending.newCount : origCnt;
                        const modCls = pending ? " tdm-cell-modified" : "";
                        return `<td class="tdm-data-cell tdm-edit-cell${endCls}${modCls}" title="${esc(tip)}">
                            <input type="number" min="0" max="99" step="1" class="tdm-duty-input" value="${effectiveCnt}" data-exam-id="${esc(row.examId)}" data-col-key="${esc(c.colKey)}" data-orig="${origCnt}" oninput="window.tdmOnCellInputChange(this)" onblur="window.tdmNormalizeCellInput(this)" onfocus="this.select()">
                        </td>`;
                    }

                    const manualCls = cell && cell.isManualOverride ? " tdm-manual" : "";
                    return origCnt > 0
                        ? `<td class="tdm-data-cell${endCls}" title="${esc(tip)}"><span class="tdm-count-pill${manualCls}">${origCnt}</span></td>`
                        : `<td class="tdm-data-cell${endCls}" title="${esc(tip)}"><span class="tdm-dash">-</span></td>`;
                }).join("")
            ).join("");

            return `
                <tr>
                    <td class="tdm-sticky-col-1" style="font-weight:700;color:#64748b;">${idx + 1}</td>
                    <td class="tdm-sticky-col-2" title="${esc(row.examName)} (${esc(row.displayDate)})">
                        <div class="tdm-exam-name">${esc(row.examName)}</div>
                        <div class="tdm-exam-date">${esc(row.displayDate)}</div>
                    </td>
                    <td class="tdm-sticky-col-3" style="font-weight:600;color:#475569;">${esc(row.day)}</td>
                    ${cellsHtml}
                    <td class="tdm-sticky-right" data-row-total="${esc(row.examId)}">${rowTotals[idx] > 0 ? rowTotals[idx] : '<span class="tdm-dash">-</span>'}</td>
                </tr>`;
        }).join("");

        const footerCellsHtml = teacherGroups.map(tg =>
            tg.columns.map((c, cIdx) => {
                const endCls = cIdx === tg.columns.length - 1 ? " tdm-group-end" : "";
                const total = colTotals.get(c.colKey) || 0;
                return `<td class="${endCls}" data-col-total="${esc(c.colKey)}">${total > 0 ? total : '<span class="tdm-dash">-</span>'}</td>`;
            }).join("")
        ).join("");

        const editBannerHtml = isEditMode ? `
            <div class="tdm-edit-banner">
                <span><i class="fa-solid fa-pen-to-square"></i> <strong>Inline Edit Mode Active:</strong> Update duty counts directly in the grid. Modified cells are highlighted in yellow.</span>
                <span id="tdm-modified-count" style="background:#fef08a;padding:3px 10px;border-radius:50px;border:1px solid #eab308;">${pendingEdits.size} cell(s) modified</span>
            </div>` : "";

        container.innerHTML = `
            ${editBannerHtml}
            <div class="tdm-table-wrap">
                <table class="tdm-table">
                    <thead>
                        <tr>
                            <th rowspan="2" class="tdm-sticky-col-1">SL</th>
                            <th rowspan="2" class="tdm-sticky-col-2">Exam Name &amp; Date</th>
                            <th rowspan="2" class="tdm-sticky-col-3">Day</th>
                            ${teacherHeaderHtml}
                            <th rowspan="2" class="tdm-sticky-right">Total Duties</th>
                        </tr>
                        <tr>
                            ${subjectSubHeaderHtml}
                        </tr>
                    </thead>
                    <tbody>${bodyRowsHtml}</tbody>
                    <tfoot>
                        <tr>
                            <td colspan="3" class="tdm-sticky-footer">Subject / Teacher Total</td>
                            ${footerCellsHtml}
                            <td class="tdm-sticky-right" id="tdm-grand-total-cell">${grandTotal}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>`;
    }

    /* -----------------------------------------------------------------------
       ENTRY POINT — window.openTeacherDutyMatrix
    ----------------------------------------------------------------------- */
    window.openTeacherDutyMatrix = async function (el, forceRefresh = false) {
        document.querySelectorAll(".trust-sub-link").forEach(l => l.classList.remove("active"));
        const linkEl = el || document.getElementById("te-link-duty-matrix");
        if (linkEl) linkEl.classList.add("active");

        document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));

        const top = document.getElementById("top-title");
        if (top) top.innerText = "CPSCL — Teacher Duty Matrix Register";

        const mw = document.querySelector(".main-wrapper");
        if (!mw) return;

        let view = document.getElementById("cpscl-tdm-main-view");
        if (!view) {
            view = document.createElement("div");
            view.id = "cpscl-tdm-main-view";
            view.className = "view-panel";
            mw.appendChild(view);
        }
        view.classList.add("active");

        if (forceRefresh) {
            isEditMode = false;
            pendingEdits.clear();
            TDM_CACHE.loaded = false;
            TDM_CACHE.loadingPromise = null;
            TDM_CACHE.etaByExamId.clear();
            TDM_CACHE.overridesByExamId.clear();
            TDM_CACHE.dutyOverridesByExamId.clear();
            TDM_CACHE.marksByNodeKey.clear();
            TDM_CACHE.classMatrixCache.clear();
        }

        // ইনস্ট্যান্ট জিরো-ওয়েট রেন্ডার (কোনো স্পিনার নেই!)
        renderShell();
        if (TDM_CACHE.classMatrixCache.has(TDM_CACHE.selectedClassKey)) {
            window.tdmApplyFilters();
        } else {
            window.tdmShowEngineReady();
        }
    };

    /* -----------------------------------------------------------------------
       A4 LANDSCAPE VECTOR PRINT ENGINE — window.tePrintDutyMatrix
    ----------------------------------------------------------------------- */
    window.tePrintDutyMatrix = function () {
        const teacherGroups = currentFilteredTeacherGroups;
        const cols = currentFilteredColumns;
        const rows = currentFilteredRows.filter(row => {
            if (row.totalDailyDuties !== undefined && row.totalDailyDuties === 0) return false;
            let sum = 0;
            cols.forEach(c => {
                const cell = row.cellsByColKey.get(c.colKey);
                sum += cell ? cell.dutyCount : 0;
            });
            return sum > 0;
        });

        if (!rows.length || !cols.length) {
            showToast("No matrix records available to print.", "error");
            return;
        }

        const classLabel = getSelectedClassLabel();
        const fromVal = TDM_CACHE.fromDate || "";
        const toVal = TDM_CACHE.toDate || "";

        let dateRangeLabel = "All Recorded Exam Dates";
        if (fromVal && toVal) {
            dateRangeLabel = `${formatDisplayDate(fromVal)} to ${formatDisplayDate(toVal)}`;
        } else if (fromVal) {
            dateRangeLabel = `From ${formatDisplayDate(fromVal)}`;
        } else if (toVal) {
            dateRangeLabel = `Up to ${formatDisplayDate(toVal)}`;
        } else {
            const validIsoDates = rows.map(r => r.isoDate).filter(Boolean);
            if (validIsoDates.length > 0) {
                const earliest = validIsoDates[0];
                const latest = validIsoDates[validIsoDates.length - 1];
                dateRangeLabel = earliest === latest
                    ? formatDisplayDate(latest)
                    : `${formatDisplayDate(earliest)} to ${formatDisplayDate(latest)}`;
            }
        }

        const colTotals = new Map();
        cols.forEach(c => colTotals.set(c.colKey, 0));
        let grandTotal = 0;

        const rowTotals = rows.map(row => {
            let sum = 0;
            cols.forEach(c => {
                const cell = row.cellsByColKey.get(c.colKey);
                const cnt = cell ? cell.dutyCount : 0;
                sum += cnt;
                colTotals.set(c.colKey, colTotals.get(c.colKey) + cnt);
            });
            grandTotal += sum;
            return sum;
        });

        const denseTable = cols.length > 18;
        const fontSize = cols.length > 26 ? "7.2px" : (denseTable ? "7.8px" : "8.5px");
        const headerFontSize = cols.length > 26 ? "6.8px" : (denseTable ? "7.2px" : "7.8px");

        const teacherHeaderHtml = teacherGroups.map(tg => `
            <th class="t-col grp-end" colspan="${tg.columns.length}">
                <div class="v-wrap"><span class="v-txt">${formatTeacherHeaderHtml(tg.name)}</span></div>
            </th>`
        ).join("");

        const subjectSubHeaderHtml = teacherGroups.map(tg =>
            tg.columns.map((c, cIdx) => {
                const endCls = cIdx === tg.columns.length - 1 ? " grp-end" : "";
                return `<th class="s-col${endCls}">${esc(c.subjectCode)}</th>`;
            }).join("")
        ).join("");

        const bodyRowsHtml = rows.map((row, idx) => {
            const cellsHtml = teacherGroups.map(tg =>
                tg.columns.map((c, cIdx) => {
                    const endCls = cIdx === tg.columns.length - 1 ? " grp-end" : "";
                    const cell = row.cellsByColKey.get(c.colKey);
                    const cnt = cell ? cell.dutyCount : 0;
                    return `<td class="ctr${endCls} ${cnt > 0 ? "val-cell" : "dash-cell"}">${cnt > 0 ? cnt : "-"}</td>`;
                }).join("")
            ).join("");

            return `
                <tr>
                    <td class="ctr">${idx + 1}</td>
                    <td class="left nowrap"><strong>${esc(row.examName)}</strong><br><span class="sub-dt">${esc(row.displayDate)}</span></td>
                    <td class="ctr">${esc(row.day)}</td>
                    ${cellsHtml}
                    <td class="ctr total-col">${rowTotals[idx] > 0 ? rowTotals[idx] : "-"}</td>
                </tr>`;
        }).join("");

        const footerCellsHtml = teacherGroups.map(tg =>
            tg.columns.map((c, cIdx) => {
                const endCls = cIdx === tg.columns.length - 1 ? " grp-end" : "";
                const total = colTotals.get(c.colKey) || 0;
                return `<td class="ctr${endCls}">${total > 0 ? total : "-"}</td>`;
            }).join("")
        ).join("");

        const oldFrame = document.getElementById("tdm-print-frame");
        if (oldFrame) oldFrame.remove();

        const iframe = document.createElement("iframe");
        iframe.id = "tdm-print-frame";
        Object.assign(iframe.style, {
            position: "fixed",
            right: "0",
            bottom: "0",
            width: "0",
            height: "0",
            border: "none"
        });
        document.body.appendChild(iframe);

        const now = new Date();
        const printedDate = `${String(now.getDate()).padStart(2, "0")} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Teacher Evaluation & Duty Register — ${esc(classLabel)}</title>
<style>
    @page { size: A4 landscape; margin: 9mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #ffffff; margin: 0; padding: 0; }
    .print-header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px; }
    .print-header h1 { font-size: 14.5px; font-weight: 900; text-transform: uppercase; margin: 0 0 2px; letter-spacing: .5px; color: #000; }
    .print-header h2 { font-size: 11.5px; font-weight: 700; margin: 0; color: #1e293b; }
    .meta-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border: 1.5px solid #0f172a; background: #f8fafc; padding: 4px 10px; margin-bottom: 8px; font-size: 9px; font-weight: 700; border-radius: 3px; }
    table { width: 100%; border-collapse: collapse; table-layout: auto; font-size: ${fontSize}; }
    th, td { border: 1px solid #1e293b !important; padding: 3px 2px; text-align: center; vertical-align: middle; }
    th { background: #f1f5f9 !important; font-weight: 800; font-size: ${headerFontSize}; color: #0f172a; }
    th.t-col { vertical-align: bottom; padding: 5px 2px 4px; }
    .v-wrap { display: flex; align-items: flex-end; justify-content: center; min-height: 96px; height: auto; padding-bottom: 4px; margin: 0 auto; }
    .v-txt { writing-mode: vertical-rl; transform: rotate(180deg); white-space: normal; line-height: 1.1; padding-bottom: 4px; font-weight: 800; text-align: left; display: inline-block; }
    th.s-col { background: #e2e8f0 !important; font-size: ${headerFontSize}; font-weight: 900; text-transform: uppercase; padding: 3px 2px; }
    th.grp-end, td.grp-end { border-right: 1.6px solid #0f172a !important; }
    td.left { text-align: left; padding-left: 4px; padding-right: 4px; }
    .sub-dt { font-size: 0.85em; color: #475569; font-weight: 600; }
    td.nowrap { white-space: nowrap; }
    td.val-cell { font-weight: 800; color: #0f172a; }
    td.dash-cell { color: #64748b; }
    td.total-col, th.total-col { background: #f8fafc !important; font-weight: 900; border-left: 1.6px solid #0f172a !important; }
    tfoot td { background: #e2e8f0 !important; font-weight: 900; border-top: 1.5px solid #0f172a !important; color: #000; }
    .print-signatures { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 42px; padding: 0 55px 8px; page-break-inside: avoid !important; }
    .sig-box { text-align: center; min-width: 210px; }
    .sig-line { border-top: 1.5px solid #0f172a; margin-bottom: 5px; }
    .sig-title { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #0f172a; }
</style>
</head>
<body>
    <div class="print-header">
        <h1>CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT</h1>
        <h2>${esc(classLabel)} &mdash; Teacher Evaluation &amp; Duty Matrix Register</h2>
    </div>

    <div class="meta-bar">
        <span>Class: <strong>${esc(classLabel)}</strong></span>
        <span>Date Range: <strong>${esc(dateRangeLabel)}</strong></span>
        <span>Total Tests: <strong>${rows.length}</strong></span>
        <span>Teachers / Subjects: <strong>${teacherGroups.length} / ${cols.length}</strong></span>
        <span>Grand Total Duties: <strong>${grandTotal}</strong></span>
        <span>Printed: <strong>${esc(printedDate)}</strong></span>
    </div>

    <table>
        <thead>
            <tr>
                <th rowspan="2" style="width:24px;">SL</th>
                <th rowspan="2" style="width:86px;">Exam Name &amp; Date</th>
                <th rowspan="2" style="width:32px;">Day</th>
                ${teacherHeaderHtml}
                <th rowspan="2" class="total-col" style="width:44px;">Total Duties</th>
            </tr>
            <tr>
                ${subjectSubHeaderHtml}
            </tr>
        </thead>
        <tbody>${bodyRowsHtml}</tbody>
        <tfoot>
            <tr>
                <td colspan="3" style="text-align:right;padding-right:6px;">Subject / Teacher Total</td>
                ${footerCellsHtml}
                <td class="total-col">${grandTotal}</td>
            </tr>
        </tfoot>
    </table>

    <div class="print-signatures">
        <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-title">Prepared By (Exam Cell)</div>
        </div>
        <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-title">Principal / In-Charge</div>
        </div>
    </div>
</body>
</html>`);
        doc.close();

        setTimeout(() => {
            try {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            } catch (e) {
                console.error("[CPSCL][TDM] Print error:", e);
            }
        }, 350);
    };

    /* -----------------------------------------------------------------------
       INIT
    ----------------------------------------------------------------------- */
    function init() {
        injectStyles();
        injectSidebar();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        setTimeout(init, 200);
    }
})();
