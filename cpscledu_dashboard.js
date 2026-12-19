// =========================================================
// CPSCL Dedicated Dashboard & Dynamic Permitted Sidebar
// =========================================================
window.initTenantDashboard = async function(container, tenant, user) {
    const tenantId = window.__TENANT_ID || 'cpscledu';
    const tenantName = tenant.name || 'Cantonment Public School and College, Lalmonirhat';
    const tenantLogo = tenant.logoUrl || tenant.logo || '';
    const themeColor = tenant.themeColor || '#059669';
    const displayName = user.fullName || user.name || user.username;
    const userPerms = user.permissions || {};

    // গ্লোবাল পারমিশন হেল্পার (মডিউলগুলোর ভেতরে অ্যাকশন কন্ট্রোলের জন্য)
    window.__USER_PERMISSIONS = userPerms;
    window.hasPerm = function(modKey, action = 'view') {
        return !!(userPerms[modKey] && userPerms[modKey][action]);
    };

    container.innerHTML = `
        <div style="display: flex; min-height: 100vh; background: #f8fafc;">
            <!-- ইউনিফাইড সুপার-এডমিন স্টাইল সাইডবার -->
            <aside class="sidebar" style="width: 270px; background: #0f172a; color: #f8fafc; display: flex; flex-direction: column; flex-shrink: 0; box-shadow: 4px 0 10px rgba(0,0,0,0.05); z-index: 100;">
                <div style="padding: 20px 16px; border-bottom: 1px solid #1e293b; display: flex; align-items: center; gap: 12px;">
                    ${tenantLogo ? `<img src="${tenantLogo}" style="width: 44px; height: 44px; border-radius: 50%; background: white; padding: 3px; object-fit: contain;">` : ''}
                    <div style="overflow: hidden;">
                        <h3 style="font-size: 13.5px; font-weight: 700; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${tenant.shortName || tenantName}</h3>
                        <span style="font-size: 11px; color: ${themeColor}; font-weight: 600;">সক্রিয় পোর্টাল</span>
                    </div>
                </div>

                <div style="padding: 14px 16px; background: #1e293b; border-bottom: 1px solid #334155; display: flex; align-items: center; justify-content: space-between;">
                    <div>
                        <div style="font-size: 13px; font-weight: 600; color: #f1f5f9;">${displayName}</div>
                        <div style="font-size: 11px; color: #94a3b8;">${user.role || 'অফিস ইউজার'}</div>
                    </div>
                    <button onclick="window.__cpsclLogout()" title="লগআউট" style="background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; color: #ef4444; width: 32px; height: 32px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <i class="fa-solid fa-arrow-right-from-bracket" style="font-size: 12px;"></i>
                    </button>
                </div>

                <nav style="flex: 1; overflow-y: auto; padding: 12px 8px;">
                    <ul class="sidebar-menu" id="cpsclSidebarList" style="list-style: none; padding: 0; margin: 0;">
                        <li class="menu-item active" id="menu-dashboard">
                            <a onclick="window.__showCPSCLDashboardHome()" style="display: flex; align-items: center; padding: 10px 14px; border-radius: 8px; color: #f8fafc; text-decoration: none; cursor: pointer; font-size: 13.5px; gap: 10px; font-weight: 600;">
                                <i class="fa-solid fa-chart-pie" style="width: 20px; color: ${themeColor};"></i>
                                <span>ড্যাশবোর্ড ওভারভিউ</span>
                            </a>
                        </li>
                        <li id="sidebarLoadingNote" style="padding: 12px; font-size: 12px; color: #94a3b8;">
                            <i class="fa-solid fa-spinner fa-spin"></i> অনুমোদিত মডিউল লোড হচ্ছে...
                        </li>
                    </ul>
                </nav>

                <div style="padding: 12px; border-top: 1px solid #1e293b; text-align: center; font-size: 11px; color: #64748b;">
                    ${tenant.shortName || 'CPSCL'} প্রাতিষ্ঠানিক পোর্টাল
                </div>
            </aside>

            <!-- মূল কন্টেন্ট এলাকা -->
            <main style="flex: 1; display: flex; flex-direction: column; min-width: 0; height: 100vh; overflow-y: auto;">
                <header style="background: white; border-bottom: 1px solid #e2e8f0; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <i class="fa-solid fa-graduation-cap" style="color: ${themeColor}; font-size: 20px;"></i>
                        <span style="font-size: 15px; font-weight: 700; color: #1e293b;">${tenantName}</span>
                    </div>
                    <div style="font-size: 12.5px; color: #64748b; font-weight: 500;">
                        <i class="fa-regular fa-calendar-check" style="color: ${themeColor};"></i> ${new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </header>

                <div id="cpsclWorkspace" style="padding: 24px; flex: 1;"></div>
                <div id="main-content" style="display: none; padding: 24px;"></div>
            </main>
        </div>
    `;

    // ড্যাশবোর্ড হোম স্ক্রিন
    window.__showCPSCLDashboardHome = function() {
        const ws = document.getElementById('cpsclWorkspace');
        const mc = document.getElementById('main-content');
        if (mc) mc.style.display = 'none';
        if (!ws) return;
        ws.style.display = 'block';

        const allowedCount = Object.keys(userPerms).filter(k => userPerms[k] && userPerms[k].view).length;

        ws.innerHTML = `
            <div style="background: white; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 24px; border-left: 5px solid ${themeColor};">
                <h2 style="font-size: 19px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">স্বাগতম, ${displayName}!</h2>
                <p style="font-size: 13.5px; color: #64748b;">${tenantName}-এর স্মার্ট পোর্টালে আপনার কাজ শুরু করতে বামপাশের সাইডবার থেকে অনুমোদিত মডিউল নির্বাচন করুন।</p>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px;">
                <div style="background: white; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
                    <div style="font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px;">পদবি / রোল</div>
                    <div style="font-size: 18px; font-weight: 700; color: #0f172a;">${user.role || 'অপারেটর'}</div>
                </div>

                <div style="background: white; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
                    <div style="font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px;">অনুমোদিত মডিউল</div>
                    <div style="font-size: 18px; font-weight: 700; color: ${themeColor};">${allowedCount} টি সক্রিয়</div>
                </div>

                <div style="background: white; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
                    <div style="font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px;">ডাটাবেজ স্ট্যাটাস</div>
                    <div style="font-size: 18px; font-weight: 700; color: #10b981;"><i class="fa-solid fa-circle-check"></i> কানেক্টেড</div>
                </div>
            </div>
        `;
    };

    window.__cpsclLogout = function() {
        sessionStorage.removeItem(`user_${tenantId}`);
        if (typeof window.initTenantLogin === 'function') {
            window.initTenantLogin(container, tenant);
        } else {
            window.location.reload();
        }
    };

    window.__showCPSCLDashboardHome();

    // ফায়ারবেস থেকে মডিউল তালিকা এনে পারমিশন অনুযায়ী সাইডবার সাজানো
    try {
        const modRes = await fetch('https://mousumi-computer-default-rtdb.firebaseio.com/erp_tenant_system/modules.json');
        const allModules = await modRes.json();
        const sidebarList = document.getElementById('cpsclSidebarList');
        const note = document.getElementById('sidebarLoadingNote');
        if (note) note.remove();

        if (allModules && sidebarList) {
            const grouped = {};
            Object.keys(allModules).forEach(key => {
                if (key === 'menu-dash') return;
                if (userPerms[key] && userPerms[key].view) {
                    const m = allModules[key];
                    const cat = m.category || 'অন্যান্য মডিউল';
                    if (!grouped[cat]) grouped[cat] = [];
                    grouped[cat].push(m);
                }
            });

            Object.keys(grouped).forEach(cat => {
                const catHeader = document.createElement('li');
                catHeader.style.cssText = 'padding: 12px 14px 4px; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;';
                catHeader.textContent = cat;
                sidebarList.appendChild(catHeader);

                grouped[cat].forEach(m => {
                    const li = document.createElement('li');
                    li.className = 'menu-item';
                    li.id = m.elementId || m.key;
                    li.innerHTML = `
                        <a onclick="${m.trigger || ''}" style="display: flex; align-items: center; padding: 9px 14px; border-radius: 8px; color: #cbd5e1; text-decoration: none; cursor: pointer; font-size: 13px; gap: 10px;">
                            <span class="menu-link-inner"><i class="fa-solid fa-layer-group" style="width: 18px; color: ${themeColor};"></i> <span>${m.name}</span></span>
                        </a>
                    `;
                    sidebarList.appendChild(li);
                });
            });
        }
    } catch (e) {
        console.error("Sidebar sync warning:", e);
    }
};