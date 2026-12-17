/* ==========================================================================
   MODULE: CPSCL
   SUB-SECTION: 1:1 Pixel-Perfect Table Engine with Real Pagination & Controls
   Path: cpscl/student_table_actions.js
   Architecture: Real Count | Visible Bottom Footer (10, 25, 50, 100) | Single Select
   Language: Pure English (Corporate ERP Standard)
   ========================================================================== */

(function () {
    console.log("Loading CPSCL 1:1 Pixel-Perfect Pagination Engine...");

    let allStudentsData = [];
    let currentPage = 1;
    let entriesPerPage = 25;
    let selectedStudent = null;
    let searchQuery = '';
    let statusFilter = 'All';
    let localMutationVersion = 0;

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function showStatusToast(msg, type = 'info') {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type);
            return;
        }
        const toast = document.createElement('div');
        const bg = type === 'success' ? '#15803d' : (type === 'warning' ? '#b45309' : '#1e293b');
        toast.style.cssText = `position:fixed; bottom:24px; right:24px; z-index:100000; background:${bg}; color:#fff; padding:12px 20px; border-radius:10px; font-size:0.88rem; font-weight:700; box-shadow:0 10px 25px rgba(0,0,0,0.2);`;
        toast.innerText = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }

    // 1. Pagination, table, and status pill styles
    function injectPaginationStyles() {
        if (document.getElementById('cpscl-pagination-styles')) return;
        const style = document.createElement('style');
        style.id = 'cpscl-pagination-styles';
        style.innerHTML = `
            /* Table Header */
            .stu-table th {
                background: #ffffff !important;
                color: #8c98a4 !important;
                font-size: 0.75rem !important;
                font-weight: 700 !important;
                text-transform: uppercase !important;
                letter-spacing: 0.5px !important;
                padding: 14px 18px !important;
                border-bottom: 1.5px solid #eef2f5 !important;
                user-select: none;
            }

            /* Table Body Cells */
            .stu-table tbody td {
                color: #334155 !important;
                font-size: 0.87rem !important;
                font-weight: 500 !important;
                padding: 13px 18px !important;
                border-bottom: 1px solid #eef2f5 !important;
            }
            .stu-table tbody td strong,
            .stu-table tbody td span,
            .stu-table tbody td a {
                color: #334155 !important;
                font-weight: 600 !important;
                text-decoration: none !important;
            }

            /* Interactive Status Pill */
            .erp-status-pill {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                gap: 6px !important;
                padding: 4px 12px !important;
                border-radius: 9999px !important;
                font-size: 0.76rem !important;
                font-weight: 700 !important;
                cursor: pointer !important;
                transition: all 0.15s ease !important;
                line-height: 1.3 !important;
            }
            .erp-status-active {
                background: #dcfce7 !important;
                color: #15803d !important;
                border: 1px solid #bbf7d0 !important;
            }
            .erp-status-active:hover {
                background: #bbf7d0 !important;
                border-color: #86efac !important;
            }
            .erp-status-inactive {
                background: #fef2f2 !important;
                color: #b91c1c !important;
                border: 1px solid #fecaca !important;
            }
            .erp-status-inactive:hover {
                background: #fee2e2 !important;
                border-color: #fca5a5 !important;
            }

            /* Zebra Striping */
            .stu-table tbody tr:nth-child(even) { background-color: #f8fafc !important; }
            .stu-table tbody tr:nth-child(odd) { background-color: #ffffff !important; }
            .stu-table tbody tr:hover { background-color: #f1f5f9 !important; }

            /* Row Selection Highlight */
            .stu-table tbody tr.erp-row-selected,
            .stu-table tbody tr.erp-row-selected:nth-child(even),
            .stu-table tbody tr.erp-row-selected:nth-child(odd) {
                background-color: #3b82f6 !important;
            }
            .stu-table tbody tr.erp-row-selected td,
            .stu-table tbody tr.erp-row-selected td *:not(.erp-status-pill) {
                color: #ffffff !important;
            }

            /* Visible Footer Bar */
            .erp-table-footer-bar {
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
                padding: 16px 20px !important;
                background: #ffffff !important;
                border-top: 1.5px solid #eef2f5 !important;
                flex-wrap: wrap !important;
                gap: 15px !important;
                box-sizing: border-box !important;
                width: 100% !important;
            }
            .erp-page-size-wrapper {
                display: flex !important;
                align-items: center !important;
                gap: 8px !important;
                font-size: 0.85rem !important;
                color: #64748b !important;
                font-weight: 500 !important;
            }
            .erp-select-entries {
                padding: 6px 12px !important;
                border: 1px solid #cbd5e1 !important;
                border-radius: 6px !important;
                font-size: 0.85rem !important;
                font-weight: 700 !important;
                color: #1e293b !important;
                outline: none !important;
                background: #ffffff !important;
                cursor: pointer !important;
            }
            .erp-pagination-buttons {
                display: flex !important;
                align-items: center !important;
                gap: 4px !important;
                user-select: none !important;
            }
            .erp-page-btn {
                min-width: 32px !important;
                height: 32px !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 0 8px !important;
                border: 1px solid #e2e8f0 !important;
                background: #ffffff !important;
                color: #475569 !important;
                border-radius: 4px !important;
                font-size: 0.85rem !important;
                font-weight: 600 !important;
                cursor: pointer !important;
                transition: all 0.2s !important;
            }
            .erp-page-btn:hover:not(.disabled):not(.active) {
                background: #f1f5f9 !important;
                border-color: #cbd5e1 !important;
            }
            .erp-page-btn.active {
                background: #3b82f6 !important;
                border-color: #3b82f6 !important;
                color: #ffffff !important;
                font-weight: 700 !important;
            }
            .erp-page-btn.disabled {
                opacity: 0.35 !important;
                cursor: not-allowed !important;
            }

            .btn-tool-danger {
                border-color: #fca5a5 !important;
                color: #dc2626 !important;
                font-weight: 700 !important;
            }
            .btn-tool-danger:hover {
                background-color: #fef2f2 !important;
                border-color: #ef4444 !important;
            }

            /* Status Confirmation Modal */
            .erp-status-modal-overlay {
                position: fixed;
                inset: 0;
                background: rgba(15, 23, 42, 0.55);
                backdrop-filter: blur(3px);
                z-index: 99999;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            .erp-status-modal-card {
                background: #ffffff;
                border-radius: 14px;
                width: 100%;
                max-width: 460px;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
                overflow: hidden;
                border: 1px solid #e2e8f0;
            }
            .erp-status-modal-head {
                background: #f8fafc;
                padding: 14px 20px;
                border-bottom: 1px solid #e2e8f0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .erp-status-modal-head h3 {
                margin: 0;
                font-size: 1rem;
                font-weight: 800;
                color: #0f172a;
            }
            .erp-status-modal-body {
                padding: 20px;
                font-size: 0.92rem;
                line-height: 1.55;
                color: #334155;
                font-weight: 500;
            }
            .erp-status-modal-foot {
                padding: 12px 20px;
                background: #f8fafc;
                border-top: 1px solid #e2e8f0;
                display: flex;
                justify-content: flex-end;
                gap: 10px;
            }
        `;
        document.head.appendChild(style);
    }

    // 2. Inject pagination footer inside student main card
    function ensurePaginationFooterInjected() {
        const studentView = document.getElementById('trust-cpscl-main-view');
        if (!studentView) return;

        const mainCard = studentView.querySelector('.stu-main-card');
        if (!mainCard) return;

        let footer = document.getElementById('erpPaginationFooterBox');
        if (!footer) {
            footer = document.createElement('div');
            footer.id = 'erpPaginationFooterBox';
            footer.className = 'erp-table-footer-bar';
            footer.innerHTML = `
                <div class="erp-page-size-wrapper">
                    <select class="erp-select-entries" id="erpEntriesPerPageSelect" onchange="window.changeCPSCLEntriesPerPage(this.value)">
                        <option value="10">10</option>
                        <option value="25" selected>25</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                    </select>
                    <span>entries per page</span>
                </div>
                <div class="erp-pagination-buttons" id="erpPaginationBtnContainer"></div>
            `;
            mainCard.appendChild(footer);
        } else {
            mainCard.appendChild(footer);
        }
    }

    // 3. Pagination buttons renderer
    function renderPaginationControls(totalItems) {
        const container = document.getElementById('erpPaginationBtnContainer');
        if (!container) return;

        const totalPages = Math.ceil(totalItems / entriesPerPage) || 1;
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        let btnsHtml = '';

        btnsHtml += `<button class="erp-page-btn ${currentPage === 1 ? 'disabled' : ''}" onclick="window.goToCPSCLPage(1)">«</button>`;
        btnsHtml += `<button class="erp-page-btn ${currentPage === 1 ? 'disabled' : ''}" onclick="window.goToCPSCLPage(${currentPage - 1})">&lt;</button>`;

        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

        for (let i = startPage; i <= endPage; i++) {
            btnsHtml += `<button class="erp-page-btn ${i === currentPage ? 'active' : ''}" onclick="window.goToCPSCLPage(${i})">${i}</button>`;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                btnsHtml += `<span style="padding:0 5px; color:#94a3b8; font-weight:700;">...</span>`;
            }
            btnsHtml += `<button class="erp-page-btn" onclick="window.goToCPSCLPage(${totalPages})">${totalPages}</button>`;
        }

        btnsHtml += `<button class="erp-page-btn ${currentPage === totalPages ? 'disabled' : ''}" onclick="window.goToCPSCLPage(${currentPage + 1})">&gt;</button>`;
        btnsHtml += `<button class="erp-page-btn ${currentPage === totalPages ? 'disabled' : ''}" onclick="window.goToCPSCLPage(${totalPages})">»</button>`;

        container.innerHTML = btnsHtml;
    }

    // 4. Update header counter text
    function updateHeaderCounterText(totalItems) {
        const headerDiv = document.querySelector('#trust-cpscl-main-view .stu-table-header div:first-child');
        if (!headerDiv) return;

        let start = totalItems === 0 ? 0 : (currentPage - 1) * entriesPerPage + 1;
        let end = Math.min(currentPage * entriesPerPage, totalItems);

        let selectionHtml = selectedStudent
            ? `<span style="margin-left:14px; color:#64748b; font-weight:500;">1 row selected</span>`
            : '';

        headerDiv.innerHTML = `Showing ${start} to ${end} of ${totalItems} entries ${selectionHtml}`;
    }

    function ensureStatusFilterDropdownOptions() {
        const typeSelect = document.getElementById('dyn_type');
        if (!typeSelect) return;

        const desired = [
            { value: 'All', label: 'All' },
            { value: 'Active', label: 'Active' },
            { value: 'Inactive', label: 'Inactive' },
            { value: 'TC', label: 'TC' }
        ];

        const currentOpts = Array.from(typeSelect.options).map(o => o.value);
        const needsRebuild = desired.some(d => !currentOpts.includes(d.value)) || currentOpts.includes('');
        if (needsRebuild) {
            typeSelect.innerHTML = desired
                .map(d => `<option value="${d.value}">${d.label}</option>`)
                .join('');
        }
        typeSelect.value = statusFilter || 'All';
    }

    function getFilteredStudents() {
        return allStudentsData.filter(s => {
            const stLower = String(s.status || 'Active').trim().toLowerCase();
            if (statusFilter === 'Active' && stLower !== 'active') return false;
            if ((statusFilter === 'Inactive' || statusFilter === 'TC') && stLower === 'active') return false;

            if (!searchQuery) return true;
            const q = searchQuery.toLowerCase();
            return (s.student_name && s.student_name.toLowerCase().includes(q)) ||
                   (s.std_id && String(s.std_id).toLowerCase().includes(q)) ||
                   (s.roll_no && String(s.roll_no).toLowerCase().includes(q));
        });
    }

    // 5. Render paginated student table
    window.renderPaginatedStudentsTable = function () {
        const tbody = document.querySelector('#trust-cpscl-main-view .stu-table tbody');
        if (!tbody) return;

        ensureStatusFilterDropdownOptions();

        const filtered = getFilteredStudents();
        const totalItems = filtered.length;
        ensurePaginationFooterInjected();
        renderPaginationControls(totalItems);
        updateHeaderCounterText(totalItems);

        tbody.innerHTML = '';

        const masterCfg = typeof window.getCPSCLMasterConfig === 'function' ? window.getCPSCLMasterConfig() : {};
        const activeCols = (masterCfg.tableColumns || []).filter(c => c.enabled);
        const colSpan = activeCols.length || 7;

        if (totalItems === 0) {
            tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center; padding:35px; color:#94a3b8;">No student records found matching the current filter.</td></tr>`;
            return;
        }

        const startIndex = (currentPage - 1) * entriesPerPage;
        const pageStudents = filtered.slice(startIndex, startIndex + entriesPerPage);

        pageStudents.forEach((s, idx) => {
            const targetKey = String(s._fbKey || s.id || s.std_id || '').trim();
            const tr = document.createElement('tr');
            tr.dataset.studentId = targetKey;

            if (selectedStudent && (selectedStudent.cloudKey === targetKey || selectedStudent.key === targetKey)) {
                tr.classList.add('erp-row-selected');
            }

            let colsHtml = '';
            activeCols.forEach(col => {
                let val = '-';
                if (col.id === 'col_serial') val = (startIndex + idx + 1);
                else if (col.id === 'col_stdid') val = `<strong>${escapeHtml(s.std_id || s.id || targetKey)}</strong>`;
                else if (col.id === 'col_name') val = `${escapeHtml(s.student_name || '-')}`;
                else if (col.id === 'col_roll') val = escapeHtml(s.roll_no || '-');
                else if (col.id === 'col_father') val = escapeHtml(s.father_name || '-');
                else if (col.id === 'col_mother') val = escapeHtml(s.mother_name || '-');
                else if (col.id === 'col_status') {
                    const rawStatus = String(s.status || 'Active').trim();
                    const isActive = rawStatus.toLowerCase() === 'active';
                    const badgeLabel = isActive ? 'Active' : 'Inactive';
                    const badgeClass = isActive ? 'erp-status-active' : 'erp-status-inactive';
                    const badgeTitle = isActive
                        ? 'Click to deactivate student'
                        : `Status: ${rawStatus}. Click to reactivate student`;
                    val = `<button type="button" class="erp-status-pill ${badgeClass}" data-action="toggle-status" data-fb-key="${escapeHtml(targetKey)}" title="${escapeHtml(badgeTitle)}">${badgeLabel}</button>`;
                } else {
                    val = escapeHtml(s[col.id] || '-');
                }

                colsHtml += `<td>${val}</td>`;
            });

            tr.innerHTML = colsHtml;
            tbody.appendChild(tr);
        });
    };

    // 6. Pagination navigation & page size handlers
    window.goToCPSCLPage = function (pageNum) {
        currentPage = pageNum;
        window.renderPaginatedStudentsTable();
    };

    window.changeCPSCLEntriesPerPage = function (size) {
        entriesPerPage = parseInt(size) || 25;
        currentPage = 1;
        const sel = document.getElementById('erpEntriesPerPageSelect');
        if (sel) sel.value = entriesPerPage;
        window.renderPaginatedStudentsTable();
    };

    // 7. Single-row selection (ignores buttons, inputs, selects)
    function bindTableRowClickEvents() {
        document.addEventListener('click', (e) => {
            const tr = e.target.closest('#trust-cpscl-main-view .stu-table tbody tr');
            if (!tr) return;

            if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;

            const isAlreadySelected = tr.classList.contains('erp-row-selected');

            document.querySelectorAll('#trust-cpscl-main-view .stu-table tbody tr').forEach(row => {
                row.classList.remove('erp-row-selected');
            });
            selectedStudent = null;

            if (!isAlreadySelected) {
                tr.classList.add('erp-row-selected');
                const stdIdCell = tr.children[1];
                const stdIdText = stdIdCell ? stdIdCell.innerText.trim() : '';

                selectedStudent = {
                    key: tr.dataset.studentId || stdIdText,
                    cloudKey: tr.dataset.studentId,
                    stdId: stdIdText,
                    name: tr.children[2] ? tr.children[2].innerText.trim() : 'Student'
                };
            }

            updateHeaderCounterText(getFilteredStudents().length);
        });
    }

    // 8. Live search & Student Type (#dyn_type) filter
    function bindLiveSearchInput() {
        document.addEventListener('input', (e) => {
            if (e.target.classList.contains('stu-search-input')) {
                searchQuery = e.target.value.trim();
                currentPage = 1;
                window.renderPaginatedStudentsTable();
            }
        });

        document.addEventListener('change', (e) => {
            if (e.target && e.target.id === 'dyn_type') {
                statusFilter = e.target.value || 'All';
                currentPage = 1;
                selectedStudent = null;
                window.renderPaginatedStudentsTable();
            }
        });
    }

    // 8b. Interactive status toggle confirmation modal & Firebase leaf write
    function ensureStatusConfirmModal() {
        let modal = document.getElementById('cpsclStatusConfirmModal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'cpsclStatusConfirmModal';
        modal.className = 'erp-status-modal-overlay';
        modal.innerHTML = `
            <div class="erp-status-modal-card" role="dialog" aria-modal="true" aria-labelledby="cpsclStatusModalTitle">
                <div class="erp-status-modal-head">
                    <h3 id="cpsclStatusModalTitle">Confirm Student Status Change</h3>
                    <button type="button" id="cpsclStatusModalCloseBtn" style="border:none; background:transparent; font-size:1.1rem; cursor:pointer; color:#64748b;">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div class="erp-status-modal-body" id="cpsclStatusModalMessage"></div>
                <div class="erp-status-modal-foot">
                    <button type="button" id="cpsclStatusModalCancelBtn" style="padding:8px 16px; border:1px solid #cbd5e1; background:#fff; border-radius:8px; font-weight:700; cursor:pointer; color:#475569;">
                        Cancel
                    </button>
                    <button type="button" id="cpsclStatusModalConfirmBtn" style="padding:8px 18px; border:none; background:#2563eb; color:#fff; border-radius:8px; font-weight:700; cursor:pointer;">
                        Confirm
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        const closeModal = () => { modal.style.display = 'none'; };
        modal.querySelector('#cpsclStatusModalCloseBtn').onclick = closeModal;
        modal.querySelector('#cpsclStatusModalCancelBtn').onclick = closeModal;
        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) closeModal();
        });

        return modal;
    }

    function openStatusConfirmDialog(message, onConfirm) {
        const modal = ensureStatusConfirmModal();
        const msgEl = modal.querySelector('#cpsclStatusModalMessage');
        const confirmBtn = modal.querySelector('#cpsclStatusModalConfirmBtn');

        msgEl.textContent = message;
        confirmBtn.disabled = false;
        confirmBtn.innerText = 'Confirm';

        confirmBtn.onclick = async () => {
            confirmBtn.disabled = true;
            confirmBtn.innerText = 'Updating...';
            try {
                await onConfirm();
                modal.style.display = 'none';
            } catch (err) {
                confirmBtn.disabled = false;
                confirmBtn.innerText = 'Confirm';
                showStatusToast('Failed to update status: ' + (err.message || err), 'error');
            }
        };

        modal.style.display = 'flex';
    }

    function bindStatusToggleAction() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-action="toggle-status"]');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();

            const targetKey = btn.dataset.fbKey;
            if (!targetKey) return;

            const student = allStudentsData.find(s => String(s._fbKey || s.id || s.std_id || '').trim() === targetKey);
            if (!student) return;

            const currentStatus = String(student.status || 'Active').trim();
            const isCurrentlyActive = currentStatus.toLowerCase() === 'active';
            const nextStatus = isCurrentlyActive ? 'Inactive' : 'Active';
            const studentName = student.student_name || student.name || 'Student';
            const displayId = student.std_id || student.id || targetKey;

            const confirmMsg = `Change status of ${studentName} (ID: ${displayId}) to ${nextStatus}? Inactive students will be excluded from new exams, progress cards, and live tabulation.`;

            openStatusConfirmDialog(confirmMsg, async () => {
                const nowIso = new Date().toISOString();
                localMutationVersion++;
                if (typeof window.writeToFirebase === 'function') {
                    await window.writeToFirebase(`cpscl_students/${targetKey}/status`, nextStatus);
                    await window.writeToFirebase(`cpscl_students/${targetKey}/updatedAt`, nowIso);
                }

                const matchIdx = allStudentsData.findIndex(s => String(s._fbKey || s.id || s.std_id || '').trim() === targetKey);
                if (matchIdx !== -1) {
                    allStudentsData[matchIdx].status = nextStatus;
                    allStudentsData[matchIdx].updatedAt = nowIso;
                } else {
                    student.status = nextStatus;
                    student.updatedAt = nowIso;
                }
                localStorage.setItem('cpscl_students_cache', JSON.stringify(allStudentsData));

                window.renderPaginatedStudentsTable();
                showStatusToast(`${studentName} (ID: ${displayId}) marked as ${nextStatus}.`, isCurrentlyActive ? 'warning' : 'success');
            });
        });
    }

    // 9. Live sync from Firebase RTDB and localStorage cache
    function syncStudentsFromCloudAndCache() {
        const localCache = JSON.parse(localStorage.getItem('cpscl_students_cache') || '[]');
        if (localCache.length > 0) {
            allStudentsData = localCache;
            window.renderPaginatedStudentsTable();
        }

        if (window.getDatabase && window.ref && window.get) {
            try {
                const versionAtFetchStart = localMutationVersion;
                const db = window.getDatabase();
                const stuRef = window.ref(db, 'cpscl_students');
                window.get(stuRef).then((snapshot) => {
                    if (versionAtFetchStart !== localMutationVersion) return;
                    if (snapshot.exists()) {
                        const rawVal = snapshot.val();
                        allStudentsData = Array.isArray(rawVal)
                            ? rawVal.map((rec, idx) => (rec && typeof rec === 'object' ? { ...rec, _fbKey: String(idx) } : null)).filter(Boolean)
                            : Object.entries(rawVal).map(([fbKey, rec]) => (rec && typeof rec === 'object' ? { ...rec, _fbKey: fbKey } : null)).filter(Boolean);
                        localStorage.setItem('cpscl_students_cache', JSON.stringify(allStudentsData));
                        window.renderPaginatedStudentsTable();
                    }
                }).catch(err => console.warn("Cloud student sync:", err));
            } catch (e) {}
        }
    }

    // 10. Toolbar Delete button action
    function bindToolbarDeleteAction() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-tool');
            if (!btn) return;
            const text = btn.innerText.trim();

            if (text.includes('Delete') || btn.querySelector('.fa-trash-can')) {
                e.preventDefault();
                executeStudentDeletion();
            }
        });
    }

    async function executeStudentDeletion() {
        if (!selectedStudent) {
            if (typeof window.showToast === 'function') {
                window.showToast("Please click and select a student from the table first!", "warning");
            } else {
                alert("Please click and select a student from the table first!");
            }
            return;
        }

        const confirmText = `Are you sure you want to PERMANENTLY delete student "${selectedStudent.name}" (ID: ${selectedStudent.stdId}) from Cloud?`;
        if (!confirm(confirmText)) return;

        try {
            const targetKey = selectedStudent.cloudKey || selectedStudent.key;
            if (typeof window.writeToFirebase === 'function') {
                await window.writeToFirebase(`cpscl_students/${targetKey}`, null);
            }

            allStudentsData = allStudentsData.filter(s => {
                const sId = String(s.std_id || s.id).trim();
                return sId !== selectedStudent.key && s.id !== targetKey;
            });
            localStorage.setItem('cpscl_students_cache', JSON.stringify(allStudentsData));

            if (typeof window.showToast === 'function') {
                window.showToast(`Student "${selectedStudent.name}" deleted successfully!`, "info");
            }

            selectedStudent = null;
            window.renderPaginatedStudentsTable();
        } catch (err) {
            alert("Error deleting student: " + err.message);
        }
    }

    window.fetchAndRenderRealCPSCLStudents = function () {
        syncStudentsFromCloudAndCache();
    };

    const originalRenderScreen = window.renderDynamicStudentScreen;
    window.renderDynamicStudentScreen = function () {
        if (typeof originalRenderScreen === 'function') {
            originalRenderScreen.apply(this, arguments);
        }
        setTimeout(syncStudentsFromCloudAndCache, 80);
    };

    function init() {
        injectPaginationStyles();
        bindTableRowClickEvents();
        bindLiveSearchInput();
        bindStatusToggleAction();
        bindToolbarDeleteAction();

        syncStudentsFromCloudAndCache();
        setTimeout(syncStudentsFromCloudAndCache, 800);
        setTimeout(syncStudentsFromCloudAndCache, 2000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 150);
    }
})();
