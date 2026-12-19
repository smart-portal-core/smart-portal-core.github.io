// ============================================================================
// LEAN WHITE-LABEL CLIENT PORTAL ENGINE (ZERO BLOAT, ZERO DEFAULT UI)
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
        if (urlParams.get('tenant')) return urlParams.get('tenant').toLowerCase();
        if (window.PORTAL_FORCED_ORG_ID) return window.PORTAL_FORCED_ORG_ID.toLowerCase();
        const host = window.location.hostname || '';
        if (host && host.includes('.github.io')) {
            const sub = host.split('.')[0].toLowerCase();
            if (sub && sub !== 'www') return sub;
        }
        return (window.PORTAL_DEFAULT_ORG_ID || 'cpscledu').toLowerCase();
    }

    function sanitizeKey(str) {
        return String(str || '').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    }

    function getModuleKeyForElement(el) {
        if (!el) return null;
        if (el.id) return el.id;
        const a = el.querySelector('a');
        const span = a ? (a.querySelector('span') || a) : el;
        return sanitizeKey(span ? span.textContent.trim() : '');
    }

    const CORE_STYLE = `
        <style id="portal-engine-styles">
            .cp-perm-hidden { display: none !important; }
            #cp-login-gateway {
                position: fixed; inset: 0; z-index: 99999; background: #0f172a;
                display: flex; align-items: center; justify-content: center; padding: 20px;
            }
            .dashboard-layout { display: flex !important; min-height: 100vh !important; width: 100% !important; }
            .main-wrapper { flex: 1 !important; min-width: 0 !important; display: flex !important; flex-direction: column !important; background: #f8fafc; }
            #dashboard-view.active { display: block !important; width: 100% !important; padding: 24px; box-sizing: border-box; }
        </style>
    `;

    function applySidebarBranding(org) {
        if (!org) return;
        if (org.name) document.title = org.name;
        const logoImg = document.getElementById('portal-brand-logo');
        if (logoImg && org.logoUrl) {
            logoImg.src = org.logoUrl;
            logoImg.style.display = 'block';
        }
        const shortEl = document.getElementById('portal-brand-short');
        if (shortEl && org.shortName) shortEl.innerText = org.shortName;
        const tagEl = document.getElementById('portal-brand-tagline');
        if (tagEl && org.tagline) tagEl.innerText = org.tagline;
    }

    function applySidebarPermissions() {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar || !currentUserData) return;
        const perms = currentUserData.permissions || {};

        sidebar.querySelectorAll('.menu-item').forEach(li => {
            if (li.id === 'menu-dash') { li.classList.remove('cp-perm-hidden'); return; }
            const subItems = li.querySelectorAll('.submenu-item');
            if (subItems.length > 0) {
                let visibleSubCount = 0;
                subItems.forEach(sub => {
                    const key = getModuleKeyForElement(sub);
                    const allowed = !!(perms[key] && perms[key].view);
                    sub.classList.toggle('cp-perm-hidden', !allowed);
                    if (allowed) visibleSubCount++;
                });
                const parentKey = getModuleKeyForElement(li);
                const parentAllowed = !!(perms[parentKey] && perms[parentKey].view) || visibleSubCount > 0;
                li.classList.toggle('cp-perm-hidden', !parentAllowed);
            } else {
                const key = getModuleKeyForElement(li);
                const allowed = !!(perms[key] && perms[key].view);
                li.classList.toggle('cp-perm-hidden', !allowed);
            }
        });
    }

    function enforceWorkspaceActions() {
        if (!currentUserData || !activeModuleKey) return;
        const p = (currentUserData.permissions && currentUserData.permissions[activeModuleKey]) || { view: true, add: false, edit: false, delete: false, print: false };
        const mainArea = document.querySelector('.main-wrapper') || document.body;
        mainArea.querySelectorAll('button, a.btn, input[type="submit"]').forEach(btn => {
            if (btn.closest('#custom-header-slot') || btn.closest('#sidebar')) return;
            const txt = (btn.textContent || '').toLowerCase();
            if (!p.add && (txt.includes('add') || txt.includes('create') || txt.includes('save') || txt.includes('new'))) btn.classList.add('cp-perm-hidden');
            if (!p.edit && (txt.includes('edit') || txt.includes('update'))) btn.classList.add('cp-perm-hidden');
            if (!p.delete && (txt.includes('delete') || txt.includes('remove'))) btn.classList.add('cp-perm-hidden');
            if (!p.print && (txt.includes('print') || txt.includes('pdf') || txt.includes('export'))) btn.classList.add('cp-perm-hidden');
        });
    }

    window.cpTriggerMenuClick = function (keywords) {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;
        const links = sidebar.querySelectorAll('a[onclick]');
        for (const a of links) {
            const li = a.closest('li');
            if (li && li.classList.contains('cp-perm-hidden')) continue;
            const text = (a.textContent + ' ' + (a.getAttribute('onclick') || '')).toLowerCase();
            if (keywords.some(k => text.includes(k.toLowerCase()))) {
                a.click();
                return;
            }
        }
    };

    async function initCorePortal() {
        orgId = detectOrgId();
        const ld = document.getElementById('loader'); if (ld) ld.style.display = 'none';
        if (!document.getElementById('portal-engine-styles')) document.head.insertAdjacentHTML('beforeend', CORE_STYLE);

        if (!document.getElementById('cp-login-gateway')) {
            document.body.insertAdjacentHTML('afterbegin', '<div id="cp-login-gateway"></div>');
        }

        const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
        const { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
        const { getDatabase, ref, get, update, onValue } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js");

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
        const app = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getDatabase(app);

        window.getDatabase = () => db;
        window.ref = ref;
        window.get = get;
        window.update = update;

        // প্রতিষ্ঠানের তথ্য আনা এবং কাস্টম লগইন লোড করা
        try {
            const orgSnap = await get(ref(db, 'erp_tenant_system/tenants/' + orgId));
            orgData = orgSnap.val();
        } catch(e) {}

        // সাইডবার ক্লিকে অ্যাক্টিভ মডিউল ট্র্যাক করা
        document.addEventListener('click', (e) => {
            const a = e.target.closest('#sidebar a');
            if (a) {
                const li = a.closest('li');
                if (li) activeModuleKey = getModuleKeyForElement(li);
                setTimeout(enforceWorkspaceActions, 100);
            }
        });

        let __sessionStarted = false;

        async function startAuthenticatedSession(userId) {
            onValue(ref(db, 'erp_tenant_system/users/' + orgId + '/' + userId), (snap) => {
                const user = snap.val();
                if (!user || user.status === 'blocked') {
                    window.cpLogout(); return;
                }
                currentUserData = { ...user, userId };
                applySidebarBranding(orgData);

                const dashView = document.getElementById('dashboard-view');
                const headerSlot = document.getElementById('custom-header-slot');
                if (dashView && !dashView.dataset.customMounted) {
                    dashView.dataset.customMounted = 'true';
                    dashView.innerHTML = '';
                    const dashFile = (orgData && orgData.dashboard_file) ? orgData.dashboard_file : (orgId + '_dashboard.js');
                    const ds = document.createElement('script');
                    ds.src = 'https://smart-portal-core.github.io/' + dashFile + '?v=' + Date.now();
                    ds.onload = () => {
                        if (typeof window.renderCustomDashboard === 'function') {
                            window.renderCustomDashboard(headerSlot, dashView, orgData, currentUserData);
                        }
                        const gw = document.getElementById('cp-login-gateway'); if (gw) gw.style.display = 'none';
                        const dash = document.getElementById('dashboard-section'); if (dash) dash.style.display = 'block';
                    };
                    document.body.appendChild(ds);
                }

                if (typeof window.cpsclSyncStudents === 'function' && !window.__cpsclSyncedOnce) { window.__cpsclSyncedOnce = true; try { window.cpsclSyncStudents(); } catch (e) {} }
                if (typeof window.erpInitRealtimeSync === 'function' && !window.__erpSyncedOnce) { window.__erpSyncedOnce = true; try { window.erpInitRealtimeSync(); } catch (e) {} }
                applySidebarPermissions();
            });

            const sidebar = document.getElementById('sidebar');
            if (sidebar) new MutationObserver(() => applySidebarPermissions()).observe(sidebar, { childList: true, subtree: true });
            const mainWrap = document.querySelector('.main-wrapper') || document.body;
            new MutationObserver(() => enforceWorkspaceActions()).observe(mainWrap, { childList: true, subtree: true });
        }

        onAuthStateChanged(auth, async (fbUser) => {
            if (__sessionStarted) return;
            const saved = localStorage.getItem('cp_session_' + orgId);
            if (saved && fbUser) {
                try {
                    const parsed = JSON.parse(saved);
                    if (parsed && parsed.userId) {
                        __sessionStarted = true;
                        await startAuthenticatedSession(parsed.userId);
                        return;
                    }
                } catch (e) { localStorage.removeItem('cp_session_' + orgId); }
            }
            // সেশন না থাকলে সরাসরি কাস্টম লগইন লোড করা
            const loginFile = (orgData && orgData.login_file) ? orgData.login_file : (orgId + '_login.js');
            if (!document.getElementById('cp-custom-login-script')) {
                const ls = document.createElement('script');
                ls.id = 'cp-custom-login-script';
                ls.src = 'https://smart-portal-core.github.io/' + loginFile + '?v=' + Date.now();
                ls.onload = () => {
                    if (typeof window.renderCustomLogin === 'function') {
                        window.renderCustomLogin(document.getElementById('cp-login-gateway'), orgData);
                    }
                };
                document.body.appendChild(ls);
            }
        });

        window.cpHandleLogin = async function (e) {
            e.preventDefault();
            const uname = document.getElementById('cp-auth-user').value.trim().toLowerCase();
            const upass = document.getElementById('cp-auth-pass').value.trim();
            const errBox = document.getElementById('cp-login-err');
            const btn = document.getElementById('cp-btn-login');

            errBox.style.display = 'none'; btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> যাচাই হচ্ছে...';

            try {
                if (!orgData) {
                    const orgSnap = await get(ref(db, 'erp_tenant_system/tenants/' + orgId));
                    orgData = orgSnap.val();
                }
                if (!orgData) throw new Error("প্রতিষ্ঠানের তথ্য পাওয়া যায়নি।");
                if (orgData.status === 'suspended') throw new Error("পোর্টালটি সাময়িকভাবে স্থগিত আছে।");

                const vEmail = uname + '.' + orgId.toLowerCase() + '@portal.erp';
                const authPass = upass.length < 6 ? upass + '_erp00' : upass;
                try {
                    await signInWithEmailAndPassword(auth, vEmail, authPass);
                } catch (authErr) {
                    throw new Error("ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়!");
                }

                const usersSnap = await get(ref(db, 'erp_tenant_system/users/' + orgId));
                const users = usersSnap.val() || {};
                let matchedUser = null;
                Object.keys(users).forEach(k => {
                    const u = users[k];
                    if ((u.username || '').toLowerCase() === uname && u.password === upass) matchedUser = { ...u, userId: k };
                });

                if (!matchedUser) throw new Error("ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়!");
                if (matchedUser.status === 'blocked') {
                    await signOut(auth);
                    throw new Error("আপনার একাউন্টটি ব্লক করা হয়েছে।");
                }

                __sessionStarted = true;
                localStorage.setItem('cp_session_' + orgId, JSON.stringify({ userId: matchedUser.userId }));
                await startAuthenticatedSession(matchedUser.userId);
            } catch (err) {
                errBox.innerText = err.message; errBox.style.display = 'block';
                btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> লগইন করুন';
            }
        };

        window.cpLogout = async function () {
            localStorage.removeItem('cp_session_' + orgId);
            try { await signOut(auth); } catch(e) {}
            window.location.reload();
        };
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCorePortal);
    else initCorePortal();
})();