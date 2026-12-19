// =========================================================
// CPSCL Dedicated Custom Dashboard & Unified Sidebar
// Cantonment Public School and College, Lalmonirhat
// =========================================================
window.initTenantDashboard = function(container, tenant, user) {
    const tenantId = window.__TENANT_ID || 'cpscledu';
    const tenantName = tenant.name || 'Cantonment Public School and College, Lalmonirhat';
    const tenantLogo = tenant.logo || 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEifAQVAOjeF0ccNQdBRY2gpfOlc19vjYbQiNjCUUJ9jJqxHEjVJB7nhST4fbzYcdaaV3DtoBrxxrhi4nQJsuwHoWnEmQKud8muKsZIRcWV6YgFLEmdsDc8TRv8Vcmw5jktkvXt4cnlRnbxOW8MlFzlJ4P7QSA7E1Owl9bxDsaW7wjMJQ91bdczQa5zjxu94/s1600/Screenshot_1.jpg';

    // সুপার এডমিন স্টাইলে মূল পোর্টাল লেআউট
    container.innerHTML = `
        <div style="display: flex; min-height: 100vh; background: #f8fafc;">
            <!-- ইউনিফাইড সাইডবার -->
            <aside class="sidebar" style="width: 270px; background: #0f172a; color: #f8fafc; display: flex; flex-direction: column; flex-shrink: 0; box-shadow: 4px 0 10px rgba(0,0,0,0.05); z-index: 100;">
                <div style="padding: 20px 16px; border-bottom: 1px solid #1e293b; display: flex; align-items: center; gap: 12px;">
                    <img src="${tenantLogo}" style="width: 44px; height: 44px; border-radius: 50%; background: white; padding: 2px; object-fit: contain;" onerror="this.style.display='none'">
                    <div style="overflow: hidden;">
                        <h3 style="font-size: 13.5px; font-weight: 700; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${tenantName}</h3>
                        <span style="font-size: 11px; color: #10b981; font-weight: 600;">সক্রিয় পোর্টাল</span>
                    </div>
                </div>

                <div style="padding: 14px 16px; background: #1e293b; border-bottom: 1px solid #334155; display: flex; align-items: center; justify-content: space-between;">
                    <div>
                        <div style="font-size: 13px; font-weight: 600; color: #f1f5f9;">${user.name || user.username}</div>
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
                                <i class="fa-solid fa-chart-pie" style="width: 20px; color: #10b981;"></i>
                                <span>ড্যাশবোর্ড ওভারভিউ</span>
                            </a>
                        </li>
                    </ul>
                </nav>

                <div style="padding: 12px; border-top: 1px solid #1e293b; text-align: center; font-size: 11px; color: #64748b;">
                    স্মার্ট প্রাতিষ্ঠানিক কোর ইঞ্জিন
                </div>
            </aside>

            <!-- মূল কাজের কন্টেন্ট এরিয়া -->
            <main style="flex: 1; display: flex; flex-direction: column; min-width: 0; height: 100vh; overflow-y: auto;">
                <header style="background: white; border-bottom: 1px solid #e2e8f0; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <i class="fa-solid fa-graduation-cap" style="color: #0f766e; font-size: 20px;"></i>
                        <span style="font-size: 15px; font-weight: 700; color: #1e293b;">${tenantName}</span>
                    </div>
                    <div style="font-size: 12.5px; color: #64748b; font-weight: 500;">
                        <i class="fa-regular fa-calendar-check" style="color: #10b981;"></i> ${new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </header>

                <div id="cpsclWorkspace" style="padding: 24px; flex: 1;">
                    <!-- ডিফল্ট স্বাগতম স্ক্রিন -->
                </div>
            </main>
        </div>
    `;

    // ড্যাশবোর্ড হোম ভিউ
    window.__showCPSCLDashboardHome = function() {
        const ws = document.getElementById('cpsclWorkspace');
        if (!ws) return;
        ws.innerHTML = `
            <div style="background: white; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 24px;">
                <h2 style="font-size: 19px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">স্বাগতম, ${user.name || user.username}!</h2>
                <p style="font-size: 13.5px; color: #64748b;">${tenantName}-এর স্মার্ট ম্যানেজমেন্ট পোর্টালে আপনার কাজ শুরু করতে সাইডবার থেকে প্রয়োজনীয় মডিউলটি নির্বাচন করুন।</p>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px;">
                <div style="background: white; border-radius: 12px; padding: 20px; border-left: 4px solid #10b981; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
                    <div style="font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px;">ইউজার অ্যাক্সেস লেভেল</div>
                    <div style="font-size: 18px; font-weight: 700; color: #0f172a;">${user.role || 'অপারেটর'}</div>
                </div>

                <div style="background: white; border-radius: 12px; padding: 20px; border-left: 4px solid #0284c7; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
                    <div style="font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px;">ডাটাবেজ স্ট্যাটাস</div>
                    <div style="font-size: 18px; font-weight: 700; color: #10b981;"><i class="fa-solid fa-circle-check"></i> কানেক্টেড</div>
                </div>

                <div style="background: white; border-radius: 12px; padding: 20px; border-left: 4px solid #8b5cf6; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
                    <div style="font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px;">সিস্টেম মোড</div>
                    <div style="font-size: 18px; font-weight: 700; color: #0f172a;">হোয়াইট-লেবেল কোর</div>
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

    // প্রথমবার হোম ভিউ দেখানো
    window.__showCPSCLDashboardHome();
};