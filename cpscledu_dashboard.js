// =========================================================
// CPSCL Custom Dashboard View (Inside Unified Core Layout)
// =========================================================
window.renderCustomDashboard = function(dashView, orgData, userData) {
    if (!dashView) return;
    const instName = (orgData && orgData.name) || 'Cantonment Public School and College, Lalmonirhat';
    const shortName = (orgData && orgData.shortName) || 'CPSCL';
    const logoUrl = (orgData && orgData.logoUrl) || '';
    const theme = (orgData && orgData.themeColor) || '#059669';
    const userName = (userData && userData.fullName) || 'Administrator';
    const userRole = (userData && userData.designation) || (userData && userData.role) || 'Authorized User';

    dashView.innerHTML = `
        <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; padding: 26px 28px; color: #fff; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-bottom: 24px; border-left: 6px solid ${theme}; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.2);">
            <div style="display: flex; align-items: center; gap: 16px;">
                ${logoUrl ? `<img src="${logoUrl}" style="width: 64px; height: 64px; border-radius: 50%; background: #fff; padding: 4px; object-fit: contain;">` : ''}
                <div>
                    <div style="font-size: 12px; color: #34d399; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">${shortName} ডিজিটাল ক্যাম্পাস</div>
                    <h2 style="margin: 4px 0; font-size: 20px; font-weight: 800; color: #f8fafc;">স্বাগতম, ${userName}!</h2>
                    <p style="margin: 0; font-size: 13px; color: #cbd5e1;">${instName} &bull; পদবি: <strong>${userRole}</strong></p>
                </div>
            </div>
            <div style="text-align: right; font-size: 13px; color: #cbd5e1; background: rgba(255,255,255,0.08); padding: 10px 16px; border-radius: 10px;">
                <i class="fa-regular fa-calendar-check" style="color: #34d399;"></i> ${new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
        </div>

        <h4 style="margin: 0 0 14px; font-size: 14px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">দ্রুত প্রবেশ (Quick Modules)</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px;">
            <div onclick="window.cpTriggerMenuClick(['student registration', 'student list', 'student'])" style="cursor: pointer; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; background: #fff; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.04);" onmouseover="this.style.borderColor='${theme}'; this.style.transform='translateY(-2px)';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.transform='none';">
                <div style="width:42px; height:42px; border-radius:10px; background:#ecfdf5; color:#059669; display:flex; align-items:center; justify-content:center; font-size:18px; margin-bottom:12px;"><i class="fa-solid fa-user-graduate"></i></div>
                <div style="font-size: 15px; font-weight: 700; color: #0f172a;">শিক্ষার্থী ব্যবস্থাপনা</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 4px;">নতুন ভর্তি ও তালিকা</div>
            </div>

            <div onclick="window.cpTriggerMenuClick(['fee collection', 'fee', 'daily collection'])" style="cursor: pointer; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; background: #fff; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.04);" onmouseover="this.style.borderColor='#0284c7'; this.style.transform='translateY(-2px)';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.transform='none';">
                <div style="width:42px; height:42px; border-radius:10px; background:#eff6ff; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:18px; margin-bottom:12px;"><i class="fa-solid fa-money-bill-wave"></i></div>
                <div style="font-size: 15px; font-weight: 700; color: #0f172a;">ফি কালেকশন</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 4px;">বেতন ও রসিদ আদায়</div>
            </div>

            <div onclick="window.cpTriggerMenuClick(['exam manager', 'mark_entry', 'tabulation', 'exam'])" style="cursor: pointer; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; background: #fff; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.04);" onmouseover="this.style.borderColor='#8b5cf6'; this.style.transform='translateY(-2px)';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.transform='none';">
                <div style="width:42px; height:42px; border-radius:10px; background:#f5f3ff; color:#8b5cf6; display:flex; align-items:center; justify-content:center; font-size:18px; margin-bottom:12px;"><i class="fa-solid fa-file-signature"></i></div>
                <div style="font-size: 15px; font-weight: 700; color: #0f172a;">পরীক্ষা ও রেজাল্ট</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 4px;">মার্ক এন্ট্রি ও ট্যাবুলেশন</div>
            </div>

            <div onclick="window.cpTriggerMenuClick(['report', 'download', 'statement'])" style="cursor: pointer; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0; background: #fff; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.04);" onmouseover="this.style.borderColor='#f59e0b'; this.style.transform='translateY(-2px)';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.transform='none';">
                <div style="width:42px; height:42px; border-radius:10px; background:#fffbeb; color:#d97706; display:flex; align-items:center; justify-content:center; font-size:18px; margin-bottom:12px;"><i class="fa-solid fa-chart-column"></i></div>
                <div style="font-size: 15px; font-weight: 700; color: #0f172a;">রিপোর্ট ও স্টেটমেন্ট</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 4px;">সকল আর্থিক ও একাডেমিক রিপোর্ট</div>
            </div>
        </div>
    `;
};