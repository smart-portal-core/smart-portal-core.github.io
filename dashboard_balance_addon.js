/**
 * File: dashboard_balance_addon.js
 * Description: Places "IN-HAND CASH & STOCK" separately at the top row alongside "Total Net Balance"
 *              Features: Privacy Mode (Hide/Unhide Balances by Default)
 * Font: 'Tiro Bangla', serif | Language: 100% English
 */

(function () {
    'use strict';

    let isBalanceVisible = false; // ডিফল্টভাবে লগইন করলেই টাকা লুকানো থাকবে

    const style = document.createElement('style');
    style.id = 'mc-dashboard-privacy-css';
    style.innerHTML = `
        .mc-top-kpi-container {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
            gap: 16px;
            margin-bottom: 25px;
            font-family: 'Tiro Bangla', serif !important;
        }
        .mc-inhand-hero-card {
            background: #ffffff;
            border-radius: 16px;
            border: 1px solid #e2e8f0;
            padding: 20px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            position: relative;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.03);
            border-left: 5px solid #4f46e5;
            font-family: 'Tiro Bangla', serif !important;
        }
        .mc-inhand-hero-card * {
            font-family: 'Tiro Bangla', serif !important;
        }
        .mc-inhand-info h3 {
            font-size: 1.05rem;
            color: #1e293b;
            font-weight: 700;
            margin: 0 0 4px 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .mc-inhand-info p {
            font-size: 0.8rem;
            color: #64748b;
            margin: 0;
            font-weight: 500;
        }
        .mc-inhand-amount {
            font-size: 1.9rem;
            font-weight: 800;
            color: #4f46e5;
            text-align: right;
            white-space: nowrap;
        }

        /* PRIVACY TOOLBAR & BUTTON */
        .mc-privacy-toolbar {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            margin-bottom: 12px;
            font-family: 'Tiro Bangla', serif !important;
        }
        .mc-privacy-btn {
            background: #ffffff;
            border: 1.5px solid #cbd5e1;
            border-radius: 20px;
            padding: 6px 16px;
            font-size: 0.88rem;
            font-weight: 700;
            color: #334155;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            transition: all 0.2s ease;
            box-shadow: 0 1px 3px rgba(0,0,0,0.04);
            font-family: 'Tiro Bangla', serif !important;
        }
        .mc-privacy-btn:hover {
            background: #f8fafc;
            border-color: #94a3b8;
            color: #0f172a;
        }
        .mc-privacy-btn.revealed {
            background: #eef2ff;
            border-color: #c7d2fe;
            color: #4f46e5;
        }
    `;
    document.head.appendChild(style);

    // ব্যালেন্স লুকানো এবং দেখার টগল ফাংশন
    window.toggleBalancePrivacy = function () {
        isBalanceVisible = !isBalanceVisible;
        applyPrivacyFilter();
    };

    function applyPrivacyFilter() {
        const btn = document.getElementById('btnToggleBalancePrivacy');
        if (btn) {
            if (isBalanceVisible) {
                btn.className = 'mc-privacy-btn revealed';
                btn.innerHTML = '<i class="fa-solid fa-eye-slash"></i> <span>Hide Balance</span>';
            } else {
                btn.className = 'mc-privacy-btn';
                btn.innerHTML = '<i class="fa-solid fa-eye"></i> <span>Show Balance</span>';
            }
        }

        const dashView = document.getElementById('dashboard-view');
        if (!dashView) return;

        // ড্যাশবোর্ডের সব টাকার (৳) অংক ব্লার করা
        const elements = dashView.querySelectorAll('*');
        elements.forEach(el => {
            if (el.children.length === 0 && el.innerText && el.innerText.includes('৳')) {
                if (isBalanceVisible) {
                    el.style.filter = 'none';
                    el.style.userSelect = 'auto';
                    el.style.cursor = 'default';
                } else {
                    el.style.filter = 'blur(8px)';
                    el.style.userSelect = 'none';
                    el.style.cursor = 'pointer';
                    el.style.transition = 'filter 0.25s ease';
                }
            }
        });
    }

    function initTopKpiStructure() {
        const originalHero = document.querySelector('.fintech-hero-card');
        if (!originalHero) return null;

        let topContainer = document.getElementById('mcTopKpiContainer');
        if (!topContainer) {
            // ১. হাইড-আনহাইড বাটন যুক্ত করা
            let toolbar = document.getElementById('mcPrivacyToolbar');
            if (!toolbar) {
                toolbar = document.createElement('div');
                toolbar.id = 'mcPrivacyToolbar';
                toolbar.className = 'mc-privacy-toolbar';
                toolbar.innerHTML = `
                    <button type="button" id="btnToggleBalancePrivacy" class="mc-privacy-btn" onclick="toggleBalancePrivacy()">
                        <i class="fa-solid fa-eye"></i> <span>Show Balance</span>
                    </button>
                `;
                originalHero.parentNode.insertBefore(toolbar, originalHero);
            }

            topContainer = document.createElement('div');
            topContainer.id = 'mcTopKpiContainer';
            topContainer.className = 'mc-top-kpi-container';

            originalHero.parentNode.insertBefore(topContainer, originalHero);

            const inHandHero = document.createElement('div');
            inHandHero.id = 'inHandTopCard';
            inHandHero.className = 'mc-inhand-hero-card';
            inHandHero.innerHTML = `
                <div class="mc-inhand-info">
                    <h3>In-Hand Cash & Stock</h3>
                    <p>Cash Drawer + Banks + Wallets + SIMs + Cards</p>
                </div>
                <div class="mc-inhand-amount" id="inHandTopAmount">--</div>
            `;

            topContainer.appendChild(inHandHero);
            topContainer.appendChild(originalHero);
        }
        return topContainer;
    }

    function updateInHandCard() {
        initTopKpiStructure();

        const oldGridCard = document.getElementById('inHandSummaryCard');
        if (oldGridCard) oldGridCard.remove();

        const store = typeof window.getERPStore === 'function' ? window.getERPStore() : {};
        const categories = store.categories || window.categories || [];
        const accounts = store.accounts || window.accounts || [];
        const balanceStore = store.balanceStore || window.balanceStore || {};

        if (!categories.length || !accounts.length || Object.keys(balanceStore).length === 0) {
            applyPrivacyFilter();
            return;
        }

        let totalInHand = 0;

        // ১. ব্যাংক, এজেন্ট, পার্সোনাল ও রিচার্জ একাউন্ট
        categories.forEach(cat => {
            if (cat.enabled !== false) {
                const catAccs = accounts.filter(a => a.catId === cat.id && a.enabled !== false);
                catAccs.forEach(acc => {
                    totalInHand += (parseFloat(balanceStore[acc.id]) || 0);
                });
            }
        });

        // ২. ক্যাশ ইনভেন্টরি
        if (typeof window.calculateCashGrandTotal === 'function') {
            totalInHand += window.calculateCashGrandTotal();
        } else {
            const denomList = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
            const cashQ = store.cashQuantities || window.cashQuantities || {};
            denomList.forEach(d => {
                totalInHand += ((parseInt(cashQ[d]) || 0) * d);
            });
            totalInHand += (parseFloat(store.cashOthersAmount || window.cashOthersAmount) || 0);
        }

        // ৩. কার্ড ইনভেন্টরি স্টক
        let cardStockVal = 0;
        if (typeof window.calculateGrandCardInventoryValue === 'function') {
            cardStockVal = window.calculateGrandCardInventoryValue();
        } else {
            const cardConfig = store.cardConfig || window.cardConfig || {};
            const cardQuantities = store.cardQuantities || window.cardQuantities || {};
            const ops = ['GP', 'Banglalink', 'Robi', 'Airtel'];

            ops.forEach(op => {
                const cList = Array.isArray(cardConfig[op]) ? cardConfig[op] : Object.values(cardConfig[op] || {});
                const qList = cardQuantities[op] || {};
                cList.forEach(card => {
                    const q = parseInt(qList[card.id]) || 0;
                    cardStockVal += (q * (parseFloat(card.price) || 0));
                });
            });
        }

        totalInHand += cardStockVal;

        const formattedAmount = '৳ ' + totalInHand.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        const amtEl = document.getElementById('inHandTopAmount');
        if (amtEl) {
            amtEl.innerText = formattedAmount;
        }

        // ব্যালেন্স ব্লার বজায় রাখা
        applyPrivacyFilter();
    }

    window.updateInHandCard = updateInHandCard;

    const checkAndHook = setInterval(() => {
        if (typeof window.updateDashboardCards === 'function') {
            const originalUpdateDashboard = window.updateDashboardCards;
            window.updateDashboardCards = function () {
                originalUpdateDashboard.apply(this, arguments);
                updateInHandCard();
            };
            clearInterval(checkAndHook);
            updateInHandCard();
        }
    }, 100);

    setInterval(updateInHandCard, 1500);
})();