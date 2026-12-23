/**
 * Mousumi Computer ERP - Customer Ledger, Statements & Due Summary
 */

/* CUSTOMER MANAGEMENT RENDERERS & ACTIONS */
        function populateCustomerSelectDropdowns() {
            const selects = ['txCustSelect', 'ledgerSelectCustomer'];
            selects.forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                const currentVal = el.value;
                el.innerHTML = '<option value="">-- Select Customer --</option>';

                customers.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c.id;
                    opt.innerText = `${c.name} (${c.phone || 'No Phone'})`;
                    el.appendChild(opt);
                });

                if (currentVal) el.value = currentVal;
            });
        }

        window.resetCustomerForm = function() {
            document.getElementById('custEditId').value = '';
            document.getElementById('customerMgmtForm').reset();
            document.getElementById('customerFormTitle').innerHTML = '<i class="fa-solid fa-user-plus" style="color: #00a8ef;"></i> Add New Customer';
        };

const custForm = document.getElementById('customerMgmtForm');
        if (custForm) {
            custForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                showLoader("Saving Customer...");
                const editId = document.getElementById('custEditId').value;
                const name = document.getElementById('custName').value.trim();
                const phone = document.getElementById('custPhone').value.trim();
                const address = document.getElementById('custAddress').value.trim();
                const openingBalance = parseFloat(document.getElementById('custOpeningBal').value) || 0;
                const status = document.getElementById('custStatus').value;

                try {
                    let targetCust = null;
                    if (editId) {
                        const idx = customers.findIndex(c => c.id === editId);
                        if (idx !== -1) {
                            customers[idx] = { ...customers[idx], name, phone, address, openingBalance, status };
                            targetCust = customers[idx];
                        }
                    } else {
                        const newCust = {
                            id: 'cust_' + Date.now(),
                            name,
                            phone,
                            address,
                            openingBalance,
                            status
                        };
                        customers.push(newCust);
                        targetCust = newCust;
                    }
                    
                    if (targetCust) {
                        await writeToFirebase('customers/' + targetCust.id, targetCust);
                    }
                    resetCustomerForm();
                    renderCustomerListTable();
                    hideLoader();
                    showToast("Customer saved successfully!", "success");
                } catch (err) {
                    hideLoader();
                    showToast("Failed to save customer.", "error");
                }
            });
        }
        
        window.editCustomer = function(id) {
            const c = customers.find(item => item.id === id);
            if (!c) return;

            document.getElementById('custEditId').value = c.id;
            document.getElementById('custName').value = c.name;
            document.getElementById('custPhone').value = c.phone || '';
            document.getElementById('custAddress').value = c.address || '';
            document.getElementById('custOpeningBal').value = c.openingBalance || 0;
            document.getElementById('custStatus').value = c.status || 'Active';

            document.getElementById('customerFormTitle').innerHTML = '<i class="fa-solid fa-user-pen" style="color: #00a8ef;"></i> Edit Customer Information';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        window.deleteCustomer = function(id) {
            showConfirmModal({
                title: "Delete Customer?",
                message: "This will remove the customer record permanently.",
                onConfirm: async () => {
                    showLoader("Deleting Customer...");
                    try {
                        customers = customers.filter(c => c.id !== id);
                        await writeToFirebase('customers/' + id, null);
                        renderCustomerListTable();
                        hideLoader();
                        showToast("Customer deleted.", "success");
                    } catch (err) {
                        hideLoader();
                        showToast("Error deleting customer.", "error");
                    }
                }
            });
        };
        window.handleTxTypeChange = function() {
            const type = document.getElementById('txType').value;
            const debitInp = document.getElementById('txDebit');
            const creditInp = document.getElementById('txCredit');

            if (type === 'Debit') {
                debitInp.disabled = false;
                debitInp.style.background = '#ffffff';
                creditInp.disabled = true;
                creditInp.value = '0';
                creditInp.style.background = '#f3f4f6';
            } else {
                debitInp.disabled = true;
                debitInp.value = '0';
                debitInp.style.background = '#f3f4f6';
                creditInp.disabled = false;
                creditInp.style.background = '#ffffff';
            }
        };

        document.getElementById('transactionEntryForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const customerId = document.getElementById('txCustSelect').value;
            if (!customerId) {
                showToast("Please select a customer.", "warning");
                return;
            }

            showLoader("Saving Transaction...");

            const type = document.getElementById('txType').value;
            const debit = parseFloat(document.getElementById('txDebit').value) || 0;
            const credit = parseFloat(document.getElementById('txCredit').value) || 0;
            const date = document.getElementById('txDate').value;
            const time = document.getElementById('txTime').value;
            const description = document.getElementById('txDescription').value.trim();

            const txObj = {
                id: 'tx_' + Date.now(),
                customerId,
                type,
                debit,
                credit,
                date,
                time,
                description
            };

            try {
                customerTransactions.push(txObj);
                await writeToFirebase('transactions/' + txObj.id, txObj);

                document.getElementById('transactionEntryForm').reset();
                document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
                document.getElementById('txTime').value = new Date().toTimeString().split(' ')[0].substring(0,5);
                handleTxTypeChange();

                hideLoader();
                showToast("Transaction saved successfully!", "success");
            } catch(err) {
                hideLoader();
                showToast("Error saving transaction.", "error");
            }
        });

        window.openCustomerLedgerDirect = function(custId) {
            if (!custId) return;
            activeViewingCustomerId = custId;
            switchCustomerSubSection('cust-ledger-section');
            renderCustomerStatement(custId);
        };


        window.filterCustomerStatement = function() {
            if (activeViewingCustomerId) renderCustomerStatement(activeViewingCustomerId);
        };

        window.resetCustomerStatementFilter = function() {
            if(document.getElementById('stmtFromDate')) document.getElementById('stmtFromDate').value = '';
            if(document.getElementById('stmtToDate')) document.getElementById('stmtToDate').value = '';
            if (activeViewingCustomerId) renderCustomerStatement(activeViewingCustomerId);
        };

        window.printCustomerStatementPDF = function() { window.print(); };

        window.exportCustomerStatementExcel = function() {
            if (!activeViewingCustomerId) return;
            const cust = customers.find(c => c.id === activeViewingCustomerId);
            if (!cust) return;
            const txs = customerTransactions.filter(t => t.customerId === activeViewingCustomerId);
            let running = parseFloat(cust.openingBalance) || 0;
            const data = [["Customer Statement - Mousumi Computer"], ["Customer Name:", cust.name, "ID:", cust.id], ["Phone:", cust.phone || '', "Address:", cust.address || ''], [], ["Date & Time", "Description", "Debit (৳)", "Credit (৳)", "Balance (৳)"], ["Initial", "Opening Balance", 0, 0, running]];
            txs.forEach(t => {
                running += ((parseFloat(t.debit) || 0) - (parseFloat(t.credit) || 0));
                data.push([`${t.date} ${t.time}`, t.description || '', t.debit, t.credit, running]);
            });
            const ws = XLSX.utils.aoa_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Customer Statement");
            XLSX.writeFile(wb, `${cust.name}_Statement.xlsx`);
        };

        window.renderDueSummarySection = function() {
            const totals = calculateCustomerTotals();
            const totalCust = totals.totalCustomers || 0;
            const dueCust = totals.dueCount || totals.custWithDue || 0;
            const totalDue = totals.totalReceivable !== undefined ? totals.totalReceivable : (totals.totalOutstanding || 0);

            if(document.getElementById('dueCardTotalCust')) document.getElementById('dueCardTotalCust').innerText = totalCust;
            if(document.getElementById('dueCardCustWithDue')) document.getElementById('dueCardCustWithDue').innerText = dueCust;
            if(document.getElementById('dueCardTotalOutstanding')) {
                document.getElementById('dueCardTotalOutstanding').innerText = `৳ ${Number(totalDue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
            }
        const tbody = document.getElementById('highestDueTableBody');
            if (!tbody) return;
            tbody.innerHTML = '';

            const dueList = customers.map(c => ({
                ...c,
                due: calculateCustomerCurrentDue(c.id)
            })).filter(c => c.due > 0).sort((a,b) => b.due - a.due);

            if (dueList.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #9ca3af;">No outstanding dues found.</td></tr>';
                return;
            }

            dueList.forEach((c, index) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>#${index + 1}</strong></td>
                    <td>${c.id}</td>
                    <td><strong>${c.name}</strong></td>
                    <td>${c.phone || '-'}</td>
                    <td style="font-weight: 800; color: #e11d48;">৳ ${c.due.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td style="text-align: center;">
                        <button class="btn-action btn-edit" onclick="openCustomerLedgerDirect('${c.id}')"><i class="fa-solid fa-eye"></i> View Statement</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        };

        window.exportOutstandingDueExcel = function() {
            const data = [
                ["Mousumi Computer - Customer Due Report"],
                ["Generated On:", new Date().toLocaleString()],
                [],
                ["Rank", "Customer ID", "Customer Name", "Phone", "Outstanding Due (৳)"]
            ];

            const dueList = customers.map(c => ({
                ...c,
                due: calculateCustomerCurrentDue(c.id)
            })).filter(c => c.due > 0).sort((a,b) => b.due - a.due);

            dueList.forEach((c, idx) => {
                data.push([idx + 1, c.id, c.name, c.phone || '', c.due]);
            });

            const ws = XLSX.utils.aoa_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Outstanding Dues");
            XLSX.writeFile(wb, "Customer_Outstanding_Dues.xlsx");
        };

// Global exports for other modules & admin.html
if (typeof populateCustomerSelectDropdowns === 'function') window.populateCustomerSelectDropdowns = populateCustomerSelectDropdowns;
if (typeof renderCustomerListTable === 'function')         window.renderCustomerListTable = renderCustomerListTable;
if (typeof renderCustomerStatement === 'function')         window.renderCustomerStatement = renderCustomerStatement;
