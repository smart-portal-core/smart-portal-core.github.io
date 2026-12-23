/**
 * Mousumi Computer ERP - Master Config Module
 * Handles: Category Management, Account Management & Card Master Config
 */

/* CATEGORY & ACCOUNTS MANAGEMENT */
        window.renderCategoriesTable = function() {
            const tbody = document.getElementById('categoryTableBody');
            const select = document.getElementById('accCatSelect');
            if (!tbody) return;
            tbody.innerHTML = '';
            if (select) select.innerHTML = '';

            categories.sort((a,b) => a.order - b.order).forEach(cat => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${cat.order}</strong></td>
                    <td><strong>${cat.name}</strong></td>
                    <td><span class="badge ${cat.enabled !== false ? 'badge-success' : 'badge-danger'}">${cat.enabled !== false ? 'Active' : 'Disabled'}</span></td>
                    <td>
                        <button class="btn-action btn-edit" onclick="editCategory('${cat.id}')"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn-action btn-delete" onclick="deleteCategory('${cat.id}')"><i class="fa-solid fa-trash"></i></button>
                    </td>
                `;
                tbody.appendChild(tr);

                if (select && cat.enabled !== false) {
                    const opt = document.createElement('option');
                    opt.value = cat.id;
                    opt.innerText = cat.name;
                    select.appendChild(opt);
                }
            });
        };

        window.editCategory = function(id) {
            const cat = categories.find(c => c.id === id);
            if (!cat) return;
            document.getElementById('editCatId').value = cat.id;
            document.getElementById('catNameInput').value = cat.name;
            document.getElementById('catOrderInput').value = cat.order;
        };

        window.deleteCategory = function(id) {
            showConfirmModal({
                title: "Delete Category?",
                message: "Deleting a category will also disable its associated accounts.",
                onConfirm: async () => {
                    showLoader("Deleting Category...");
                    try {
                        categories = categories.filter(c => c.id !== id);
                        await writeToFirebase('erp/categories', categories);
                        renderCategoriesTable();
                        hideLoader();
                        showToast("Category removed.", "success");
                    } catch (err) {
                        hideLoader();
                        showToast("Error deleting category.", "error");
                    }
                }
            });
        };

        document.getElementById('addCategoryForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            showLoader("Saving Category...");
            const editId = document.getElementById('editCatId').value;
            const name = document.getElementById('catNameInput').value.trim();
            const order = parseInt(document.getElementById('catOrderInput').value) || 1;

            try {
                if (editId) {
                    const cat = categories.find(c => c.id === editId);
                    if (cat) { cat.name = name; cat.order = order; }
                } else {
                    categories.push({ id: 'cat_' + Date.now(), name, order, enabled: true });
                }

                await writeToFirebase('erp/categories', categories);
                document.getElementById('addCategoryForm').reset();
                document.getElementById('editCatId').value = '';
                renderCategoriesTable();
                hideLoader();
                showToast("Category saved successfully!", "success");
            } catch (err) {
                hideLoader();
                showToast("Error saving category.", "error");
            }
        });

        window.renderAccountsTable = function() {
            const tbody = document.getElementById('accountTableBody');
            if (!tbody) return;
            tbody.innerHTML = '';

            accounts.forEach(acc => {
                const cat = categories.find(c => c.id === acc.catId);
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${cat ? cat.name : 'Unknown'}</td>
                    <td><strong>${acc.id}</strong></td>
                    <td><strong>${acc.name}</strong></td>
                    <td><span class="badge ${acc.enabled !== false ? 'badge-success' : 'badge-danger'}">${acc.enabled !== false ? 'Active' : 'Disabled'}</span></td>
                    <td>
                        <button class="btn-action btn-edit" onclick="editAccount('${acc.id}')"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn-action btn-delete" onclick="deleteAccount('${acc.id}')"><i class="fa-solid fa-trash"></i></button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        };

        window.editAccount = function(id) {
            const acc = accounts.find(a => a.id === id);
            if (!acc) return;
            document.getElementById('editAccId').value = acc.id;
            document.getElementById('accCatSelect').value = acc.catId;
            document.getElementById('accNameInput').value = acc.name;
        };

        window.deleteAccount = function(id) {
            showConfirmModal({
                title: "Delete Account?",
                message: "Are you sure you want to delete this financial account?",
                onConfirm: async () => {
                    showLoader("Deleting Account...");
                    try {
                        accounts = accounts.filter(a => a.id !== id);
                        await writeToFirebase('erp/accounts', accounts);
                        renderAccountsTable();
                        hideLoader();
                        showToast("Account deleted.", "success");
                    } catch (err) {
                        hideLoader();
                        showToast("Error deleting account.", "error");
                    }
                }
            });
        };

        document.getElementById('addAccountForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            showLoader("Saving Account...");
            const editId = document.getElementById('editAccId').value;
            const catId = document.getElementById('accCatSelect').value;
            const name = document.getElementById('accNameInput').value.trim();

            try {
                if (editId) {
                    const acc = accounts.find(a => a.id === editId);
                    if (acc) { acc.catId = catId; acc.name = name; }
                } else {
                    accounts.push({ id: 'acc_' + Date.now(), catId, name, enabled: true });
                }

                await writeToFirebase('erp/accounts', accounts);
                document.getElementById('addAccountForm').reset();
                document.getElementById('editAccId').value = '';
                renderAccountsTable();
                hideLoader();
                showToast("Account saved!", "success");
            } catch(err) {
                hideLoader();
                showToast("Error saving account.", "error");
            }
        });

        /* BALANCE UPDATE PANEL ENGINE */
        window.openBalanceCategoryByName = (name) => {
    // ক্যাটাগরি খোঁজা (বড় হাত-ছোট হাতের অক্ষরের পার্থক্য দূর করা হয়েছে)
    const cat = categories.find(c => c.name.trim().toLowerCase() === name.trim().toLowerCase());
    
    if(!cat) {
        showToast("Category '" + name + "' not found in database!", "warning");
        return;
    }

    currentActiveCatId = cat.id; 
    document.getElementById('erpFormTitle').innerText = "Update " + cat.name;
    const container = document.getElementById('formFieldsContainer');
    container.innerHTML = '';

    // একাউন্টগুলো খুঁজে ইনপুট তৈরি করা
    const catAccs = accounts.filter(a => a.catId === cat.id);
    if(catAccs.length === 0) {
        container.innerHTML = '<p style="color:red; padding:10px;">এই ক্যাটাগরিতে কোনো একাউন্ট পাওয়া যায়নি।</p>';
    }

    catAccs.forEach(acc => {
        const val = balanceStore[acc.id] || 0;
        container.innerHTML += `
            <div style="margin-bottom:15px; background:#f9f9f9; padding:10px; border-radius:8px; border:1px solid #eee;">
                <label style="font-weight:700; display:block; margin-bottom:5px;">${acc.name}</label>
                <input type="number" step="any" id="inp_${acc.id}" value="${val}" 
                style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; font-size:1rem;">
            </div>`;
    });

    switchMainTab('balance'); 
};

        document.getElementById('balanceUpdateForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            showLoader("Updating Balances...");

            const catAccs = accounts.filter(a => a.catId === currentActiveCatId && a.enabled !== false);
            const now = new Date();
            const dateStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();

            catAccs.forEach(acc => {
                const inputEl = document.getElementById(`inp_${acc.id}`);
                if (inputEl) {
                    const newBal = parseFloat(inputEl.value) || 0;
                    const prevBal = balanceStore[acc.id] || 0;

                    if (newBal !== prevBal) {
                        const diff = newBal - prevBal;
                        balanceStore[acc.id] = newBal;

                        const cat = categories.find(c => c.id === acc.catId);
                        historyLogs.unshift({
                            date: dateStr,
                            category: cat ? cat.name : 'Unknown',
                            accountName: acc.name,
                            previousBalance: prevBal,
                            currentBalance: newBal,
                            difference: diff
                        });
                    }
                }
            });

            try {
                await writeToFirebase('erp/balances', balanceStore);
                await writeToFirebase('erp/fintechHistory', historyLogs);
                updateDashboardCards();
                hideLoader();
                showToast("Balances updated successfully!", "success");
            } catch (err) {
                hideLoader();
                showToast("Error updating balances.", "error");
            }
        });

        /* CARD MASTER CONFIGURATION VIEW */
        window.renderCardMasterView = function() {
            const container = document.getElementById('cardMasterTablesContainer');
            if (!container) return;
            container.innerHTML = '';

            OPERATORS_LIST.forEach(op => {
                const list = cardConfig[op] || [];
                const card = document.createElement('div');
                card.className = 'erp-form-card';
                card.style.maxWidth = '100%';
                card.style.marginBottom = '20px';

                let rows = '';
                list.forEach(c => {
                    rows += `
                        <tr>
                            <td><strong>${c.name}</strong></td>
                            <td><span class="badge badge-success">${c.type}</span></td>
                            <td>৳ ${c.price}</td>
                            <td><span class="badge ${c.active !== false ? 'badge-success' : 'badge-danger'}">${c.active !== false ? 'Active' : 'Inactive'}</span></td>
                            <td>
                                <button class="btn-action btn-edit" onclick="editCardMaster('${op}', '${c.id}')"><i class="fa-solid fa-pen"></i></button>
                                <button class="btn-action btn-delete" onclick="deleteCardMaster('${op}', '${c.id}')"><i class="fa-solid fa-trash"></i></button>
                            </td>
                        </tr>
                    `;
                });

                card.innerHTML = `
                    <div class="erp-form-header">
                        <span><i class="fa-solid fa-sim-card" style="color: #00a8ef;"></i> ${op} Master Cards Configuration</span>
                    </div>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Card Name</th>
                                    <th>Type</th>
                                    <th>Price (৳)</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>${rows || '<tr><td colspan="5" style="text-align:center;">No cards configured.</td></tr>'}</tbody>
                        </table>
                    </div>
                `;
                container.appendChild(card);
            });
        };

        window.resetCardMasterForm = function() {
            document.getElementById('cardMasterId').value = '';
            document.getElementById('cardMasterForm').reset();
        };

        window.editCardMaster = function(op, id) {
            const list = cardConfig[op] || [];
            const c = list.find(item => item.id === id);
            if (!c) return;

            document.getElementById('cardMasterId').value = c.id;
            document.getElementById('cardOperatorSelect').value = op;
            document.getElementById('cardNameMasterInput').value = c.name;
            document.getElementById('cardTypeSelect').value = c.type;
            document.getElementById('cardPriceMasterInput').value = c.price;
            document.getElementById('cardStatusSelect').value = c.active !== false ? 'active' : 'inactive';
        };

        window.deleteCardMaster = function(op, id) {
            showConfirmModal({
                title: "Delete Card Configuration?",
                message: "Removing card item from operator config.",
                onConfirm: async () => {
                    showLoader("Deleting Card...");
                    try {
                        cardConfig[op] = (cardConfig[op] || []).filter(c => c.id !== id);
                        await writeToFirebase('erp/cardConfig', cardConfig);
                        renderCardMasterView();
                        hideLoader();
                        showToast("Card config deleted.", "success");
                    } catch (err) {
                        hideLoader();
                        showToast("Error deleting card.", "error");
                    }
                }
            });
        };

        document.getElementById('cardMasterForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            showLoader("Saving Card Master...");

            const editId = document.getElementById('cardMasterId').value;
            const op = document.getElementById('cardOperatorSelect').value;
            const name = document.getElementById('cardNameMasterInput').value.trim();
            const type = document.getElementById('cardTypeSelect').value;
            const price = parseFloat(document.getElementById('cardPriceMasterInput').value) || 0;
            const active = document.getElementById('cardStatusSelect').value === 'active';

            try {
                if (!cardConfig[op]) cardConfig[op] = [];

                if (editId) {
                    const c = cardConfig[op].find(item => item.id === editId);
                    if (c) { c.name = name; c.type = type; c.price = price; c.active = active; }
                } else {
                    cardConfig[op].push({ id: 'card_' + Date.now(), name, type, price, active });
                }

                await writeToFirebase('erp/cardConfig', cardConfig);
                resetCardMasterForm();
                renderCardMasterView();
                hideLoader();
                showToast("Card master configuration saved!", "success");
            } catch (err) {
                hideLoader();
                showToast("Error saving card master.", "error");
            }
        });
