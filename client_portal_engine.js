// ============================================================================
// WHITE-LABEL CLIENT PORTAL ENGINE (UNIVERSAL MULTI-TENANT & DYNAMIC DASHBOARD)
// ============================================================================
(function () {
    "use strict";

    let db = null;
    let auth = null;
    let orgId = null;
    let orgData = null;
    let currentUserData = null;
    let activeModuleKey = null;

    document.addEventListener('click', function (e) {
        const a = e.target.closest('a');
        if (a && a.getAttribute('href') === '#') e.preventDefault();
    });

    function detectOrgId() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('org')) return urlParams.get('org').toLowerCase();
        if (window.PORTAL_FORCED_ORG_ID) return window.PORTAL_FORCED_ORG_ID.toLowerCase();
        const host = window.location.hostname || '';
        if (host && host.includes('.github.io')) {
            const sub = host.split('.')[0].toLowerCase();
            if (sub && sub !== 'www') return sub;
        }
        return (window.PORTAL_DEFAULT_ORG_ID || 'cpscl').toLowerCase();
    }

    function sanitizeKey(str) {
        return String(str || '').toLowerCase().replace(/[^a-z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 60);
    }

    function isDropdownLink(el, parentLi) {
        if (!parentLi) return false;
        if (parentLi.querySelector('ul.submenu-list, ul.trust-submenu-box')) {
            const directUl = parentLi.querySelector(':scope > ul.submenu-list, :scope > ul.trust-submenu-box');
            if (directUl && !directUl.contains(el)) return true;
        }
        const oc = (el.getAttribute('onclick') || '').toLowerCase();
        if (oc.includes('toggleparentmenu') || oc.includes('togglecpscl') || oc.includes('toggleexammenu') || oc.includes('toggletrustmodule')) return true;
        if (el.classList.contains('trust-parent-btn')) return true;
        return false;
    }

    function getModuleKeyForElement(el) {
        const parentLi = el.closest('li');
        const label = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        const onclickAttr = (el.getAttribute('onclick') || '').trim();
        const elId = (el.id || (parentLi && parentLi.id) || '').trim();
        let category = 'Main Modules';
        const submenuUl = el.closest('ul.submenu-list, ul.trust-submenu-box');
        if (submenuUl) {
            const wrapperLi = submenuUl.closest('li');
            if (wrapperLi) {
                const toggleEl = wrapperLi.querySelector(':scope > a, :scope > div, :scope > button');
                if (toggleEl) {
                    const catText = (toggleEl.innerText || '').replace(/\s+/g, ' ').trim();
                    if (catText) category = catText;
                }
            }
        }
        const rawKeySource = elId || onclickAttr || `${category}_${label}`;
        return sanitizeKey(rawKeySource);
    }

    // ========================================================================
    // 1. DYNAMIC ACADEMIC & INSTITUTIONAL DASHBOARD (ZERO HARDCODING)
    // ========================================================================
        function applyMasterLayoutFix() {
        if (!document.getElementById('portal-layout-master-fix')) {
            const style = document.createElement('style');
            style.id = 'portal-layout-master-fix';
            style.textContent = `
                html, body, #dashboard-section { width: 100% !important; max-width: 100vw !important; margin: 0 !important; padding: 0 !important; }
                .dashboard-layout { display: flex !important; flex-direction: row !important; width: 100% !important; min-height: 100vh !important; }
                .main-wrapper { flex: 1 1 0% !important; min-width: 0 !important; width: 100% !important; max-width: 100% !important; display: flex !important; flex-direction: column !important; align-items: stretch !important; margin-left: 0 !important; padding-left: 0 !important; }
                .top-navbar { width: 100% !important; max-width: 100% !important; min-width: 100% !important; flex-shrink: 0 !important; display: flex !important; visibility: visible !important; opacity: 1 !important; flex-direction: row !important; justify-content: space-between !important; align-items: center !important; box-sizing: border-box !important; position: sticky !important; top: 0 !important; z-index: 999 !important; background: #ffffff !important; border-bottom: 1.5px solid #e2e8f0 !important; padding: 12px 28px !important; min-height: 58px !important; } .top-navbar * { visibility: visible !important; opacity: 1 !important; }
                .top-navbar .navbar-left { display: flex !important; align-items: center !important; flex: 1 1 auto !important; gap: 14px !important; }
                .top-navbar .navbar-right { display: flex !important; align-items: center !important; margin-left: auto !important; flex-shrink: 0 !important; }
                #dashboard-view.active { width: 100% !important; max-width: 100% !important; display: block !important; box-sizing: border-box !important; margin: 0 !important; }
            `;
            document.body.appendChild(style);
        }
        const dl = document.querySelector('.dashboard-layout');
        if (dl) { dl.style.setProperty('display', 'flex', 'important'); dl.style.setProperty('flex-direction', 'row', 'important'); dl.style.setProperty('width', '100%', 'important'); }
        const mw = document.querySelector('.main-wrapper');
        if (mw) { mw.style.setProperty('flex', '1 1 0%', 'important'); mw.style.setProperty('min-width', '0', 'important'); mw.style.setProperty('width', '100%', 'important'); mw.style.setProperty('display', 'flex', 'important'); mw.style.setProperty('flex-direction', 'column', 'important'); mw.style.setProperty('align-items', 'stretch', 'important'); mw.style.setProperty('margin-left', '0', 'important'); }
        const tn = document.querySelector('.top-navbar');
        if (tn) { tn.style.setProperty('width', '100%', 'important'); tn.style.setProperty('max-width', '100%', 'important'); tn.style.setProperty('display', 'flex', 'important'); tn.style.setProperty('visibility', 'visible', 'important'); tn.style.setProperty('opacity', '1', 'important'); tn.style.setProperty('flex-direction', 'row', 'important'); tn.style.setProperty('justify-content', 'space-between', 'important'); tn.style.setProperty('align-items', 'center', 'important'); tn.style.setProperty('position', 'sticky', 'important'); tn.style.setProperty('top', '0', 'important'); tn.style.setProperty('z-index', '999', 'important'); tn.querySelectorAll('.navbar-left, .navbar-right, #profileTrigger').forEach(el => { el.style.setProperty('display', 'flex', 'important'); el.style.setProperty('visibility', 'visible', 'important'); el.style.setProperty('opacity', '1', 'important'); }); const sbBtn = tn.querySelector('#sidebarToggle'); if (sbBtn) { sbBtn.style.setProperty('display', 'inline-flex', 'important'); sbBtn.style.setProperty('visibility', 'visible', 'important'); sbBtn.style.setProperty('opacity', '1', 'important'); } }
        const nl = document.querySelector('.top-navbar .navbar-left'); if (nl) nl.style.setProperty('flex', '1 1 auto', 'important');
        const nr = document.querySelector('.top-navbar .navbar-right'); if (nr) nr.style.setProperty('margin-left', 'auto', 'important');
        const dv = document.getElementById('dashboard-view');
        if (dv) {
            dv.style.setProperty('width', '100%', 'important'); dv.style.setProperty('max-width', '100%', 'important'); dv.style.setProperty('margin', '0', 'important');
            if (dv.classList.contains('active')) { const tt = document.getElementById('top-title'); if (tt) tt.innerText = 'Dashboard Overview'; }
        }
    }
    function renderDynamicAcademicDashboard() {
        applyMasterLayoutFix();
        setTimeout(applyMasterLayoutFix, 500);
        setTimeout(applyMasterLayoutFix, 1500);
        const tTitle = document.getElementById('top-title'); if (tTitle) tTitle.innerText = 'Dashboard Overview';
        const dashView = document.getElementById('dashboard-view');
        if (!dashView || dashView.dataset.portalRendered === 'true') return;
        dashView.dataset.portalRendered = 'true';

        const userName = (currentUserData && currentUserData.fullName) || 'Administrator';
        const userRole = (currentUserData && currentUserData.designation) || 'Authorized User';
        const instName = (orgData && orgData.name) || (orgData && orgData.shortName) || 'Institution Portal';
        const shortName = (orgData && orgData.shortName) || 'ERP';
        const theme = (orgData && orgData.themeColor) || '#059669';

        dashView.innerHTML = `
            <div style="padding: 24px 32px; width: 100%; box-sizing: border-box; font-family: inherit;">
                <!-- WELCOME BANNER (DYNAMIC MULTI-TENANT) -->
                <div style="background: linear-gradient(135deg, ${theme} 0%, #0f172a 100%); color: #fff; padding: 26px 30px; border-radius: 16px; margin-bottom: 24px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.15); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
                    <div>
                        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
                            <span style="background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">${shortName} Portal</span>
                            <span style="font-size: 12px; opacity: 0.85;"><i class="fa-solid fa-circle-check" style="color: #4ade80;"></i> Online System</span>
                        </div>
                        <h2 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">${instName}</h2>
                        <div style="margin-top: 6px; font-size: 14px; opacity: 0.95;">
                            Welcome back, <b>${userName}</b> (${userRole})
                        </div>
                    </div>
                    <div style="text-align: right; background: rgba(0,0,0,0.25); padding: 12px 18px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1);">
                        <div style="font-size: 12px; opacity: 0.85; text-transform: uppercase; font-weight: 700;" id="cpscl-dash-date">Session Date</div>
                        <div style="font-size: 22px; font-weight: 800; letter-spacing: 1px; margin-top: 2px;" id="cpscl-dash-clock">--:--:--</div>
                    </div>
                </div>

                <!-- KPI STATISTIC CARDS -->
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-bottom: 26px;">
                    <!-- Students Card -->
                    <div style="background: #fff; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.02); display: flex; align-items: center; justify-content: space-between;">
                        <div>
                            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Total Registered Students</div>
                            <div style="font-size: 28px; font-weight: 800; color: #0f172a; margin-top: 4px;" id="stat-students-count">
                                <i class="fa-solid fa-spinner fa-spin" style="font-size: 18px; color: #94a3b8;"></i>
                            </div>
                            <div style="font-size: 11px; color: #10b981; margin-top: 4px; font-weight: 600;"><i class="fa-solid fa-graduation-cap"></i> Active Registry</div>
                        </div>
                        <div style="width: 52px; height: 52px; border-radius: 12px; background: #ecfdf5; color: #059669; display: flex; align-items: center; justify-content: center; font-size: 22px;">
                            <i class="fa-solid fa-user-graduate"></i>
                        </div>
                    </div>

                    <!-- Teachers & Staff Card -->
                    <div style="background: #fff; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.02); display: flex; align-items: center; justify-content: space-between;">
                        <div>
                            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Faculty & Staff</div>
                            <div style="font-size: 28px; font-weight: 800; color: #0f172a; margin-top: 4px;" id="stat-teachers-count">
                                <i class="fa-solid fa-spinner fa-spin" style="font-size: 18px; color: #94a3b8;"></i>
                            </div>
                            <div style="font-size: 11px; color: #3b82f6; margin-top: 4px; font-weight: 600;"><i class="fa-solid fa-id-badge"></i> Certified Directory</div>
                        </div>
                        <div style="width: 52px; height: 52px; border-radius: 12px; background: #eff6ff; color: #2563eb; display: flex; align-items: center; justify-content: center; font-size: 22px;">
                            <i class="fa-solid fa-chalkboard-user"></i>
                        </div>
                    </div>

                    <!-- Exams Conducted Card -->
                    <div style="background: #fff; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.02); display: flex; align-items: center; justify-content: space-between;">
                        <div>
                            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Exams & Evaluations</div>
                            <div style="font-size: 28px; font-weight: 800; color: #0f172a; margin-top: 4px;" id="stat-exams-count">
                                <i class="fa-solid fa-spinner fa-spin" style="font-size: 18px; color: #94a3b8;"></i>
                            </div>
                            <div style="font-size: 11px; color: #f59e0b; margin-top: 4px; font-weight: 600;"><i class="fa-solid fa-book-open"></i> Published Exams</div>
                        </div>
                        <div style="width: 52px; height: 52px; border-radius: 12px; background: #fffbeb; color: #d97706; display: flex; align-items: center; justify-content: center; font-size: 22px;">
                            <i class="fa-solid fa-square-poll-vertical"></i>
                        </div>
                    </div>

                    <!-- Security & Access Card -->
                    <div style="background: #fff; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.02); display: flex; align-items: center; justify-content: space-between;">
                        <div>
                            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Security & Access</div>
                            <div style="font-size: 20px; font-weight: 800; color: #16a34a; margin-top: 8px;">Authorized</div>
                            <div style="font-size: 11px; color: #64748b; margin-top: 4px;"><i class="fa-solid fa-shield-halved"></i> Role-Based Permissions</div>
                        </div>
                        <div style="width: 52px; height: 52px; border-radius: 12px; background: #f1f5f9; color: #475569; display: flex; align-items: center; justify-content: center; font-size: 22px;">
                            <i class="fa-solid fa-award"></i>
                        </div>
                    </div>
                </div>

                <!-- QUICK ACTION SHORTCUT HUB -->
                <div style="background: #fff; border-radius: 16px; border: 1px solid #e2e8f0; padding: 24px; box-shadow: 0 2px 6px rgba(0,0,0,0.02);">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px;">
                        <h3 style="margin: 0; font-size: 16px; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid fa-bolt" style="color: #eab308;"></i> Quick Actions Hub
                        </h3>
                        <span style="font-size: 12px; color: #64748b;">Instant access to permitted modules</span>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px;">
                        <div onclick="window.cpTriggerMenuClick(['student registration', 'student list', 'student_registration', 'student'])" style="cursor: pointer; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; background: #f8fafc; transition: 0.2s;" onmouseover="this.style.borderColor='#10b981'; this.style.background='#ecfdf5';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='#f8fafc';">
                            <i class="fa-solid fa-users" style="font-size: 20px; color: #059669; margin-bottom: 8px;"></i>
                            <div style="font-size: 14px; font-weight: 700; color: #0f172a;">Student Management</div>
                            <div style="font-size: 12px; color: #64748b; margin-top: 2px;">Register, list & batch actions</div>
                        </div>

                        <div onclick="window.cpTriggerMenuClick(['exam manager', 'examination', 'mark_entry', 'exam'])" style="cursor: pointer; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; background: #f8fafc; transition: 0.2s;" onmouseover="this.style.borderColor='#3b82f6'; this.style.background='#eff6ff';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='#f8fafc';">
                            <i class="fa-solid fa-clipboard-check" style="font-size: 20px; color: #2563eb; margin-bottom: 8px;"></i>
                            <div style="font-size: 14px; font-weight: 700; color: #0f172a;">Exam & Marks Entry</div>
                            <div style="font-size: 12px; color: #64748b; margin-top: 2px;">Subject marks & assessments</div>
                        </div>

                        <div onclick="window.cpTriggerMenuClick(['tabulation', 'live tabulation', 'progress card', 'student_progress', 'result'])" style="cursor: pointer; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; background: #f8fafc; transition: 0.2s;" onmouseover="this.style.borderColor='#8b5cf6'; this.style.background='#f5f3ff';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='#f8fafc';">
                            <i class="fa-solid fa-file-invoice" style="font-size: 20px; color: #7c3aed; margin-bottom: 8px;"></i>
                            <div style="font-size: 14px; font-weight: 700; color: #0f172a;">Tabulation & Results</div>
                            <div style="font-size: 12px; color: #64748b; margin-top: 2px;">Progress cards & sheets</div>
                        </div>

                        <div onclick="window.cpTriggerMenuClick(['certificate', 'merit certificate', 'staff certificate', 'testimonial'])" style="cursor: pointer; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; background: #f8fafc; transition: 0.2s;" onmouseover="this.style.borderColor='#f59e0b'; this.style.background='#fffbeb';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='#f8fafc';">
                            <i class="fa-solid fa-award" style="font-size: 20px; color: #d97706; margin-bottom: 8px;"></i>
                            <div style="font-size: 14px; font-weight: 700; color: #0f172a;">Certificate Printing</div>
                            <div style="font-size: 12px; color: #64748b; margin-top: 2px;">Merit & staff testimonials</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        function updateClock() {
            const clockEl = document.getElementById('cpscl-dash-clock');
            const dateEl = document.getElementById('cpscl-dash-date');
            if (!clockEl) return;
            const now = new Date();
            clockEl.innerText = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            if (dateEl) dateEl.innerText = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        }
        updateClock();
        setInterval(updateClock, 1000);

        fetchLiveCounters();
    }

    async function fetchLiveCounters() {
        if (!db) return;
        try {
            const { ref, onValue } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js");

            // 1. Total Students
            onValue(ref(db, 'cpscl_students'), (snap) => {
                const data = snap.val() || {};
                const count = Array.isArray(data) ? data.filter(Boolean).length : Object.keys(data).length;
                const el = document.getElementById('stat-students-count');
                if (el) el.innerText = count.toLocaleString('en-US');
            });

            // 2. Total Faculty / Staff (Checks cpscl_teachers -> teachers -> cpscl_staff_directory)
            onValue(ref(db, 'cpscl_teachers'), (snap) => {
                let data = snap.val() || {};
                let count = Array.isArray(data) ? data.filter(Boolean).length : Object.keys(data).length;
                if (count === 0) {
                    onValue(ref(db, 'teachers'), (snap2) => {
                        let data2 = snap2.val() || {};
                        let count2 = Array.isArray(data2) ? data2.filter(Boolean).length : Object.keys(data2).length;
                        if (count2 === 0) {
                            onValue(ref(db, 'cpscl_staff_directory'), (snap3) => {
                                let data3 = snap3.val() || {};
                                let count3 = Array.isArray(data3) ? data3.filter(Boolean).length : Object.keys(data3).length;
                                const el = document.getElementById('stat-teachers-count');
                                if (el) el.innerText = count3.toLocaleString('en-US');
                            });
                        } else {
                            const el = document.getElementById('stat-teachers-count');
                            if (el) el.innerText = count2.toLocaleString('en-US');
                        }
                    });
                } else {
                    const el = document.getElementById('stat-teachers-count');
                    if (el) el.innerText = count.toLocaleString('en-US');
                }
            });

            // 3. Total Exams
            onValue(ref(db, 'cpscl_exams'), (snap) => {
                const data = snap.val() || {};
                const count = Array.isArray(data) ? data.filter(Boolean).length : Object.keys(data).length;
                const el = document.getElementById('stat-exams-count');
                if (el) el.innerText = count.toLocaleString('en-US');
            });

        } catch (e) {
            console.warn("Counters fetch notice:", e);
        }
    }

    window.cpTriggerMenuClick = function (keywords) {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;
        const links = Array.from(sidebar.querySelectorAll('a, button')).filter(el => !el.classList.contains('cp-perm-hidden'));
        for (const link of links) {
            const text = (link.innerText || '').toLowerCase();
            const oc = (link.getAttribute('onclick') || '').toLowerCase();
            const id = (link.id || '').toLowerCase();
            if (keywords.some(k => text.includes(k) || oc.includes(k) || id.includes(k))) {
                link.click();
                return;
            }
        }
        alert("Notice: You do not have permission for this module.");
    };

    // ========================================================================
    // 2. WHITE-LABEL UI & SIDEBAR ENSURER
    // ========================================================================
    const PORTAL_CSS = `
        <style id="portal-engine-styles">
            #login-section { display: none !important; }
            #cp-login-gateway {
                position: fixed; inset: 0; z-index: 99999;
                background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                display: flex; align-items: center; justify-content: center; padding: 20px;
                font-family: 'Segoe UI', system-ui, sans-serif;
            }
            #cp-login-card {
                background: #ffffff; width: 100%; max-width: 410px; border-radius: 18px;
                padding: 34px 30px; box-shadow: 0 25px 50px rgba(0,0,0,0.35); text-align: center;
            }
            .cp-input {
                width: 100%; box-sizing: border-box; padding: 11px 14px;
                border: 1.5px solid #cbd5e1; border-radius: 10px; font-size: 14px; outline: none; transition: 0.2s;
            }
            .cp-input:focus { border-color: var(--cp-theme, #059669); box-shadow: 0 0 0 3px rgba(5,150,105,0.12); }
            .cp-btn-primary {
                width: 100%; background: var(--cp-theme, #059669); color: #fff; border: none;
                padding: 12px; border-radius: 10px; font-size: 14px; font-weight: 700;
                cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px;
            }
            .cp-btn-primary:hover { filter: brightness(0.92); }
            .cp-modal-bg {
                position: fixed; inset: 0; background: rgba(15,23,42,0.65); backdrop-filter: blur(3px);
                z-index: 99998; display: none; align-items: center; justify-content: center; padding: 16px;
            }
            .cp-modal-bg.open { display: flex; }
            .cp-modal-box {
                background: #fff; width: 100%; max-width: 460px; border-radius: 16px;
                overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.25);
            }
            .cp-perm-hidden { display: none !important; }
        </style>
    `;

    function injectPortalUI() {
        const ld = document.getElementById('loader'); if (ld) ld.style.display = 'none';
        if (!document.getElementById('portal-engine-styles')) {
            document.head.insertAdjacentHTML('beforeend', PORTAL_CSS);
        }
        if (!document.getElementById('cp-login-gateway')) {
            const loginHtml = `
                <div id="cp-login-gateway">
                    <div id="cp-login-card">
                        <div id="cp-login-logo-wrap" style="margin-bottom: 14px; display: flex; justify-content: center;">
                            <div style="width: 64px; height: 64px; border-radius: 16px; background: var(--cp-theme, #059669); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 800;" id="cp-login-logo-fallback">
                                <i class="fa-solid fa-graduation-cap"></i>
                            </div>
                        </div>
                        <h2 id="cp-login-org-name" style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Portal Login</h2>
                        <p id="cp-login-org-tag" style="margin: 4px 0 22px 0; font-size: 13px; color: #64748b;">Sign in to continue</p>
                        <div id="cp-login-err" style="display: none; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 10px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; margin-bottom: 16px; text-align: left;"></div>
                        <form onsubmit="window.cpHandleLogin(event)" style="text-align: left;">
                            <div style="margin-bottom: 14px;">
                                <label style="display: block; font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 5px;">Username</label>
                                <input type="text" id="cp-auth-user" class="cp-input" placeholder="Enter username" required />
                            </div>
                            <div style="margin-bottom: 20px;">
                                <label style="display: block; font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 5px;">Password</label>
                                <input type="password" id="cp-auth-pass" class="cp-input" placeholder="Enter password" required />
                            </div>
                            <button type="submit" id="cp-btn-login" class="cp-btn-primary">
                                <i class="fa-solid fa-right-to-bracket"></i> Sign In
                            </button>
                        </form>
                    </div>
                </div>

                <div class="cp-modal-bg" id="cp-brand-modal" data-portal-safe="true">
                    <div class="cp-modal-box">
                        <div style="padding: 16px 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
                            <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #0f172a;">Portal Branding & Decoration</h3>
                            <button onclick="document.getElementById('cp-brand-modal').classList.remove('open')" style="border:none; background:none; font-size:20px; cursor:pointer;">&times;</button>
                        </div>
                        <form onsubmit="window.cpSaveSelfBranding(event)" style="padding: 20px;">
                            <div style="margin-bottom: 12px;"><label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Short Name</label><input type="text" id="cp-b-short" class="cp-input" required /></div>
                            <div style="margin-bottom: 12px;"><label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Full Institution Name</label><input type="text" id="cp-b-name" class="cp-input" required /></div>
                            <div style="margin-bottom: 12px;"><label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Tagline / Subtitle</label><input type="text" id="cp-b-tag" class="cp-input" /></div>
                            <div style="margin-bottom: 12px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Logo URL or Upload Image</label>
                                <div style="display:flex; gap:8px;">
                                    <input type="text" id="cp-b-logo" class="cp-input" placeholder="https://..." />
                                    <label style="background:#f1f5f9; border:1px solid #cbd5e1; padding:9px 12px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; white-space:nowrap;">Upload <input type="file" accept="image/*" style="display:none;" onchange="window.cpUploadLogo(this)" /></label>
                                </div>
                            </div>
                            <div style="margin-bottom: 18px;"><label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Theme Color</label><input type="color" id="cp-b-color" class="cp-input" style="height:38px; padding:3px;" /></div>
                            <button type="submit" class="cp-btn-primary" data-portal-safe="true">Save Changes</button>
                        </form>
                    </div>
                </div>

                <div class="cp-modal-bg" id="cp-pass-modal" data-portal-safe="true">
                    <div class="cp-modal-box">
                        <div style="padding: 16px 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
                            <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #0f172a;">Change Password</h3>
                            <button onclick="document.getElementById('cp-pass-modal').classList.remove('open')" style="border:none; background:none; font-size:20px; cursor:pointer;">&times;</button>
                        </div>
                        <form onsubmit="window.cpSaveSelfPassword(event)" style="padding: 20px;">
                            <div style="margin-bottom: 12px;"><label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">New Password</label><input type="password" id="cp-p1" class="cp-input" required minlength="4" /></div>
                            <div style="margin-bottom: 14px;"><label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Confirm Password</label><input type="password" id="cp-p2" class="cp-input" required minlength="4" /></div>
                            <div id="cp-p-msg" style="font-size:12px; margin-bottom:12px;"></div>
                            <button type="submit" class="cp-btn-primary" data-portal-safe="true">Update Password</button>
                        </form>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', loginHtml);
        }
    }

    function applyBranding(org) {
        if (!org) return;
        orgData = org;
        const theme = org.themeColor || '#059669';
        document.documentElement.style.setProperty('--cp-theme', theme);
        document.documentElement.style.setProperty('--primary-color', theme);

        const fav = document.getElementById('portal-favicon');
        if (fav && org.logoUrl) fav.href = org.logoUrl;
        document.title = `${org.shortName || org.name || 'Portal'} - ${org.tagline || 'Management'}`;

        const loginOrgName = document.getElementById('cp-login-org-name');
        const loginOrgTag = document.getElementById('cp-login-org-tag');
        const loginLogoWrap = document.getElementById('cp-login-logo-wrap');
        if (loginOrgName) loginOrgName.innerText = org.name || org.shortName || 'Portal';
        if (loginOrgTag) loginOrgTag.innerText = org.tagline || 'Sign in to your account';
        if (loginLogoWrap && org.logoUrl) {
            loginLogoWrap.innerHTML = `<img src="${org.logoUrl}" style="height:68px; max-width:180px; object-fit:contain; border-radius:12px;" />`;
        }

        const sbLogo = document.getElementById('portal-brand-logo');
        const sbShort = document.getElementById('portal-brand-short');
        const sbTag = document.getElementById('portal-brand-tagline');
        if (sbShort) sbShort.innerText = org.shortName || 'Portal';
        if (sbTag) sbTag.innerText = org.tagline || 'ERP System';
        if (sbLogo && org.logoUrl) { sbLogo.src = org.logoUrl; sbLogo.style.display = 'block'; }

        // Dynamic Top Welcome Header (No hardcoding!)
        const topW1 = document.getElementById('portal-top-welcome');
        if (topW1) topW1.innerText = `👋 Welcome to ${org.name || org.shortName || 'Portal'}`;
        const topW2 = document.getElementById('portal-top-welcome-alt');
        if (topW2) topW2.innerText = org.name || org.shortName || '';

        // Ensure Brand Logo always navigates to Dashboard
        const brandLogoWrapper = document.querySelector('.brand-logo');
        if (brandLogoWrapper) {
            brandLogoWrapper.style.cursor = 'pointer';
            brandLogoWrapper.onclick = () => { if (typeof window.switchMainTab === 'function') window.switchMainTab('dashboard'); };
        }

        const brandMenu = document.getElementById('cp-menu-branding');
        if (brandMenu) brandMenu.style.display = (org.allowBranding !== false) ? 'block' : 'none';
    }

    function ensureDashboardMenuInSidebar() {
        const menuList = document.querySelector('#sidebar .menu-list');
        if (!menuList) return;

        let dashLi = document.getElementById('menu-dash');
        if (!dashLi) {
            dashLi = document.createElement('li');
            dashLi.className = 'menu-item active';
            dashLi.id = 'menu-dash';
            dashLi.setAttribute('data-portal-safe', 'true');
            dashLi.innerHTML = `
                <a onclick="switchMainTab('dashboard')" data-portal-safe="true">
                    <span class="menu-link-inner"><i class="fa-solid fa-chart-pie"></i> <span>Dashboard</span></span>
                </a>
            `;
            menuList.insertBefore(dashLi, menuList.firstChild);
        } else {
            dashLi.setAttribute('data-portal-safe', 'true');
            dashLi.classList.remove('cp-perm-hidden');
            dashLi.style.display = '';
        }
    }

    function injectPortalAccountMenus() {
        const menuList = document.querySelector('#sidebar .menu-list');
        if (!menuList || document.getElementById('cp-menu-account')) return;
        const html = `
            <li class="menu-item" id="cp-menu-branding" data-portal-safe="true" style="display:none; margin-top: 12px; border-top: 1px solid rgba(0,0,0,0.06); padding-top: 8px;">
                <a onclick="window.cpOpenBrandingModal()" data-portal-safe="true"><span class="menu-link-inner"><i class="fa-solid fa-palette"></i> <span>Portal Branding</span></span></a>
            </li>
            <li class="menu-item" id="cp-menu-account" data-portal-safe="true">
                <a onclick="window.cpOpenPassModal()" data-portal-safe="true"><span class="menu-link-inner"><i class="fa-solid fa-key"></i> <span>Change Password</span></span></a>
            </li>
            <li class="menu-item" id="cp-menu-logout" data-portal-safe="true">
                <a onclick="window.cpLogout()" style="color:#ef4444;" data-portal-safe="true"><span class="menu-link-inner"><i class="fa-solid fa-right-from-bracket"></i> <span>Sign Out</span></span></a>
            </li>
        `;
        menuList.insertAdjacentHTML('beforeend', html);
    }

    function applySidebarPermissions() {
        ensureDashboardMenuInSidebar();
        if (!currentUserData) return;
        const perms = currentUserData.permissions || {};
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        const links = sidebar.querySelectorAll('a, button');

        links.forEach(el => {
            if (el.closest('[data-portal-safe="true"]') || el.hasAttribute('data-portal-safe')) return;
            const parentLi = el.closest('li');
            if (isDropdownLink(el, parentLi)) return;

            const modKey = getModuleKeyForElement(el);
            const hasView = !!(perms[modKey] && perms[modKey].view === true);
            const targetBox = parentLi || el;
            if (!hasView) {
                targetBox.classList.add('cp-perm-hidden');
            } else {
                targetBox.classList.remove('cp-perm-hidden');
                if (!el.dataset.cpTracked) {
                    el.dataset.cpTracked = '1';
                    el.addEventListener('click', () => {
                        activeModuleKey = modKey;
                        setTimeout(() => enforceWorkspaceActions(), 150);
                        setTimeout(() => enforceWorkspaceActions(), 600);
                    });
                }
            }
        });

        sidebar.querySelectorAll('ul.submenu-list, ul.trust-submenu-box').forEach(subUl => {
            const parentWrapper = subUl.closest('li');
            if (!parentWrapper || parentWrapper.hasAttribute('data-portal-safe')) return;
            const visibleChildren = Array.from(subUl.querySelectorAll('a, button')).filter(c => {
                const cLi = c.closest('li');
                return !c.classList.contains('cp-perm-hidden') && !(cLi && cLi.classList.contains('cp-perm-hidden'));
            });
            parentWrapper.classList.toggle('cp-perm-hidden', visibleChildren.length === 0);
        });

        if (!activeModuleKey) {
            const dashModKey = sanitizeKey('menu-dash');
            activeModuleKey = dashModKey;
        }

        enforceWorkspaceActions();
    }

    function enforceWorkspaceActions() {
        if (!currentUserData || !activeModuleKey) return;
        const p = (currentUserData.permissions && currentUserData.permissions[activeModuleKey]) || {
            view: false, add: false, edit: false, delete: false, print: false
        };
        const workspace = document.querySelector('.main-wrapper') || document.getElementById('dashboard-section') || document.body;
        const candidates = workspace.querySelectorAll('button, a.btn, input[type="submit"], input[type="button"], [role="button"], [onclick]');

        candidates.forEach(el => {
            if (el.closest('#sidebar') || el.closest('.top-navbar') || el.closest('[data-portal-safe="true"]') || el.hasAttribute('data-portal-safe')) return;
            const txt = ((el.innerText || el.value || '') + ' ' + (el.title || '') + ' ' + (el.getAttribute('aria-label') || '')).toLowerCase();
            const oc = (el.getAttribute('onclick') || '').toLowerCase();
            const combined = txt + ' ' + oc + ' ' + (el.innerHTML || '').toLowerCase();

            if (/\b(cancel|close|search|filter|view|back|prev|next|page|reset|refresh)\b/.test(txt) && !/\b(delete|edit|add|print)\b/.test(txt)) return;

            let hideIt = false;
            if (!p.delete && (/(\bdelete\b|\bdel\b|\bremove\b|\btrash\b|fa-trash|মুছুন|ডিলিট)/.test(combined))) hideIt = true;
            else if (!p.edit && (/(\bedit\b|\bupdate\b|\bmodify\b|fa-pen|fa-edit|সংশোধন|এডিট|আপডেট)/.test(combined))) hideIt = true;
            else if (!p.add && (/(\badd\b|\bcreate\b|\bsave\b|\bsubmit\b|\bimport\b|\bentry\b|fa-plus|fa-user-plus|fa-floppy-disk|যোগ|সংরক্ষণ)/.test(combined))) hideIt = true;
            else if (!p.print && (/(\bprint\b|\bexport\b|\bdownload\b|\bpdf\b|\bexcel\b|\bcsv\b|fa-print|fa-download|fa-file-excel|fa-file-pdf|প্রিন্ট|ডাউনলোড)/.test(combined))) hideIt = true;

            el.classList.toggle('cp-perm-hidden', hideIt);
        });
    }

    const originalPrint = window.print;
    window.print = function () {
        if (currentUserData && activeModuleKey) {
            const p = currentUserData.permissions && currentUserData.permissions[activeModuleKey];
            if (!p || !p.print) { alert("Access Denied: Print permission is disabled for this module."); return; }
        }
        originalPrint.call(window);
    };

    // ========================================================================
    // 3. INITIALIZATION & SESSION HANDLER
    // ========================================================================
    async function initPortal() {
        orgId = detectOrgId();
        injectPortalUI();

        try {
            const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
            const { getAuth, signInWithEmailAndPassword, onAuthStateChanged, updatePassword, signOut, setPersistence, browserSessionPersistence } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
            const { getDatabase, ref, onValue, get, update } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js");

            const firebaseConfig = {
                apiKey: "AIzaSyA1PhRiTkICNCd8sA4he3ZxKjHtIzM0d5E",
                authDomain: "mousumi-computer.firebaseapp.com",
                databaseURL: "https://mousumi-computer-default-rtdb.firebaseio.com",
                projectId: "mousumi-computer",
                storageBucket: "mousumi-computer.firebasestorage.app",
                messagingSenderId: "104820462623",
                appId: "1:104820462623:web:e3abae9533cc841463712a"
            };

            const app = getApps().find(a => a.name === "[DEFAULT]") || (getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig));
            auth = getAuth(app);
            if (window.location.protocol === 'file:') { try { await setPersistence(auth, browserSessionPersistence); } catch(e) {} }
            db = getDatabase(app);
            window.getDatabase = () => db;
            window.ref = ref;
            window.get = get;
            window.update = update;

            onValue(ref(db, `erp_tenant_system/tenants/${orgId}`), (snap) => {
                const org = snap.val();
                if (org) {
                    applyBranding(org);
                    if (org.status === 'suspended' && currentUserData) {
                        alert("⚠️ Portal access has been suspended.");
                        window.cpLogout();
                    }
                }
            });

            let __sessionStarted = false;
            onAuthStateChanged(auth, async (fbUser) => {
                if (__sessionStarted) return;
                const saved = localStorage.getItem(`cp_session_${orgId}`);
                if (saved && fbUser) {
                    try {
                        const parsed = JSON.parse(saved);
                        if (parsed && parsed.userId) {
                            __sessionStarted = true;
                            await startAuthenticatedSession(parsed.userId);
                        }
                    } catch (e) { localStorage.removeItem(`cp_session_${orgId}`); }
                }
            });

            window.cpHandleLogin = async function (e) {
                e.preventDefault();
                const uname = document.getElementById('cp-auth-user').value.trim().toLowerCase();
                const upass = document.getElementById('cp-auth-pass').value.trim();
                const errBox = document.getElementById('cp-login-err');
                const btn = document.getElementById('cp-btn-login');

                errBox.style.display = 'none'; btn.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';

                try {
                    const orgSnap = await get(ref(db, `erp_tenant_system/tenants/${orgId}`));
                    const org = orgSnap.val();
                    if (!org) throw new Error("Portal not configured. Contact system administrator.");
                    if (org.status === 'suspended') throw new Error("This portal is currently suspended.");

                    const vEmail = `${uname}.${orgId.toLowerCase()}@portal.erp`;
                    const authPass = upass.length < 6 ? upass + '_erp00' : upass;
                    try {
                        await signInWithEmailAndPassword(auth, vEmail, authPass);
                    } catch (authErr) {
                        throw new Error("Invalid username or password.");
                    }

                    const usersSnap = await get(ref(db, 'erp_tenant_system/users/' + orgId));
                    const users = usersSnap.val() || {};
                    let matchedUser = null;
                    Object.keys(users).forEach(k => {
                        const u = users[k];
                        if ((u.username || '').toLowerCase() === uname && u.password === upass) matchedUser = { ...u, userId: k };
                    });

                    if (!matchedUser) throw new Error("Invalid username or password.");
                    if (matchedUser.status === 'blocked') {
                        await signOut(auth);
                        throw new Error("Your account is blocked.");
                    }

                    __sessionStarted = true;
                    localStorage.setItem(`cp_session_${orgId}`, JSON.stringify({ userId: matchedUser.userId }));
                    await startAuthenticatedSession(matchedUser.userId);
                } catch (err) {
                    errBox.innerText = err.message; errBox.style.display = 'block';
                } finally {
                    btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
                }
            };

            async function startAuthenticatedSession(userId) {
                
                onValue(ref(db, 'erp_tenant_system/users/' + orgId + '/' + userId), (snap) => {
                    const user = snap.val();
                    if (!user || user.status === 'blocked') {
                        alert("⚠️ Access revoked or blocked."); window.cpLogout(); return;
                    }
                    currentUserData = { ...user, userId };
                    const gw = document.getElementById('cp-login-gateway'); if (gw) gw.style.display = 'none';
                    const dash = document.getElementById('dashboard-section'); if (dash) dash.style.display = 'block';

                    ensureDashboardMenuInSidebar();
                    injectPortalAccountMenus();
                    if (orgData) applyBranding(orgData);

                    renderDynamicAcademicDashboard();

                    if (typeof window.cpsclSyncStudents === 'function' && !window.__cpsclSyncedOnce) { window.__cpsclSyncedOnce = true; try { window.cpsclSyncStudents(); } catch (e) {} }
                    if (typeof window.erpInitRealtimeSync === 'function' && !window.__erpSyncedOnce) {
                        window.__erpSyncedOnce = true;
                        try { window.erpInitRealtimeSync(); } catch (e) {}
                    }
                    applySidebarPermissions();
                });

                const sidebar = document.getElementById('sidebar');
                if (sidebar) new MutationObserver(() => applySidebarPermissions()).observe(sidebar, { childList: true, subtree: true });
                const mainWrap = document.querySelector('.main-wrapper') || document.body;
                new MutationObserver(() => enforceWorkspaceActions()).observe(mainWrap, { childList: true, subtree: true });
            }

            window.cpLogout = async function () { localStorage.removeItem(`cp_session_${orgId}`); try { await signOut(auth); } catch(e) {} window.location.reload(); };
            window.cpOpenBrandingModal = function () {
                if (!orgData) return;
                document.getElementById('cp-b-short').value = orgData.shortName || '';
                document.getElementById('cp-b-name').value = orgData.name || '';
                document.getElementById('cp-b-tag').value = orgData.tagline || '';
                document.getElementById('cp-b-logo').value = orgData.logoUrl || '';
                document.getElementById('cp-b-color').value = orgData.themeColor || '#059669';
                document.getElementById('cp-brand-modal').classList.add('open');
            };
            window.cpUploadLogo = function (input) {
                const file = input.files && input.files[0]; if (!file) return;
                const reader = new FileReader();
                reader.onload = function (e) {
                    const img = new Image();
                    img.onload = function () {
                        const canvas = document.createElement('canvas'); const max = 180;
                        let w = img.width, h = img.height;
                        if (w > h) { if (w > max) { h *= max / w; w = max; } } else { if (h > max) { w *= max / h; h = max; } }
                        canvas.width = w; canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        document.getElementById('cp-b-logo').value = canvas.toDataURL('image/png');
                    };
                    img.src = e.target.result;
                };
                reader.readAsDataURL(file);
            };
            window.cpSaveSelfBranding = async function (e) {
                e.preventDefault();
                if (!db || !orgData || orgData.allowBranding === false) return;
                await update(ref(db, `erp_tenant_system/tenants/${orgId}`), {
                    shortName: document.getElementById('cp-b-short').value.trim(),
                    name: document.getElementById('cp-b-name').value.trim(),
                    tagline: document.getElementById('cp-b-tag').value.trim(),
                    logoUrl: document.getElementById('cp-b-logo').value.trim(),
                    themeColor: document.getElementById('cp-b-color').value,
                    updatedAt: Date.now()
                });
                document.getElementById('cp-brand-modal').classList.remove('open');
            };
            window.cpOpenPassModal = function () {
                document.getElementById('cp-p1').value = ''; document.getElementById('cp-p2').value = '';
                document.getElementById('cp-p-msg').innerHTML = '';
                document.getElementById('cp-pass-modal').classList.add('open');
            };
            window.cpSaveSelfPassword = async function (e) {
                e.preventDefault();
                const p1 = document.getElementById('cp-p1').value.trim(), p2 = document.getElementById('cp-p2').value.trim();
                const msg = document.getElementById('cp-p-msg');
                if (p1 !== p2) { msg.innerHTML = '<span style="color:#ef4444;">Passwords do not match.</span>'; return; }
                if (currentUserData && db) {
                    const newAuthP = p1.length < 6 ? p1 + '_erp00' : p1; if (auth.currentUser) { try { await updatePassword(auth.currentUser, newAuthP); } catch(e) {} } await update(ref(db, 'erp_tenant_system/users/' + orgId + '/' + currentUserData.userId), { password: p1, updatedAt: Date.now() });
                    msg.innerHTML = '<span style="color:#16a34a; font-weight:700;">Password updated!</span>';
                    setTimeout(() => document.getElementById('cp-pass-modal').classList.remove('open'), 1000);
                }
            };
        } catch (err) { console.error("Portal Engine Error:", err); }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPortal);
    else initPortal();
})();

