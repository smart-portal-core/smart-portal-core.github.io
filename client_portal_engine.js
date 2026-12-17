// ============================================================================
// WHITE-LABEL CLIENT PORTAL ENGINE (ZERO HARDCODING & GRANULAR PERMISSIONS)
// ============================================================================
(function () {
    "use strict";

    let db = null;
    let auth = null;
    let orgId = null;
    let orgData = null;
    let currentUserData = null;
    let activeModuleKey = null;

    // Detect Organization ID from URL hostname (e.g. cpscl.github.io -> cpscl) or fallback
    function detectOrgId() {
        const host = window.location.hostname || '';
        if (host && host.includes('.github.io')) {
            const sub = host.split('.')[0].toLowerCase();
            if (sub && sub !== 'www') return sub;
        }
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('org')) return urlParams.get('org').toLowerCase();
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
    // 1. WHITE-LABEL UI OVERLAY (LOGIN GATEWAY, BRANDING, ACCOUNT TOOLS)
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
                padding: 34px 30px; box-shadow: 0 25px 50px rgba(0,0,0,0.35);
                text-align: center;
            }
            .cp-input {
                width: 100%; box-sizing: border-box; padding: 11px 14px;
                border: 1.5px solid #cbd5e1; border-radius: 10px; font-size: 14px; outline: none;
                transition: 0.2s;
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
        if (!document.getElementById('portal-engine-styles')) {
            document.head.insertAdjacentHTML('beforeend', PORTAL_CSS);
        }

        if (!document.getElementById('cp-login-gateway')) {
            const loginHtml = `
                <div id="cp-login-gateway">
                    <div id="cp-login-card">
                        <div id="cp-login-logo-wrap" style="margin-bottom: 14px; display: flex; justify-content: center;">
                            <div style="width: 64px; height: 64px; border-radius: 16px; background: var(--cp-theme, #059669); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 800;" id="cp-login-logo-fallback">
                                <i class="fa-solid fa-building"></i>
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

                <!-- CLIENT SELF-DECORATION MODAL -->
                <div class="cp-modal-bg" id="cp-brand-modal" data-portal-safe="true">
                    <div class="cp-modal-box">
                        <div style="padding: 16px 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
                            <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #0f172a;">Portal Branding & Decoration</h3>
                            <button onclick="document.getElementById('cp-brand-modal').classList.remove('open')" style="border:none; background:none; font-size:20px; cursor:pointer;">&times;</button>
                        </div>
                        <form onsubmit="window.cpSaveSelfBranding(event)" style="padding: 20px;">
                            <div style="margin-bottom: 12px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Short Name</label>
                                <input type="text" id="cp-b-short" class="cp-input" required />
                            </div>
                            <div style="margin-bottom: 12px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Full Institution Name</label>
                                <input type="text" id="cp-b-name" class="cp-input" required />
                            </div>
                            <div style="margin-bottom: 12px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Tagline / Subtitle</label>
                                <input type="text" id="cp-b-tag" class="cp-input" />
                            </div>
                            <div style="margin-bottom: 12px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Logo URL or Upload Image</label>
                                <div style="display:flex; gap:8px;">
                                    <input type="text" id="cp-b-logo" class="cp-input" placeholder="https://..." />
                                    <label style="background:#f1f5f9; border:1px solid #cbd5e1; padding:9px 12px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; white-space:nowrap;">
                                        Upload <input type="file" accept="image/*" style="display:none;" onchange="window.cpUploadLogo(this)" />
                                    </label>
                                </div>
                            </div>
                            <div style="margin-bottom: 18px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Theme Color</label>
                                <input type="color" id="cp-b-color" class="cp-input" style="height:38px; padding:3px;" />
                            </div>
                            <button type="submit" class="cp-btn-primary" data-portal-safe="true">Save Changes</button>
                        </form>
                    </div>
                </div>

                <!-- CLIENT CHANGE PASSWORD MODAL -->
                <div class="cp-modal-bg" id="cp-pass-modal" data-portal-safe="true">
                    <div class="cp-modal-box">
                        <div style="padding: 16px 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
                            <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #0f172a;">Change Password</h3>
                            <button onclick="document.getElementById('cp-pass-modal').classList.remove('open')" style="border:none; background:none; font-size:20px; cursor:pointer;">&times;</button>
                        </div>
                        <form onsubmit="window.cpSaveSelfPassword(event)" style="padding: 20px;">
                            <div style="margin-bottom: 12px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">New Password</label>
                                <input type="password" id="cp-p1" class="cp-input" required minlength="4" />
                            </div>
                            <div style="margin-bottom: 14px;">
                                <label style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">Confirm Password</label>
                                <input type="password" id="cp-p2" class="cp-input" required minlength="4" />
                            </div>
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

        // Update browser tab title
        document.title = `${org.shortName || org.name || 'Portal'} - ${org.tagline || 'Management'}`;

        // Update Login Card branding
        const loginOrgName = document.getElementById('cp-login-org-name');
        const loginOrgTag = document.getElementById('cp-login-org-tag');
        const loginLogoWrap = document.getElementById('cp-login-logo-wrap');
        if (loginOrgName) loginOrgName.innerText = org.name || org.shortName || 'Portal';
        if (loginOrgTag) loginOrgTag.innerText = org.tagline || 'Sign in to your account';
        if (loginLogoWrap && org.logoUrl) {
            loginLogoWrap.innerHTML = `<img src="${org.logoUrl}" style="height:68px; max-width:180px; object-fit:contain; border-radius:12px;" />`;
        }

        // Update Sidebar Brand Logo & Name
        const sbLogo = document.getElementById('portal-brand-logo');
        const sbShort = document.getElementById('portal-brand-short');
        const sbTag = document.getElementById('portal-brand-tagline');
        if (sbShort) sbShort.innerText = org.shortName || 'Portal';
        if (sbTag) sbTag.innerText = org.tagline || 'ERP System';
        if (sbLogo && org.logoUrl) {
            sbLogo.src = org.logoUrl;
            sbLogo.style.display = 'block';
        }

        // Show/Hide self-branding button based on Super Admin permission
        const brandMenu = document.getElementById('cp-menu-branding');
        if (brandMenu) {
            brandMenu.style.display = (org.allowBranding !== false) ? 'block' : 'none';
        }
    }

    function injectPortalAccountMenus() {
        const menuList = document.querySelector('#sidebar .menu-list');
        if (!menuList || document.getElementById('cp-menu-account')) return;

        const html = `
            <li class="menu-item" id="cp-menu-branding" data-portal-safe="true" style="display:none; margin-top: 12px; border-top: 1px solid rgba(0,0,0,0.06); padding-top: 8px;">
                <a onclick="window.cpOpenBrandingModal()" data-portal-safe="true">
                    <span class="menu-link-inner"><i class="fa-solid fa-palette"></i> <span>Portal Branding</span></span>
                </a>
            </li>
            <li class="menu-item" id="cp-menu-account" data-portal-safe="true">
                <a onclick="window.cpOpenPassModal()" data-portal-safe="true">
                    <span class="menu-link-inner"><i class="fa-solid fa-key"></i> <span>Change Password</span></span>
                </a>
            </li>
            <li class="menu-item" id="cp-menu-logout" data-portal-safe="true">
                <a onclick="window.cpLogout()" style="color:#ef4444;" data-portal-safe="true">
                    <span class="menu-link-inner"><i class="fa-solid fa-right-from-bracket"></i> <span>Sign Out</span></span>
                </a>
            </li>
        `;
        menuList.insertAdjacentHTML('beforeend', html);
    }

    // ========================================================================
    // 2. SIDEBAR PERMISSION ENFORCER & ACTIVE MODULE TRACKER
    // ========================================================================
    function applySidebarPermissions() {
        if (!currentUserData) return;
        const perms = currentUserData.permissions || {};
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        const links = sidebar.querySelectorAll('a, button');
        let firstAllowedLink = null;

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
                if (!firstAllowedLink) firstAllowedLink = el;
                // Attach click tracker to remember which module is active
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

        // Hide empty dropdown parent categories whose submenus are all hidden
        sidebar.querySelectorAll('ul.submenu-list, ul.trust-submenu-box').forEach(subUl => {
            const parentWrapper = subUl.closest('li');
            if (!parentWrapper || parentWrapper.hasAttribute('data-portal-safe')) return;
            const visibleChildren = Array.from(subUl.querySelectorAll('a, button')).filter(c => {
                const cLi = c.closest('li');
                return !c.classList.contains('cp-perm-hidden') && !(cLi && cLi.classList.contains('cp-perm-hidden'));
            });
            if (visibleChildren.length === 0) {
                parentWrapper.classList.add('cp-perm-hidden');
            } else {
                parentWrapper.classList.remove('cp-perm-hidden');
            }
        });

        // Auto-open first allowed module if dashboard itself is not allowed
        if (!activeModuleKey && firstAllowedLink) {
            const dashModKey = sanitizeKey('menu-dash');
            if (!(perms[dashModKey] && perms[dashModKey].view)) {
                setTimeout(() => firstAllowedLink.click(), 300);
            } else {
                activeModuleKey = dashModKey;
            }
        }

        enforceWorkspaceActions();
    }

    // ========================================================================
    // 3. UNIVERSAL GRANULAR ACTION GUARD (ADD / EDIT / DELETE / PRINT)
    // ========================================================================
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
            const iconHtml = (el.innerHTML || '').toLowerCase();
            const combined = txt + ' ' + oc + ' ' + iconHtml;

            // Skip modal close / cancel / search / view / pagination buttons
            if (/\b(cancel|close|search|filter|view|back|prev|next|page|reset|refresh)\b/.test(txt) && !/\b(delete|edit|add|print)\b/.test(txt)) {
                return;
            }

            let hideIt = false;
            if (!p.delete && (/(\bdelete\b|\bdel\b|\bremove\b|\btrash\b|fa-trash|মুছুন|ডিলিট)/.test(combined))) {
                hideIt = true;
            } else if (!p.edit && (/(\bedit\b|\bupdate\b|\bmodify\b|fa-pen|fa-edit|সংশোধন|এডিট|আপডেট)/.test(combined))) {
                hideIt = true;
            } else if (!p.add && (/(\badd\b|\bcreate\b|\bsave\b|\bsubmit\b|\bimport\b|\bentry\b|fa-plus|fa-user-plus|fa-floppy-disk|যোগ|সংরক্ষণ)/.test(combined))) {
                hideIt = true;
            } else if (!p.print && (/(\bprint\b|\bexport\b|\bdownload\b|\bpdf\b|\bexcel\b|\bcsv\b|fa-print|fa-download|fa-file-excel|fa-file-pdf|প্রিন্ট|ডাউনলোড)/.test(combined))) {
                hideIt = true;
            }

            if (hideIt) {
                el.classList.add('cp-perm-hidden');
            } else {
                el.classList.remove('cp-perm-hidden');
            }
        });
    }

    // Intercept window.print if print permission is false
    const originalPrint = window.print;
    window.print = function () {
        if (currentUserData && activeModuleKey) {
            const p = currentUserData.permissions && currentUserData.permissions[activeModuleKey];
            if (!p || !p.print) {
                alert("Access Denied: Print permission is disabled for this module.");
                return;
            }
        }
        originalPrint.call(window);
    };

    // ========================================================================
    // 4. INITIALIZATION & AUTHENTICATION
    // ========================================================================
    async function initPortal() {
        orgId = detectOrgId();
        injectPortalUI();

        try {
            const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
            const { getAuth, signInAnonymously } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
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

            const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
            auth = getAuth(app);
            db = getDatabase(app);

            // Listen to Organization Branding & Status in Real-Time
            onValue(ref(db, `erp_tenant_system/tenants/${orgId}`), (snap) => {
                const org = snap.val();
                if (org) {
                    applyBranding(org);
                    if (org.status === 'suspended' && currentUserData) {
                        alert("⚠️ Portal access has been suspended by the system administrator.");
                        window.cpLogout();
                    }
                }
            });

            // Restore existing session if logged in
            const saved = localStorage.getItem(`cp_session_${orgId}`);
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    if (parsed && parsed.userId) {
                        await startAuthenticatedSession(parsed.userId, signInAnonymously);
                    }
                } catch (e) { localStorage.removeItem(`cp_session_${orgId}`); }
            }

            // Login Handler
            window.cpHandleLogin = async function (e) {
                e.preventDefault();
                const uname = document.getElementById('cp-auth-user').value.trim().toLowerCase();
                const upass = document.getElementById('cp-auth-pass').value.trim();
                const errBox = document.getElementById('cp-login-err');
                const btn = document.getElementById('cp-btn-login');

                errBox.style.display = 'none';
                btn.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';

                try {
                    const orgSnap = await get(ref(db, `erp_tenant_system/tenants/${orgId}`));
                    const org = orgSnap.val();
                    if (!org) {
                        throw new Error("Portal not configured. Contact system administrator.");
                    }
                    if (org.status === 'suspended') {
                        throw new Error("This portal is currently suspended.");
                    }

                    const usersSnap = await get(ref(db, `erp_tenant_system/users/${orgId}`));
                    const users = usersSnap.val() || {};
                    let matchedUser = null;

                    Object.keys(users).forEach(k => {
                        const u = users[k];
                        if ((u.username || '').toLowerCase() === uname && u.password === upass) {
                            matchedUser = { ...u, userId: k };
                        }
                    });

                    if (!matchedUser) {
                        throw new Error("Invalid username or password.");
                    }
                    if (matchedUser.status === 'blocked') {
                        throw new Error("Your account is blocked. Contact administrator.");
                    }

                    localStorage.setItem(`cp_session_${orgId}`, JSON.stringify({ userId: matchedUser.userId }));
                    await startAuthenticatedSession(matchedUser.userId, signInAnonymously);

                } catch (err) {
                    errBox.innerText = err.message;
                    errBox.style.display = 'block';
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
                }
            };

            async function startAuthenticatedSession(userId, signInAnonymouslyFn) {
                // Attempt silent anonymous auth for any Firebase rules needing auth != null
                try { if (!auth.currentUser) await signInAnonymouslyFn(auth); } catch (e) {}

                onValue(ref(db, `erp_tenant_system/users/${orgId}/${userId}`), (snap) => {
                    const user = snap.val();
                    if (!user || user.status === 'blocked') {
                        alert("⚠️ Your access has been revoked or blocked.");
                        window.cpLogout();
                        return;
                    }
                    currentUserData = { ...user, userId };

                    // Show dashboard, hide login
                    const gw = document.getElementById('cp-login-gateway');
                    if (gw) gw.style.display = 'none';
                    const dash = document.getElementById('dashboard-section');
                    if (dash) dash.style.display = 'block';

                    injectPortalAccountMenus();
                    if (orgData) applyBranding(orgData);

                    if (typeof window.erpInitRealtimeSync === 'function' && !window.__erpSyncedOnce) {
                        window.__erpSyncedOnce = true;
                        try { window.erpInitRealtimeSync(); } catch (e) {}
                    }

                    applySidebarPermissions();
                });

                // Watch DOM changes to keep permissions enforced on async modules & modals
                const sidebar = document.getElementById('sidebar');
                if (sidebar) {
                    const sbObs = new MutationObserver(() => applySidebarPermissions());
                    sbObs.observe(sidebar, { childList: true, subtree: true });
                }
                const mainWrap = document.querySelector('.main-wrapper') || document.body;
                const actObs = new MutationObserver(() => enforceWorkspaceActions());
                actObs.observe(mainWrap, { childList: true, subtree: true });
            }

            window.cpLogout = function () {
                localStorage.removeItem(`cp_session_${orgId}`);
                window.location.reload();
            };

            // Self-Decoration Modal Handlers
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
                const file = input.files && input.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = function (e) {
                    const img = new Image();
                    img.onload = function () {
                        const canvas = document.createElement('canvas');
                        const max = 180;
                        let w = img.width, h = img.height;
                        if (w > h) { if (w > max) { h *= max / w; w = max; } }
                        else { if (h > max) { w *= max / h; h = max; } }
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
                document.getElementById('cp-p1').value = '';
                document.getElementById('cp-p2').value = '';
                document.getElementById('cp-p-msg').innerHTML = '';
                document.getElementById('cp-pass-modal').classList.add('open');
            };

            window.cpSaveSelfPassword = async function (e) {
                e.preventDefault();
                const p1 = document.getElementById('cp-p1').value.trim();
                const p2 = document.getElementById('cp-p2').value.trim();
                const msg = document.getElementById('cp-p-msg');
                if (p1 !== p2) {
                    msg.innerHTML = '<span style="color:#ef4444;">Passwords do not match.</span>';
                    return;
                }
                if (currentUserData && db) {
                    await update(ref(db, `erp_tenant_system/users/${orgId}/${currentUserData.userId}`), {
                        password: p1,
                        updatedAt: Date.now()
                    });
                    msg.innerHTML = '<span style="color:#16a34a; font-weight:700;">Password updated!</span>';
                    setTimeout(() => document.getElementById('cp-pass-modal').classList.remove('open'), 1000);
                }
            };

        } catch (err) {
            console.error("Portal Engine Error:", err);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPortal);
    } else {
        initPortal();
    }
})();