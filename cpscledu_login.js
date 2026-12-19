// =========================================================
// CPSCL Custom Login UI (Connected to Core Auth Engine)
// =========================================================
window.renderCustomLogin = async function(gatewayEl, orgData) {
    if (!gatewayEl) return;
    if (!orgData) {
        try {
            const res = await fetch('https://mousumi-computer-default-rtdb.firebaseio.com/erp_tenant_system/tenants/cpscledu.json');
            orgData = await res.json();
        } catch(e) {}
    }
    const instName = (orgData && orgData.name) || 'Cantonment Public School and College, Lalmonirhat';
    const shortName = (orgData && orgData.shortName) || 'CPSCL';
    const logoUrl = (orgData && orgData.logoUrl) || '';
    const theme = (orgData && orgData.themeColor) || '#059669';

    gatewayEl.innerHTML = `
        <div id="cp-login-card" style="background: #ffffff; width: 100%; max-width: 440px; border-radius: 18px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.2);">
            <div style="background: #0f172a; padding: 28px 24px 24px; text-align: center; border-bottom: 4px solid ${theme};">
                ${logoUrl ? `<img src="${logoUrl}" alt="Logo" style="width: 82px; height: 82px; border-radius: 50%; object-fit: contain; background: #fff; padding: 5px; margin: 0 auto 12px; display: block; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">` : `<div style="width:68px;height:68px;border-radius:50%;background:${theme};color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;margin:0 auto 12px;"><i class="fa-solid fa-graduation-cap"></i></div>`}
                <h2 id="cp-login-org-name" style="margin: 0 0 4px; font-size: 17px; font-weight: 700; color: #f8fafc; line-height: 1.4;">${instName}</h2>
                <p id="cp-login-org-tag" style="margin: 0; font-size: 13px; color: #94a3b8;">${shortName} স্মার্ট ম্যানেজমেন্ট পোর্টাল</p>
            </div>
            <div style="padding: 28px 26px;">
                <div id="cp-login-err" style="display: none; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 10px 12px; border-radius: 8px; font-size: 12.5px; font-weight: 600; margin-bottom: 16px; text-align: left;"></div>
                <form onsubmit="window.cpHandleLogin(event)" style="text-align: left;">
                    <div style="margin-bottom: 16px;">
                        <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">ইউজার আইডি / ব্যবহারকারীর নাম</label>
                        <input type="text" id="cp-auth-user" class="cp-input" placeholder="আপনার ইউজারনেম লিখুন" required style="width:100%; padding:11px 14px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    </div>
                    <div style="margin-bottom: 22px;">
                        <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">পাসওয়ার্ড</label>
                        <input type="password" id="cp-auth-pass" class="cp-input" placeholder="••••••••" required style="width:100%; padding:11px 14px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    </div>
                    <button type="submit" id="cp-btn-login" class="cp-btn-primary" style="width:100%; background:${theme}; color:#fff; border:none; padding:12px; border-radius:8px; font-size:15px; font-weight:700; cursor:pointer;">
                        <i class="fa-solid fa-right-to-bracket"></i> লগইন করুন
                    </button>
                </form>
            </div>
        </div>
    `;
};