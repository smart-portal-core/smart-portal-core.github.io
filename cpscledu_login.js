// =========================================================
// CPSCL Dedicated Custom Login View
// Cantonment Public School and College, Lalmonirhat
// =========================================================
window.initTenantLogin = function(container, tenant) {
    const tenantId = window.__TENANT_ID || 'cpscledu';
    const tenantName = tenant.name || 'Cantonment Public School and College, Lalmonirhat';
    const tenantLogo = tenant.logo || 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEifAQVAOjeF0ccNQdBRY2gpfOlc19vjYbQiNjCUUJ9jJqxHEjVJB7nhST4fbzYcdaaV3DtoBrxxrhi4nQJsuwHoWnEmQKud8muKsZIRcWV6YgFLEmdsDc8TRv8Vcmw5jktkvXt4cnlRnbxOW8MlFzlJ4P7QSA7E1Owl9bxDsaW7wjMJQ91bdczQa5zjxu94/s1600/Screenshot_1.jpg';

    container.innerHTML = `
        <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f766e 100%); padding: 20px;">
            <div style="background: rgba(255, 255, 255, 0.98); border-radius: 16px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35); width: 100%; max-width: 440px; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.2);">
                <div style="background: #0f172a; padding: 28px 24px 24px; text-align: center; color: white; border-bottom: 3px solid #10b981;">
                    <img src="${tenantLogo}" alt="Logo" style="width: 76px; height: 76px; border-radius: 50%; object-fit: contain; background: white; padding: 4px; box-shadow: 0 4px 10px rgba(0,0,0,0.2); margin-bottom: 12px;" onerror="this.style.display='none'">
                    <h2 style="font-size: 17px; font-weight: 700; line-height: 1.4; color: #f8fafc; margin-bottom: 4px;">${tenantName}</h2>
                    <p style="font-size: 13px; color: #94a3b8; font-weight: 500;">স্মার্ট ম্যানেজমেন্ট পোর্টাল</p>
                </div>
                
                <div style="padding: 28px 26px;">
                    <div id="loginAlert" style="display: none; padding: 10px 14px; border-radius: 8px; font-size: 13px; margin-bottom: 18px;"></div>
                    
                    <form id="cpsclLoginForm" onsubmit="event.preventDefault(); window.__handleCPSCLSubmit();">
                        <div style="margin-bottom: 18px;">
                            <label style="display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px;">ইউজার আইডি / ব্যবহারকারীর নাম</label>
                            <div style="position: relative;">
                                <i class="fa-solid fa-user" style="position: absolute; left: 14px; top: 13px; color: #94a3b8; font-size: 14px;"></i>
                                <input type="text" id="cpsclUsername" required placeholder="আপনার ইউজারনেম দিন" style="width: 100%; padding: 11px 14px 11px 40px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none; transition: border-color 0.2s;" onfocus="this.style.borderColor='#10b981'" onblur="this.style.borderColor='#cbd5e1'">
                            </div>
                        </div>

                        <div style="margin-bottom: 22px;">
                            <label style="display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px;">পাসওয়ার্ড</label>
                            <div style="position: relative;">
                                <i class="fa-solid fa-lock" style="position: absolute; left: 14px; top: 13px; color: #94a3b8; font-size: 14px;"></i>
                                <input type="password" id="cpsclPassword" required placeholder="••••••••" style="width: 100%; padding: 11px 14px 11px 40px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none; transition: border-color 0.2s;" onfocus="this.style.borderColor='#10b981'" onblur="this.style.borderColor='#cbd5e1'">
                            </div>
                        </div>

                        <button type="submit" id="cpsclSubmitBtn" style="width: 100%; background: #0f172a; color: white; border: none; padding: 12px; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: background 0.2s; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);" onmouseover="this.style.background='#10b981'" onmouseout="this.style.background='#0f172a'">
                            <span>লগইন করুন</span>
                            <i class="fa-solid fa-arrow-right"></i>
                        </button>
                    </form>
                </div>
                
                <div style="background: #f1f5f9; padding: 14px 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                    সুরক্ষিত প্রাতিষ্ঠানিক ডাটাবেজ সিস্টেম
                </div>
            </div>
        </div>
    `;

    window.__handleCPSCLSubmit = async function() {
        const uInput = document.getElementById('cpsclUsername').value.trim();
        const pInput = document.getElementById('cpsclPassword').value;
        const btn = document.getElementById('cpsclSubmitBtn');
        const alertBox = document.getElementById('loginAlert');

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>যাচাই করা হচ্ছে...</span>`;
        alertBox.style.display = 'none';

        try {
            const dbUrl = `https://mousumi-computer-default-rtdb.firebaseio.com/erp_tenant_system/users/${tenantId}.json`;
            const res = await fetch(dbUrl);
            const users = await res.json();

            let matchedUser = null;
            if (users) {
                for (const key of Object.keys(users)) {
                    const u = users[key];
                    if (u && u.username && u.username.toLowerCase() === uInput.toLowerCase()) {
                        if (u.password === pInput) {
                            matchedUser = { ...u, userId: key };
                            break;
                        }
                    }
                }
            }

            if (!matchedUser) {
                alertBox.style.display = 'block';
                alertBox.style.background = '#fee2e2';
                alertBox.style.color = '#991b1b';
                alertBox.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়!';
                btn.disabled = false;
                btn.innerHTML = `<span>লগইন করুন</span> <i class="fa-solid fa-arrow-right"></i>`;
                return;
            }

            if (matchedUser.status === 'blocked') {
                alertBox.style.display = 'block';
                alertBox.style.background = '#fee2e2';
                alertBox.style.color = '#991b1b';
                alertBox.innerHTML = '<i class="fa-solid fa-ban"></i> আপনার একাউন্টটি সাময়িকভাবে স্থগিত রাখা হয়েছে।';
                btn.disabled = false;
                btn.innerHTML = `<span>লগইন করুন</span> <i class="fa-solid fa-arrow-right"></i>`;
                return;
            }

            // সফল লগইন: সেশন সংরক্ষণ
            sessionStorage.setItem(`user_${tenantId}`, JSON.stringify(matchedUser));

            // সরাসরি ড্যাশবোর্ড চালু
            await window.loadCoreCSS('cpscl_core/sidebar.css');
            await window.loadCoreJS('cpscl_core/sidebar.js');
            await window.loadCoreJS(tenant.dashboard_file || `${tenantId}_dashboard.js`);

            if (typeof window.initTenantDashboard === 'function') {
                window.initTenantDashboard(container, tenant, matchedUser);
            }
        } catch (err) {
            alertBox.style.display = 'block';
            alertBox.style.background = '#fef3c7';
            alertBox.style.color = '#92400e';
            alertBox.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> সার্ভারে সংযোগ করা যায়নি। আবার চেষ্টা করুন।';
            btn.disabled = false;
            btn.innerHTML = `<span>লগইন করুন</span> <i class="fa-solid fa-arrow-right"></i>`;
        }
    };
};