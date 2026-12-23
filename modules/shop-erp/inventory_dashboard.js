/**
 * Mousumi Computer ERP - Shop Inventory & Dashboard Calculations
 */

/* CARD CALCULATIONS & RENDERERS */
        function calculateOperatorTotals(opKey) {
            let totalQty = 0;
            let totalVal = 0;
            const rawCards = cardConfig[opKey] || [];
            const opCards = Array.isArray(rawCards) ? rawCards : Object.values(rawCards);
            const opQtys = cardQuantities[opKey] || {};

            if (typeof opCards.forEach === 'function') {
                opCards.forEach(c => {
                    const qty = parseInt(opQtys[c.id]) || 0;
                    totalQty += qty;
                    totalVal += (qty * (c.price || 0));
                });
            }

            return { totalQty, totalVal };
        }

        function calculateGrandCardInventoryValue() {
            let grandVal = 0;
            const safeOpList = Array.isArray(OPERATORS_LIST) ? OPERATORS_LIST : Object.values(OPERATORS_LIST || {});
            if (typeof safeOpList.forEach === 'function') {
                safeOpList.forEach(op => {
                    const { totalVal } = calculateOperatorTotals(op);
                    grandVal += totalVal;
                });
            }
            return grandVal;
        }

        function calculateCashGrandTotal() {
            let denomSum = 0;
            const safeDenominations = Array.isArray(CASH_DENOMINATIONS) ? CASH_DENOMINATIONS : Object.values(CASH_DENOMINATIONS || {});
            if (typeof safeDenominations.forEach === 'function') {
                safeDenominations.forEach(d => {
                    const q = parseInt(cashQuantities[d]) || 0;
                    denomSum += (q * d);
                });
            }
            return denomSum + (window.cashOthersAmount || 0);
        }

function calculateCustomerTotals() {
    let totalCustomers = Array.isArray(customers) ? customers.length : 0;
    let totalReceivable = 0; // আমরা পাব (পাওনা)
    let totalPayable = 0;    // আমরা দেব (দেনা/অগ্রিম)
    let dueCount = 0;

    const safeCustomers = Array.isArray(customers) ? customers : Object.values(customers || {});
    safeCustomers.forEach(c => {
        const bal = calculateCustomerCurrentDue(c.id);
        if (bal > 0) {
            totalReceivable += bal;
            dueCount++;
        } else if (bal < 0) {
            totalPayable += Math.abs(bal); // মাইনাস ভ্যালুকে প্লাস করে যোগ করা হচ্ছে
        }
    });

    return { 
        totalCustomers, 
        dueCount, 
        totalReceivable, 
        totalPayable,
        netCustomerBalance: totalReceivable - totalPayable // নিট পাওনা
    };
}

        function calculateCustomerCurrentDue(custId) {
            const safeCustomers = Array.isArray(customers) ? customers : Object.values(customers || {});
            const cust = safeCustomers.find(c => c.id === custId);
            if (!cust) return 0;
            let due = parseFloat(cust.openingBalance) || 0;

            const safeTxs = Array.isArray(customerTransactions) ? customerTransactions : Object.values(customerTransactions || {});
            const txs = safeTxs.filter(t => t.customerId === custId);
            if (typeof txs.forEach === 'function') {
                txs.forEach(t => {
                    due += (parseFloat(t.debit) || 0);
                    due -= (parseFloat(t.credit) || 0);
                });
            }

            return due;
        }
        
/* ড্যাশবোর্ড সামারি ইঞ্জিন - সম্পূর্ণ এবং আপডেটেড */
function updateDashboardCards() {
    const grid = document.getElementById('dashboardSummaryGrid');
    if (!grid) return;
    grid.innerHTML = ''; // আগের সব কার্ড পরিষ্কার করা

    let grandTotalNetBalance = 0;

    // ১. সব একাউন্ট ক্যাটাগরি (Bank, Agent, Personal ইত্যাদি) প্রসেস করা
    categories.filter(c => c.enabled !== false).sort((a,b) => a.order - b.order).forEach(cat => {
        const catAccs = accounts.filter(a => a.catId === cat.id && a.enabled !== false);
        let catSum = 0;

        catAccs.forEach(acc => {
            catSum += (parseFloat(balanceStore[acc.id]) || 0);
        });

        grandTotalNetBalance += catSum;

        const card = document.createElement('div');
        card.className = 'fintech-card';
        card.innerHTML = `
            <div class="card-icon"><i class="fa-solid fa-wallet"></i></div>
            <h4>${cat.name}</h4>
            <div class="amount">৳ ${catSum.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        `;
        grid.appendChild(card);
    });

    // ২. কাস্টমার পাওনা এবং দেনা হিসাব করা
    const custTotals = calculateCustomerTotals();
    // নিট ব্যালেন্স আপডেট (পাওনা যোগ হবে, দেনা বিয়োগ হবে)
    grandTotalNetBalance += custTotals.netCustomerBalance;

    // পাওনা কার্ড (Receivable)
    const receivableCard = document.createElement('div');
    receivableCard.className = 'fintech-card';
    receivableCard.innerHTML = `
        <div class="card-icon" style="background: #fee2e2; color: #e11d48;"><i class="fa-solid fa-hand-holding-dollar"></i></div>
        <h4>Total Customer Due (পাওনা)</h4>
        <div class="amount" style="color: #e11d48;">৳ ${custTotals.totalReceivable.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    `;
    grid.appendChild(receivableCard);

    // দেনা কার্ড (Payable) - শুধুমাত্র যদি দেনা ০ এর বেশি হয় তবেই দেখাবে
    if (custTotals.totalPayable > 0) {
        const payableCard = document.createElement('div');
        payableCard.className = 'fintech-card';
        payableCard.innerHTML = `
            <div class="card-icon" style="background: #dcfce7; color: #16a34a;"><i class="fa-solid fa-hand-holding-hand"></i></div>
            <h4>Total Advance (দেনা)</h4>
            <div class="amount" style="color: #16a34a;">৳ ${custTotals.totalPayable.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        `;
        grid.appendChild(payableCard);
    }

    // ৩. ক্যাশ ইনভেন্টরি কার্ড
    let cashInventoryTotal = calculateCashGrandTotal();
    const cashCard = document.createElement('div');
    cashCard.className = 'fintech-card';
    cashCard.innerHTML = `
        <div class="card-icon" style="background: #dcfce7; color: #15803d;"><i class="fa-solid fa-money-bill-wave"></i></div>
        <h4>Cash Inventory</h4>
        <div class="amount" style="color: #15803d;">৳ ${cashInventoryTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    `;
    grid.appendChild(cashCard);
    grandTotalNetBalance += cashInventoryTotal;

    // ৪. কার্ড ইনভেন্টরি কার্ড
    let cardInventoryTotal = calculateGrandCardInventoryValue();
    const cardStockCard = document.createElement('div');
    cardStockCard.className = 'fintech-card';
    cardStockCard.innerHTML = `
        <div class="card-icon" style="background: #fef3c7; color: #b45309;"><i class="fa-solid fa-sim-card"></i></div>
        <h4>Card Inventory Stock</h4>
        <div class="amount" style="color: #b45309;">৳ ${cardInventoryTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    `;
    grid.appendChild(cardStockCard);
    grandTotalNetBalance += cardInventoryTotal;

    // ৫. সর্বমোট নিট ব্যালেন্স (Hero Section) আপডেট
    const totalEl = document.getElementById('totalAllBalance');
    if (totalEl) {
        totalEl.innerText = `৳ ${grandTotalNetBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    }
}

        /* CASH INVENTORY RENDERER & ACTIONS */
        window.renderCashInventoryTable = function() {
            const tbody = document.getElementById('cashDenomTableBody');
            if (!tbody) return;
            tbody.innerHTML = '';

            CASH_DENOMINATIONS.forEach(denom => {
                const qty = cashQuantities[denom] || 0;
                const lineTotal = qty * denom;

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td style="font-weight: 700;">৳ ${denom} Notes</td>
                    <td>
                        <input type="number" min="0" class="inv-qty-input" value="${qty}" oninput="updateCashDenomQty(${denom}, this.value)">
                    </td>
                    <td style="font-weight: 700;" id="cash-row-total-${denom}">৳ ${lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                `;
                tbody.appendChild(tr);
            });

            const trOthers = document.createElement('tr');
            trOthers.innerHTML = `
                <td style="font-weight: 700; color: #00a8ef;">Others / Coins / Small Notes</td>
                <td>
                    <input type="number" step="any" min="0" class="inv-qty-input" style="width: 130px;" value="${cashOthersAmount}" oninput="updateCashOthersAmount(this.value)">
                </td>
                <td style="font-weight: 700; color: #00a8ef;" id="cash-row-total-others">৳ ${cashOthersAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            `;
            tbody.appendChild(trOthers);

            updateCashGrandTotalDisplay();
        };

        window.updateCashDenomQty = function(denom, val) {
            const qty = parseInt(val) || 0;
            cashQuantities[denom] = qty;
            const lineTotal = qty * denom;
            const el = document.getElementById(`cash-row-total-${denom}`);
            if (el) el.innerText = `৳ ${lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
            updateCashGrandTotalDisplay();
        };

        window.updateCashOthersAmount = function(val) {
            cashOthersAmount = parseFloat(val) || 0;
            const el = document.getElementById('cash-row-total-others');
            if (el) el.innerText = `৳ ${cashOthersAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
            updateCashGrandTotalDisplay();
        };

        function updateCashGrandTotalDisplay() {
            cashGrandTotal = calculateCashGrandTotal();
            const grandEl = document.getElementById('grandTotalCashVal');
            if (grandEl) grandEl.innerText = `৳ ${cashGrandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        }

        window.saveCashInventory = async function() {
            showLoader("Saving Cash Inventory...");
            try {
                cashGrandTotal = calculateCashGrandTotal();
                const now = new Date();
                const timestampStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();

                await writeToFirebase('erp/cashInventory', {
                    quantities: cashQuantities,
                    others: cashOthersAmount,
                    grandTotal: cashGrandTotal,
                    lastUpdated: timestampStr
                });

                const logEntry = {
                    date: timestampStr,
                    others: cashOthersAmount,
                    grandTotal: cashGrandTotal
                };
                cashHistoryLogs.unshift(logEntry);
                await writeToFirebase('erp/cashHistory', cashHistoryLogs);

                hideLoader();
                showToast("Cash Inventory saved successfully!", "success");
            } catch (err) {
                hideLoader();
                showToast("Failed to save cash inventory.", "error");
            }
        };

        /* CARD INVENTORY AUDIT ACCORDIONS */
        window.renderAccordionInventory = function() {
            const container = document.getElementById('operatorAccordions');
            if (!container) return;
            container.innerHTML = '';

            let grandTotalCards = 0;
            let grandTotalValue = 0;

            OPERATORS_LIST.forEach((op, idx) => {
                const opCards = (cardConfig[op] || []).filter(c => c.active !== false);
                const opQtys = cardQuantities[op] || {};
                const { totalQty, totalVal } = calculateOperatorTotals(op);

                grandTotalCards += totalQty;
                grandTotalValue += totalVal;

                const summaryOpEl = document.getElementById(`summary${op === 'Banglalink' ? 'Bl' : op}Val`);
                if (summaryOpEl) summaryOpEl.innerText = `৳ ${totalVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

                let badgeClass = 'op-gp';
                if (op === 'Banglalink') badgeClass = 'op-bl';
                if (op === 'Robi') badgeClass = 'op-robi';
                if (op === 'Airtel') badgeClass = 'op-airtel';

                const accordionItem = document.createElement('div');
                accordionItem.className = `accordion-item ${idx === 0 ? 'active' : ''}`;
                accordionItem.id = `acc-item-${op}`;

let rowsHtml = '';
// opCards অ্যারে কি না চেক করে নিরাপদ করা হলো
const safeCards = Array.isArray(opCards) ? opCards : Object.values(opCards || {});

safeCards.forEach(card => {
    const q = parseInt(opQtys[card.id]) || 0;
    const lineVal = q * (card.price || 0);

    rowsHtml += `
        <tr>
            <td><strong>${card.name}</strong> <span class="badge badge-success">${card.type}</span></td>
            <td>৳ ${card.price}</td>
            <td>
                <input type="number" min="0" class="inv-qty-input" value="${q}" oninput="updateCardQuantity('${op}', '${card.id}', this.value)">
            </td>
            <td style="text-align: right; font-weight: 700;" id="line-val-${card.id}">৳ ${lineVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        </tr>
    `;
});
                accordionItem.innerHTML = `
                    <div class="accordion-header" onclick="toggleAccordion('${op}')">
                        <div class="accordion-title-box">
                            <span class="op-badge ${badgeClass}">${op}</span>
                            <h3>${op} Operator Cards</h3>
                        </div>
                        <div class="accordion-summary-info">
                            <div class="acc-summary-item">
                                <span>Total Cards</span>
                                <strong id="acc-qty-display-${op}">${totalQty} Pcs</strong>
                            </div>
                            <div class="acc-summary-item">
                                <span>Total Value</span>
                                <strong class="highlight-val" id="acc-val-display-${op}">৳ ${totalVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                            </div>
                            <i class="fa-solid fa-chevron-down accordion-icon"></i>
                        </div>
                    </div>
                    <div class="accordion-content">
                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Card Item</th>
                                        <th>Price (৳)</th>
                                        <th>Quantity</th>
                                        <th style="text-align: right;">Total Value (৳)</th>
                                    </tr>
                                </thead>
                                <tbody>${rowsHtml || '<tr><td colspan="4" style="text-align:center;">No cards configured for this operator.</td></tr>'}</tbody>
                            </table>
                        </div>
                    </div>
                `;
                container.appendChild(accordionItem);
            });

            const grandCountEl = document.getElementById('grandTotalCardsCount');
            const grandValEl = document.getElementById('grandTotalCardsVal');
            if (grandCountEl) grandCountEl.innerText = `${grandTotalCards} Pcs`;
            if (grandValEl) grandValEl.innerText = `৳ ${grandTotalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            const cardAcc = getCardInventoryAccount();
            balanceStore[cardAcc.id] = grandTotalValue;
        };

        window.toggleAccordion = function(op) {
            const item = document.getElementById(`acc-item-${op}`);
            if (item) item.classList.toggle('active');
        };

        window.updateCardQuantity = function(op, cardId, qtyVal) {
            if (!cardQuantities[op]) cardQuantities[op] = {};
            const q = parseInt(qtyVal) || 0;
            cardQuantities[op][cardId] = q;

            const cardObj = (cardConfig[op] || []).find(c => c.id === cardId);
            if (cardObj) {
                const lineVal = q * cardObj.price;
                const lineEl = document.getElementById(`line-val-${cardId}`);
                if (lineEl) lineEl.innerText = `৳ ${lineVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
            }

            const { totalQty, totalVal } = calculateOperatorTotals(op);
            const qtyDisp = document.getElementById(`acc-qty-display-${op}`);
            const valDisp = document.getElementById(`acc-val-display-${op}`);
            if (qtyDisp) qtyDisp.innerText = `${totalQty} Pcs`;
            if (valDisp) valDisp.innerText = `৳ ${totalVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            const summaryOpEl = document.getElementById(`summary${op === 'Banglalink' ? 'Bl' : op}Val`);
            if (summaryOpEl) summaryOpEl.innerText = `৳ ${totalVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            let grandTotalCards = 0;
            let grandTotalValue = 0;
            OPERATORS_LIST.forEach(operator => {
                const res = calculateOperatorTotals(operator);
                grandTotalCards += res.totalQty;
                grandTotalValue += res.totalVal;
            });

            const grandCountEl = document.getElementById('grandTotalCardsCount');
            const grandValEl = document.getElementById('grandTotalCardsVal');
            if (grandCountEl) grandCountEl.innerText = `${grandTotalCards} Pcs`;
            if (grandValEl) grandValEl.innerText = `৳ ${grandTotalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            const cardAcc = getCardInventoryAccount();
            balanceStore[cardAcc.id] = grandTotalValue;
            updateDashboardCards();
        };

        window.saveTodayInventory = async function() {
            showLoader("Saving Card Inventory...");
            try {
                let grandVal = calculateGrandCardInventoryValue();
                const cardAcc = getCardInventoryAccount();
                balanceStore[cardAcc.id] = grandVal;

                await writeToFirebase('erp/cardInventory', cardQuantities);
                await writeToFirebase('erp/balances', balanceStore);

                const now = new Date();
                const dateStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();

                OPERATORS_LIST.forEach(op => {
                    const { totalQty, totalVal } = calculateOperatorTotals(op);
                    if (totalQty > 0) {
                        cardHistoryLogs.unshift({
                            date: dateStr,
                            operator: op,
                            totalCards: totalQty,
                            grandTotalValue: totalVal
                        });
                    }
                });

                await writeToFirebase('erp/cardHistory', cardHistoryLogs);

                hideLoader();
                showToast("Today's Card Inventory saved successfully!", "success");
            } catch (err) {
                hideLoader();
                showToast("Error saving card inventory.", "error");
            }
        };

// Global exports for other modules & admin.html
window.calculateOperatorTotals          = calculateOperatorTotals;
window.calculateGrandCardInventoryValue = calculateGrandCardInventoryValue;
window.calculateCashGrandTotal          = calculateCashGrandTotal;
window.calculateCustomerTotals          = calculateCustomerTotals;
window.calculateCustomerCurrentDue      = calculateCustomerCurrentDue;
window.updateDashboardCards             = updateDashboardCards;
if (typeof updateCashGrandTotalDisplay === 'function') window.updateCashGrandTotalDisplay = updateCashGrandTotalDisplay;
