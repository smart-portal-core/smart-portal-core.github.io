// ============================================================
//  PF & GRATUITY MODULE — pf_ledger_view.js
//  Purpose : Employee Gratuity Ledger View for CPSCL
//            - Split layout: Left scrollable employee list,
//              Right interactive official Gratuity statement.
//            - Realtime sync from Firebase RTDB (cpscl_pf_gratuity/employees).
//            - Live Search by ID, Name, or Designation.
//            - Dynamic Cutoff Month selector (auto-recalculates).
//            - Summary cards (Sum Amount, EQB, Interest, Tax, Net Due).
//            - Print Official Statement & CSV Export actions.
//  Namespace: PFLedgerView
//  Depends  : PFCalculationEngine, PFPrintManager, PFSettings
// ============================================================

'use strict';

const PFLedgerView = (() => {

    // ── Module State ──────────────────────────────────────────
    let _employees         = [];     // Raw employees list from Firebase RTDB
    let _filteredEmployees = [];     // Filtered employees for list view
    let _selectedEmpId     = null;   // Active selected employee ID
    let _cutoffMonth       = '2023-06'; // Default cutoff month (YYYY-MM)
    let _searchQuery       = '';     // Live search filter query
    let _activeTab         = 'gratuity'; // 'gratuity' | 'pf'
    let _currentStatement  = null;   // Latest computed Gratuity statement object
    let _currentPFStatement= null;   // Latest computed PF statement object
    let _isLoading         = false;  // Loading indicator flag
    let _legacyRecords     = [];     // Fallback / legacy upload records

    const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    // ── Helper formatters ─────────────────────────────────────
    function _fmt(amount) {
        if (typeof PFCalculationEngine !== 'undefined' && typeof PFCalculationEngine.formatBDT === 'function') {
            return PFCalculationEngine.formatBDT(amount);
        }
        return '৳ ' + Math.round(Number(amount) || 0).toLocaleString('en-IN');
    }

    function _fmtNum(amount) {
        if (typeof PFCalculationEngine !== 'undefined' && typeof PFCalculationEngine.formatNumber === 'function') {
            return PFCalculationEngine.formatNumber(amount);
        }
        return Math.round(Number(amount) || 0).toLocaleString('en-IN');
    }

    function _toast(msg, type = 'info') {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type);
        } else {
            console.log(`[PFLedgerView][${type}]`, msg);
        }
    }

    // ── Firebase RTDB Data Fetcher ────────────────────────────
    /**
     * Load historical Gratuity data from Firebase RTDB path: cpscl_pf_gratuity/employees
     */
    async function loadEmployeesFromFirebase() {
        _isLoading = true;
        _renderLoadingState();

        try {
            let data = null;

            // Strategy 1: Use window.getDatabase + window.ref + window.get
            const db = (typeof window.getDatabase === 'function') ? window.getDatabase() : null;
            const refFn = window.ref;
            let getFn = window.get;

            if (db && typeof refFn === 'function') {
                try {
                    if (typeof getFn !== 'function') {
                        const fb = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
                        getFn = fb.get;
                    }
                    if (typeof getFn === 'function') {
                        const empRef = refFn(db, 'cpscl_pf_gratuity/employees');
                        const snap = await getFn(empRef);
                        if (snap && snap.exists()) {
                            data = snap.val();
                        }
                    }
                } catch (fbErr) {
                    console.warn('[PFLedgerView] Direct RTDB SDK get failed, falling back to REST endpoint:', fbErr);
                }
            }

            // Strategy 2: Fallback to REST endpoint
            if (!data) {
                const res = await fetch('https://mousumi-computer-default-rtdb.firebaseio.com/cpscl_pf_gratuity/employees.json');
                if (res.ok) {
                    data = await res.json();
                }
            }

            // Convert object to array
            if (data && typeof data === 'object') {
                if (Array.isArray(data)) {
                    _employees = data.filter(Boolean);
                } else {
                    _employees = Object.keys(data).map(k => {
                        const item = data[k];
                        if (item && typeof item === 'object') {
                            if (!item.empId) item.empId = k;
                            return item;
                        }
                        return null;
                    }).filter(Boolean);
                }
            } else {
                _employees = [];
            }

            // Sort employees by numeric ID if possible, else alphabetically
            _employees.sort((a, b) => {
                const idA = parseInt(String(a.empId).replace(/\D/g, ''), 10);
                const idB = parseInt(String(b.empId).replace(/\D/g, ''), 10);
                if (!isNaN(idA) && !isNaN(idB) && idA !== idB) return idA - idB;
                return String(a.name || '').localeCompare(String(b.name || ''));
            });

            // Auto-detect max recorded month to initialize cutoff if applicable
            let maxRecordedMonth = '';
            _employees.forEach(emp => {
                if (emp.gratuity_ledger) {
                    Object.keys(emp.gratuity_ledger).forEach(m => {
                        if (/^\d{4}-\d{2}$/.test(m) && (parseFloat(emp.gratuity_ledger[m]) || 0) > 0) {
                            if (!maxRecordedMonth || m > maxRecordedMonth) {
                                maxRecordedMonth = m;
                            }
                        }
                    });
                }
                if (emp.pf_ledger) {
                    Object.keys(emp.pf_ledger).forEach(m => {
                        if (/^\d{4}-\d{2}$/.test(m) && (parseFloat(emp.pf_ledger[m]) || 0) > 0) {
                            if (!maxRecordedMonth || m > maxRecordedMonth) {
                                maxRecordedMonth = m;
                            }
                        }
                    });
                }
            });

            if (maxRecordedMonth) {
                _cutoffMonth = maxRecordedMonth;
            }

            // Select first employee if none selected
            if (_employees.length > 0) {
                if (!_selectedEmpId || !_employees.some(e => e.empId === _selectedEmpId)) {
                    _selectedEmpId = _employees[0].empId;
                }
            } else {
                _selectedEmpId = null;
            }

            _applyFilter();
            _isLoading = false;
            _renderLayout();

        } catch (err) {
            _isLoading = false;
            console.error('[PFLedgerView] Error loading employees:', err);
            _toast('Failed to load Gratuity records from Firebase: ' + err.message, 'error');
            _renderErrorState(err.message);
        }
    }

    // ── Search & Filter Logic ─────────────────────────────────
    function _applyFilter() {
        const q = (_searchQuery || '').trim().toLowerCase();
        if (!q) {
            _filteredEmployees = [..._employees];
        } else {
            _filteredEmployees = _employees.filter(emp => {
                const idStr = String(emp.empId || '').toLowerCase();
                const nameStr = String(emp.name || '').toLowerCase();
                const desigStr = String(emp.designation || '').toLowerCase();
                return idStr.includes(q) || nameStr.includes(q) || desigStr.includes(q);
            });
        }
    }

    function _onSearch(query) {
        _searchQuery = query;
        _applyFilter();
        _renderSidebarList();
    }

    function _onCutoffChange(val) {
        if (!val || !/^\d{4}-\d{2}$/.test(val)) return;
        _cutoffMonth = val;
        _renderMainStatement();
    }

    function selectEmployee(empId) {
        _selectedEmpId = empId;
        _renderSidebarList(); // Update active highlight
        _renderMainStatement(); // Recalculate & re-render statement
    }

    function switchTab(tab) {
        if (tab !== 'gratuity' && tab !== 'pf') return;
        _activeTab = tab;
        _renderSidebarList(); // Update highlight/badges if needed
        _renderMainStatement();
    }

    // ── Main View Renderer ────────────────────────────────────
    /**
     * Render the Employee Ledger panel into #pf-view-container.
     * Called by PFMain.switchView('pf-ledger').
     */
    function renderLedgerView() {
        const container = document.getElementById('pf-view-container');
        if (!container) return;

        // If no data loaded yet, load from Firebase
        if (_employees.length === 0) {
            loadEmployeesFromFirebase();
        } else {
            _applyFilter();
            _renderLayout();
        }
    }

    /**
     * Render overall container skeleton
     */
    function _renderLayout() {
        const container = document.getElementById('pf-view-container');
        if (!container) return;

        container.innerHTML = `
        <div id="pf-ledger" class="pf-ledger-wrapper" style="display:flex; flex-direction:column; gap:16px;">
            
            <!-- Top Controls Card -->
            <div style="background:#fff; border-radius:14px; border:1px solid #e2e8f0; padding:18px 22px; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
                    <div>
                        <h2 style="font-size:1.3rem; font-weight:800; color:#1e293b; margin:0; display:flex; align-items:center; gap:10px;">
                            <i class="fa-solid fa-file-invoice-dollar" style="color:#4f46e5;"></i>
                            Cantonment Public School & College Lalmonirhat
                        </h2>
                        <p style="font-size:0.84rem; color:#64748b; margin:4px 0 0 0;">
                            Employee Gratuity &amp; Provident Fund (PF) Dual Ledger Statement Engine
                        </p>
                    </div>

                    <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                        <!-- Cutoff Month Selector -->
                        <div style="display:flex; align-items:center; gap:8px; background:#f8fafc; padding:6px 12px; border-radius:10px; border:1.5px solid #e2e8f0;">
                            <label for="pf-cutoff-month" class="pf-label" style="margin:0; font-size:0.8rem; white-space:nowrap; color:#475569;">
                                <i class="fa-regular fa-calendar-days" style="color:#4f46e5; margin-right:4px;"></i> Cutoff Month:
                            </label>
                            <input type="month" id="pf-cutoff-month"
                                   class="pf-input"
                                   style="width:145px; padding:6px 10px; font-weight:700; color:#1e293b; border:1px solid #cbd5e1; border-radius:8px; background:#fff;"
                                   value="${_cutoffMonth}"
                                   onchange="PFLedgerView._onCutoffChange(this.value)">
                        </div>

                        <!-- Sync Button -->
                        <button onclick="PFLedgerView.reloadFromFirebase()"
                                title="Sync live data from Firebase RTDB"
                                style="display:flex; align-items:center; gap:6px; padding:9px 14px; background:#f1f5f9; color:#334155; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700; font-size:0.85rem; cursor:pointer; transition:all 0.15s;"
                                onmouseover="this.style.background='#e2e8f0'"
                                onmouseout="this.style.background='#f1f5f9'">
                            <i class="fa-solid fa-rotate"></i> Sync Data
                        </button>
                    </div>
                </div>

                <!-- Live Search Bar -->
                <div style="margin-top:14px; position:relative;">
                    <i class="fa-solid fa-magnifying-glass" style="position:absolute; left:14px; top:50%; transform:translateY(-50%); color:#94a3b8; font-size:0.9rem;"></i>
                    <input id="pf-ledger-search"
                           type="search"
                           placeholder="Live search by Employee ID (e.g. 23), Name, or Designation..."
                           class="pf-input"
                           style="padding-left:38px; width:100%; border-radius:10px; font-size:0.9rem;"
                           value="${_searchQuery}"
                           oninput="PFLedgerView._onSearch(this.value)">
                </div>
            </div>

            <!-- Two-Column Split Layout -->
            <div class="pf-ledger-grid" style="display:grid; grid-template-columns: 340px 1fr; gap:18px; align-items:flex-start;">
                
                <!-- Left Sidebar: Employee List -->
                <div style="background:#fff; border-radius:14px; border:1px solid #e2e8f0; box-shadow:0 1px 4px rgba(0,0,0,0.03); overflow:hidden; display:flex; flex-direction:column;">
                    <div style="padding:14px 16px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-size:0.85rem; font-weight:700; color:#334155;">
                            <i class="fa-solid fa-users" style="color:#4f46e5; margin-right:6px;"></i> Employees
                        </span>
                        <span id="pf-sidebar-count" style="font-size:0.75rem; font-weight:700; color:#475569; background:#e2e8f0; padding:2px 8px; border-radius:12px;">
                            ${_filteredEmployees.length} of ${_employees.length}
                        </span>
                    </div>

                    <!-- Scrollable List of Employees -->
                    <div id="pf-employee-sidebar-list" style="overflow-y:auto; max-height:calc(100vh - 290px); min-height:480px; padding:10px; display:flex; flex-direction:column; gap:8px;">
                        <!-- Rendered by _renderSidebarList() -->
                    </div>
                </div>

                <!-- Right Main Panel: Statement View -->
                <div id="pf-statement-main-panel" style="background:#fff; border-radius:14px; border:1px solid #e2e8f0; box-shadow:0 1px 4px rgba(0,0,0,0.03); padding:24px; min-width:0;">
                    <!-- Rendered by _renderMainStatement() -->
                </div>

            </div>

        </div>`;

        _renderSidebarList();
        _renderMainStatement();
    }

    // ── Sidebar Employee List Renderer ────────────────────────
    function _renderSidebarList() {
        const listEl = document.getElementById('pf-employee-sidebar-list');
        const countEl = document.getElementById('pf-sidebar-count');
        if (countEl) countEl.textContent = `${_filteredEmployees.length} of ${_employees.length}`;
        if (!listEl) return;

        if (_filteredEmployees.length === 0) {
            listEl.innerHTML = `
                <div style="text-align:center; padding:40px 16px; color:#94a3b8;">
                    <i class="fa-solid fa-user-xmark" style="font-size:1.8rem; margin-bottom:8px; color:#cbd5e1;"></i>
                    <p style="font-size:0.85rem; margin:0;">No employees match "${_searchQuery}".</p>
                </div>`;
            return;
        }

        listEl.innerHTML = _filteredEmployees.map(emp => {
            const isSelected = emp.empId === _selectedEmpId;
            const histGratuity = emp.totalHistoricalGratuity || 0;
            const histPF = emp.totalHistoricalPF || 0;
            const bg = isSelected ? '#eef2ff' : '#fff';
            const border = isSelected ? '1.5px solid #6366f1' : '1px solid #f1f5f9';
            const shadow = isSelected ? 'box-shadow:0 2px 8px rgba(99,102,241,0.15);' : '';

            return `
            <div onclick="PFLedgerView.selectEmployee('${emp.empId}')"
                 style="background:${bg}; border:${border}; ${shadow} border-radius:10px; padding:12px 14px; cursor:pointer; transition:all 0.15s; display:flex; flex-direction:column; gap:4px;"
                 onmouseover="if(!${isSelected}) this.style.background='#f8fafc';"
                 onmouseout="if(!${isSelected}) this.style.background='#fff';">
                
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <span style="font-size:0.9rem; font-weight:700; color:#1e293b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                        ${emp.name || 'Unnamed Employee'}
                    </span>
                    <span style="font-size:0.72rem; font-weight:800; background:#e2e8f0; color:#334155; padding:2px 6px; border-radius:4px; white-space:nowrap;">
                        ${emp.empId}
                    </span>
                </div>

                <div style="font-size:0.78rem; color:#64748b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${emp.designation || 'Staff / Faculty'}
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-top:6px; flex-wrap:wrap;">
                    <span title="Base Gratuity" style="font-size:0.72rem; font-weight:700; background:#eff6ff; color:#1d4ed8; padding:2px 7px; border-radius:6px; border:1px solid #bfdbfe; display:inline-flex; align-items:center; gap:3px;">
                        <span style="font-size:0.68rem; color:#64748b;">🎓 Gratuity:</span> ${_fmt(histGratuity)}
                    </span>
                    <span title="Total Historical PF" style="font-size:0.72rem; font-weight:700; background:#ecfdf5; color:#047857; padding:2px 7px; border-radius:6px; border:1px solid #a7f3d0; display:inline-flex; align-items:center; gap:3px;">
                        <span style="font-size:0.68rem; color:#64748b;">🏦 PF:</span> ${_fmt(histPF)}
                    </span>
                </div>
            </div>`;
        }).join('');
    }

    // ── Main Statement Renderer ───────────────────────────────
    function _renderMainStatement() {
        const panel = document.getElementById('pf-statement-main-panel');
        if (!panel) return;

        const employee = _employees.find(e => e.empId === _selectedEmpId);
        if (!employee) {
            panel.innerHTML = `
                <div style="text-align:center; padding:60px 20px; color:#94a3b8;">
                    <i class="fa-solid fa-hand-pointer" style="font-size:2.4rem; color:#cbd5e1; margin-bottom:12px;"></i>
                    <h3 style="font-size:1.1rem; color:#475569; margin:0 0 6px 0;">No Employee Selected</h3>
                    <p style="font-size:0.86rem; margin:0;">Please select an employee from the left panel to calculate and view their official statement.</p>
                </div>`;
            _currentStatement = null;
            _currentPFStatement = null;
            return;
        }

        // Top Segmented Switcher / Tab Bar
        const tabBarHtml = `
        <div style="display:flex; background:#f1f5f9; padding:4px; border-radius:12px; margin-bottom:18px; border:1.5px solid #e2e8f0; width:fit-content; gap:4px;">
            <button type="button"
                    onclick="PFLedgerView.switchTab('gratuity')"
                    style="display:flex; align-items:center; gap:8px; padding:8px 18px; border-radius:9px; font-weight:700; font-size:0.88rem; cursor:pointer; border:none; transition:all 0.15s;
                           background:${_activeTab === 'gratuity' ? '#4f46e5' : 'transparent'};
                           color:${_activeTab === 'gratuity' ? '#fff' : '#64748b'};
                           box-shadow:${_activeTab === 'gratuity' ? '0 2px 8px rgba(79,70,229,0.3)' : 'none'};">
                🎓 Gratuity Statement
            </button>
            <button type="button"
                    onclick="PFLedgerView.switchTab('pf')"
                    style="display:flex; align-items:center; gap:8px; padding:8px 18px; border-radius:9px; font-weight:700; font-size:0.88rem; cursor:pointer; border:none; transition:all 0.15s;
                           background:${_activeTab === 'pf' ? '#059669' : 'transparent'};
                           color:${_activeTab === 'pf' ? '#fff' : '#64748b'};
                           box-shadow:${_activeTab === 'pf' ? '0 2px 8px rgba(5,150,105,0.3)' : 'none'};">
                🏦 Provident Fund (PF)
            </button>
        </div>`;

        if (_activeTab === 'pf') {
            panel.innerHTML = tabBarHtml + _renderPFContent(employee);
        } else {
            // Calculate Gratuity Statement
            try {
                const config = (typeof window.PFSettings !== 'undefined' && typeof window.PFSettings.getSettings === 'function')
                    ? window.PFSettings.getSettings()
                    : { interestRate: 4, taxRate: 10 };

                _currentStatement = PFCalculationEngine.calculateGratuityStatement(employee, _cutoffMonth, config);
            } catch (calcErr) {
                panel.innerHTML = tabBarHtml + `
                    <div style="padding:24px; background:#fff1f2; border:1px solid #fecdd3; border-radius:10px; color:#9f1239;">
                        <i class="fa-solid fa-triangle-exclamation" style="margin-right:8px;"></i>
                        Calculation error: ${calcErr.message}
                    </div>`;
                _currentStatement = null;
                return;
            }

            panel.innerHTML = tabBarHtml + _renderGratuityContent(_currentStatement);
        }
    }

    // ── Gratuity Statement Layout ─────────────────────────────
    function _renderGratuityContent(stmt) {
        const s = stmt.summary;

        // Rows HTML
        const tableRows = stmt.rows.length === 0
            ? `<tr><td colspan="6" style="text-align:center; padding:36px; color:#94a3b8;">No recorded monthly contribution found up to ${stmt.cutoffFormatted}.</td></tr>`
            : stmt.rows.map((row, i) => `
                <tr style="background:${i % 2 === 0 ? '#fff' : '#f8fafc'}; transition:background 0.1s;"
                    onmouseover="this.style.background='#eef2ff'"
                    onmouseout="this.style.background='${i % 2 === 0 ? '#fff' : '#f8fafc'}'">
                    <td style="padding:8px 12px; text-align:center; color:#64748b; font-weight:600; border-bottom:1px solid #f1f5f9;">${row.sn}</td>
                    <td style="padding:8px 12px; font-weight:700; color:#1e293b; border-bottom:1px solid #f1f5f9;">${row.month}</td>
                    <td style="padding:8px 12px; text-align:right; font-weight:600; color:#0f172a; border-bottom:1px solid #f1f5f9;">${_fmtNum(row.amount)}</td>
                    <td style="padding:8px 12px; text-align:center; font-weight:700; color:#4f46e5; border-bottom:1px solid #f1f5f9;">${row.usingMonth}</td>
                    <td style="padding:8px 12px; text-align:right; font-weight:700; color:#1e293b; border-bottom:1px solid #f1f5f9;">${_fmtNum(row.total)}</td>
                    <td style="padding:8px 12px; text-align:center; color:#94a3b8; font-size:0.8rem; border-bottom:1px solid #f1f5f9;">${row.rmks || '—'}</td>
                </tr>
            `).join('');

        return `
        <div style="display:flex; flex-direction:column; gap:20px;">
            
            <!-- Employee Info Header & Actions -->
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; border-bottom:2px solid #f1f5f9; padding-bottom:18px;">
                <div>
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:4px;">
                        <h2 style="font-size:1.35rem; font-weight:800; color:#1e1b4b; margin:0;">
                            ${stmt.employee.name}
                        </h2>
                        <span style="background:#e0e7ff; color:#3730a3; font-size:0.75rem; font-weight:800; padding:3px 8px; border-radius:6px;">
                            ID: ${stmt.employee.empId}
                        </span>
                    </div>
                    <div style="font-size:0.9rem; color:#475569; font-weight:600; margin-bottom:6px;">
                        <i class="fa-solid fa-briefcase" style="color:#64748b; margin-right:6px;"></i>${stmt.employee.designation || 'Faculty / Staff'}
                    </div>
                    <div style="font-size:0.82rem; color:#64748b; display:flex; align-items:center; gap:8px;">
                        <span style="background:#f1f5f9; padding:3px 8px; border-radius:6px; color:#334155;">
                            <i class="fa-solid fa-calendar-range" style="color:#4f46e5; margin-right:4px;"></i>
                            Period: <strong>${stmt.periodRange}</strong>
                        </span>
                        <span style="background:#ecfdf5; padding:3px 8px; border-radius:6px; color:#065f46;">
                            Cutoff: <strong>${stmt.cutoffFormatted}</strong>
                        </span>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <button onclick="PFLedgerView.printCurrentStatement()"
                            style="display:flex; align-items:center; gap:8px; padding:10px 18px; background:linear-gradient(135deg, #4f46e5, #4338ca); color:#fff; border:none; border-radius:10px; font-weight:700; font-size:0.88rem; cursor:pointer; box-shadow:0 2px 6px rgba(79,70,229,0.25); transition:all 0.15s;"
                            onmouseover="this.style.opacity='0.95'"
                            onmouseout="this.style.opacity='1'">
                        <i class="fa-solid fa-print"></i> Print Official Statement
                    </button>

                    <button onclick="PFLedgerView.exportCurrentStatementCSV()"
                            style="display:flex; align-items:center; gap:8px; padding:10px 16px; background:#059669; color:#fff; border:none; border-radius:10px; font-weight:700; font-size:0.88rem; cursor:pointer; box-shadow:0 2px 6px rgba(5,150,105,0.2); transition:all 0.15s;"
                            onmouseover="this.style.opacity='0.95'"
                            onmouseout="this.style.opacity='1'">
                        <i class="fa-solid fa-file-csv"></i> Export CSV
                    </button>
                </div>
            </div>

            <!-- Statement Table Card -->
            <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:0.85rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.04em;">
                        Monthly Degradation Breakdown (${stmt.rows.length} Months)
                    </span>
                    <span style="font-size:0.78rem; color:#94a3b8;">
                        Formula: Total = Amount × Using Month
                    </span>
                </div>

                <div style="border:1.5px solid #e2e8f0; border-radius:10px; overflow:hidden;">
                    <div style="max-height:380px; overflow-y:auto; overflow-x:auto;">
                        <table style="width:100%; border-collapse:collapse; font-size:0.84rem;">
                            <thead style="background:#1e293b; color:#fff; position:sticky; top:0; z-index:2;">
                                <tr>
                                    <th style="padding:10px 12px; text-align:center; width:50px;">S. N</th>
                                    <th style="padding:10px 12px; text-align:left;">Month</th>
                                    <th style="padding:10px 12px; text-align:right;">Amount (৳)</th>
                                    <th style="padding:10px 12px; text-align:center;">Using Month</th>
                                    <th style="padding:10px 12px; text-align:right;">Total (৳)</th>
                                    <th style="padding:10px 12px; text-align:center; width:70px;">Rmks</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRows}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Summary Cards Grid (Official CPSCL Format) -->
            <div>
                <div style="font-size:0.85rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:10px;">
                    Institutional Math Summary (CPSCL Format)
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin-bottom:12px;">
                    
                    <!-- Sum of Amount -->
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:4px;">
                            Sum of Amount
                        </div>
                        <div style="font-size:1.25rem; font-weight:800; color:#0f172a;">
                            ${_fmt(s.sumAmount)}
                        </div>
                        <div style="font-size:0.72rem; color:#94a3b8; margin-top:2px;">
                            Total Base Gratuity
                        </div>
                    </div>

                    <!-- One Month EQB -->
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:4px;">
                            One Month EQB
                        </div>
                        <div style="font-size:1.25rem; font-weight:800; color:#4338ca;">
                            ${_fmt(s.oneMonthEQB)}
                        </div>
                        <div style="font-size:0.72rem; color:#94a3b8; margin-top:2px;">
                            Sum of Total values
                        </div>
                    </div>

                    <!-- One Year EQB -->
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:4px;">
                            One Year EQB
                        </div>
                        <div style="font-size:1.25rem; font-weight:800; color:#1d4ed8;">
                            ${_fmt(s.oneYearEQB)}
                        </div>
                        <div style="font-size:0.72rem; color:#94a3b8; margin-top:2px;">
                            Round(One Month EQB / 12)
                        </div>
                    </div>

                    <!-- Interest (4%) -->
                    <div style="background:#fefce8; border:1px solid #fef08a; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#854d0e; text-transform:uppercase; margin-bottom:4px;">
                            Interest (${s.interestRate}%)
                        </div>
                        <div style="font-size:1.25rem; font-weight:800; color:#a16207;">
                            ${_fmt(s.interestAmt)}
                        </div>
                        <div style="font-size:0.72rem; color:#ca8a04; margin-top:2px;">
                            Accrued Interest
                        </div>
                    </div>

                    <!-- Deducting Tax (10%) -->
                    <div style="background:#fff1f2; border:1px solid #fecdd3; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#9f1239; text-transform:uppercase; margin-bottom:4px;">
                            Deducting Tax (${s.taxRate}%)
                        </div>
                        <div style="font-size:1.25rem; font-weight:800; color:#be123c;">
                            ${_fmt(s.taxDeduction)}
                        </div>
                        <div style="font-size:0.72rem; color:#e11d48; margin-top:2px;">
                            Net Int: ${_fmt(s.interestAfterTax)}
                        </div>
                    </div>

                </div>

                <!-- Prominent Net Due Card -->
                <div style="background:linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #1e3a8a 100%); color:#fff; border-radius:14px; padding:20px 24px; box-shadow:0 4px 14px rgba(30,27,75,0.22); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
                    <div>
                        <div style="font-size:0.85rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#93c5fd; margin-bottom:4px;">
                            <i class="fa-solid fa-sack-dollar" style="margin-right:6px;"></i> TOTAL NET DUE (PAYABLE)
                        </div>
                        <div style="font-size:0.82rem; opacity:0.85;">
                            Calculation: Base Gratuity (${_fmt(s.sumAmount)}) + Interest After Tax (${_fmt(s.interestAfterTax)})
                        </div>
                    </div>

                    <div style="text-align:right;">
                        <div style="font-size:2.2rem; font-weight:800; color:#38bdf8; text-shadow:0 2px 4px rgba(0,0,0,0.2);">
                            ${_fmt(s.netDue)}
                        </div>
                        <div style="font-size:0.75rem; color:#bae6fd; font-weight:600;">
                            Cantonment Public School & College Lalmonirhat
                        </div>
                    </div>
                </div>

            </div>

        </div>`;
    }

    // ── Provident Fund (PF) Statement Layout ──────────────────
    function _renderPFContent(employee) {
        const ledger = employee.pf_ledger || {};
        const availableKeys = Object.keys(ledger).filter(k => /^\d{4}-\d{2}$/.test(k) && (parseFloat(ledger[k]) || 0) > 0);
        availableKeys.sort();

        // Filter up to cutoff if applicable
        let activeKeys = availableKeys;
        if (_cutoffMonth && /^\d{4}-\d{2}$/.test(_cutoffMonth)) {
            const upToCutoff = availableKeys.filter(k => k <= _cutoffMonth);
            if (upToCutoff.length > 0) activeKeys = upToCutoff;
        }

        let cumulative = 0;
        const rows = activeKeys.map((k, idx) => {
            const amount = parseFloat(ledger[k]) || 0;
            cumulative += amount;
            const [yStr, mStr] = k.split('-');
            const mNum = parseInt(mStr, 10);
            const mShort = MONTH_SHORT[mNum - 1] || mStr;
            const yShort = yStr.slice(-2);
            return {
                sn: idx + 1,
                monthKey: k,
                month: `${mShort}-${yShort}`,
                monthFull: `${MONTH_NAMES[mNum - 1] || mStr} ${yStr}`,
                amount: Math.round(amount * 100) / 100,
                cumulative: Math.round(cumulative * 100) / 100,
                rmks: ''
            };
        });

        const totalPF = Math.round(cumulative * 100) / 100;
        const activeMonths = rows.length;
        const avgMonthly = activeMonths > 0 ? Math.round(totalPF / activeMonths) : 0;
        const periodRange = activeMonths > 0
            ? `${rows[0].month} to ${rows[rows.length - 1].month} (${activeMonths} months)`
            : 'No active contribution months';

        _currentPFStatement = {
            employee: {
                empId: employee.empId || employee.id || '',
                name: employee.name || '',
                designation: employee.designation || ''
            },
            cutoffYearMonth: _cutoffMonth,
            periodRange: periodRange,
            rows: rows,
            summary: {
                totalPF: totalPF,
                activeMonths: activeMonths,
                avgMonthly: avgMonthly
            }
        };

        const tableRows = rows.length === 0
            ? `<tr><td colspan="5" style="text-align:center; padding:36px; color:#94a3b8;">
                <i class="fa-solid fa-piggy-bank" style="font-size:1.8rem; margin-bottom:8px; color:#cbd5e1; display:block;"></i>
                No recorded Provident Fund contribution found for this employee up to ${_cutoffMonth || 'date'}.<br>
                <span style="font-size:0.8rem; color:#64748b;">(Upload Master PF sheet via Upload &amp; Sync to populate)</span>
               </td></tr>`
            : rows.map((row, i) => `
                <tr style="background:${i % 2 === 0 ? '#fff' : '#f8fafc'}; transition:background 0.1s;"
                    onmouseover="this.style.background='#f0fdf4'"
                    onmouseout="this.style.background='${i % 2 === 0 ? '#fff' : '#f8fafc'}'">
                    <td style="padding:8px 12px; text-align:center; color:#64748b; font-weight:600; border-bottom:1px solid #f1f5f9;">${row.sn}</td>
                    <td style="padding:8px 12px; font-weight:700; color:#1e293b; border-bottom:1px solid #f1f5f9;">${row.month}</td>
                    <td style="padding:8px 12px; text-align:right; font-weight:600; color:#0f172a; border-bottom:1px solid #f1f5f9;">${_fmtNum(row.amount)}</td>
                    <td style="padding:8px 12px; text-align:right; font-weight:700; color:#047857; border-bottom:1px solid #f1f5f9;">${_fmtNum(row.cumulative)}</td>
                    <td style="padding:8px 12px; text-align:center; color:#94a3b8; font-size:0.8rem; border-bottom:1px solid #f1f5f9;">${row.rmks || '—'}</td>
                </tr>
            `).join('');

        return `
        <!-- PF Statement Content -->
        <div style="display:flex; flex-direction:column; gap:20px;">

            <!-- Employee Info Header & Actions -->
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; border-bottom:2px solid #f1f5f9; padding-bottom:18px;">
                <div>
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:4px;">
                        <h2 style="font-size:1.35rem; font-weight:800; color:#064e3b; margin:0;">
                            ${employee.name || 'Unnamed Employee'}
                        </h2>
                        <span style="background:#d1fae5; color:#065f46; font-size:0.75rem; font-weight:800; padding:3px 8px; border-radius:6px;">
                            ID: ${employee.empId}
                        </span>
                    </div>
                    <div style="font-size:0.9rem; color:#475569; font-weight:600; margin-bottom:6px;">
                        <i class="fa-solid fa-briefcase" style="color:#64748b; margin-right:6px;"></i>${employee.designation || 'Faculty / Staff'}
                    </div>
                    <div style="font-size:0.82rem; color:#64748b; display:flex; align-items:center; gap:8px;">
                        <span style="background:#f1f5f9; padding:3px 8px; border-radius:6px; color:#334155;">
                            <i class="fa-solid fa-calendar-range" style="color:#059669; margin-right:4px;"></i>
                            Period: <strong>${periodRange}</strong>
                        </span>
                        <span style="background:#ecfdf5; padding:3px 8px; border-radius:6px; color:#065f46;">
                            Active Months: <strong>${activeMonths}</strong>
                        </span>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <button onclick="PFLedgerView.printCurrentPFStatement()"
                            style="display:flex; align-items:center; gap:8px; padding:10px 18px; background:linear-gradient(135deg, #059669, #0d9488); color:#fff; border:none; border-radius:10px; font-weight:700; font-size:0.88rem; cursor:pointer; box-shadow:0 2px 6px rgba(5,150,105,0.25); transition:all 0.15s;"
                            onmouseover="this.style.opacity='0.95'"
                            onmouseout="this.style.opacity='1'">
                        <i class="fa-solid fa-print"></i> Print PF Statement
                    </button>

                    <button onclick="PFLedgerView.exportCurrentPFStatementCSV()"
                            style="display:flex; align-items:center; gap:8px; padding:10px 16px; background:#0284c7; color:#fff; border:none; border-radius:10px; font-weight:700; font-size:0.88rem; cursor:pointer; box-shadow:0 2px 6px rgba(2,132,199,0.2); transition:all 0.15s;"
                            onmouseover="this.style.opacity='0.95'"
                            onmouseout="this.style.opacity='1'">
                        <i class="fa-solid fa-file-csv"></i> Export PF CSV
                    </button>
                </div>
            </div>

            <!-- Prominent Badge for Total PF Accumulated -->
            <div style="background:linear-gradient(135deg, #064e3b 0%, #047857 50%, #0d9488 100%); color:#fff; border-radius:14px; padding:18px 24px; box-shadow:0 4px 14px rgba(4,120,87,0.22); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
                <div>
                    <div style="font-size:0.85rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#a7f3d0; margin-bottom:4px;">
                        <i class="fa-solid fa-piggy-bank" style="margin-right:6px;"></i> TOTAL PF ACCUMULATED
                    </div>
                    <div style="font-size:0.82rem; color:#d1fae5; opacity:0.9;">
                        Cantonment Public School and College Lalmonirhat — Provident Fund Balance
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:2.2rem; font-weight:800; color:#34d399; text-shadow:0 2px 4px rgba(0,0,0,0.2);">
                        ${_fmt(totalPF)}
                    </div>
                    <div style="font-size:0.75rem; color:#a7f3d0; font-weight:600;">
                        ${activeMonths} Active Contribution Months
                    </div>
                </div>
            </div>

            <!-- Statement Table Card -->
            <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:0.85rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.04em;">
                        Provident Fund Monthly Ledger Breakdown (${rows.length} Months)
                    </span>
                    <span style="font-size:0.78rem; color:#64748b;">
                        Running Cumulative Balance Calculation
                    </span>
                </div>

                <div style="border:1.5px solid #e2e8f0; border-radius:10px; overflow:hidden;">
                    <div style="max-height:380px; overflow-y:auto; overflow-x:auto;">
                        <table style="width:100%; border-collapse:collapse; font-size:0.84rem;">
                            <thead style="background:#064e3b; color:#fff; position:sticky; top:0; z-index:2;">
                                <tr>
                                    <th style="padding:10px 12px; text-align:center; width:50px;">S. N</th>
                                    <th style="padding:10px 12px; text-align:left;">Month</th>
                                    <th style="padding:10px 12px; text-align:right;">Monthly Contribution (৳)</th>
                                    <th style="padding:10px 12px; text-align:right;">Cumulative Balance (৳)</th>
                                    <th style="padding:10px 12px; text-align:center; width:70px;">Rmks</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRows}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Summary Cards (PF Summary Breakdown) -->
            <div>
                <div style="font-size:0.85rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:10px;">
                    Provident Fund Summary Breakdown
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px;">
                    <!-- Total PF Deposited -->
                    <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#166534; text-transform:uppercase; margin-bottom:4px;">
                            Total PF Deposited
                        </div>
                        <div style="font-size:1.35rem; font-weight:800; color:#14532d;">
                            ${_fmt(totalPF)}
                        </div>
                        <div style="font-size:0.72rem; color:#15803d; margin-top:2px;">
                            Total Cumulative Monthly Deposits
                        </div>
                    </div>

                    <!-- Total Active Contribution Months -->
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:4px;">
                            Total Active Contribution Months
                        </div>
                        <div style="font-size:1.35rem; font-weight:800; color:#0f172a;">
                            ${activeMonths} Months
                        </div>
                        <div style="font-size:0.72rem; color:#94a3b8; margin-top:2px;">
                            Recorded Contribution Cycles
                        </div>
                    </div>

                    <!-- Average Monthly PF -->
                    <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:12px; padding:14px 16px;">
                        <div style="font-size:0.75rem; font-weight:700; color:#0369a1; text-transform:uppercase; margin-bottom:4px;">
                            Average Monthly PF
                        </div>
                        <div style="font-size:1.35rem; font-weight:800; color:#075985;">
                            ${_fmt(avgMonthly)}
                        </div>
                        <div style="font-size:0.72rem; color:#0284c7; margin-top:2px;">
                            Average per Active Month
                        </div>
                    </div>
                </div>
            </div>

        </div>`;
    }

    // ── Print & CSV Actions ───────────────────────────────────
    function printCurrentStatement() {
        if (!_currentStatement) {
            _toast('No statement data available to print.', 'warning');
            return;
        }
        if (typeof window.PFPrintManager !== 'undefined' && typeof window.PFPrintManager.printEmployeeGratuityStatement === 'function') {
            window.PFPrintManager.printEmployeeGratuityStatement(_currentStatement);
        } else {
            _toast('Print manager is not available.', 'error');
        }
    }

    function exportCurrentStatementCSV() {
        if (!_currentStatement) {
            _toast('No statement data to export.', 'warning');
            return;
        }

        const stmt = _currentStatement;
        const s = stmt.summary;

        const lines = [
            `"CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT"`,
            `"Gratuity Statement (From Salary Statement)"`,
            `""`,
            `"Employee Name:","${stmt.employee.name}"`,
            `"Employee ID:","${stmt.employee.empId}"`,
            `"Designation:","${stmt.employee.designation}"`,
            `"Cutoff Month:","${stmt.cutoffFormatted}"`,
            `"Period:","${stmt.periodRange}"`,
            `""`,
            `"S. N","Month","Amount","Using Month","Total","Remarks"`
        ];

        stmt.rows.forEach(r => {
            lines.push(`"${r.sn}","${r.month}","${r.amount}","${r.usingMonth}","${r.total}","${r.rmks || ''}"`);
        });

        lines.push(`""`);
        lines.push(`"Summary Calculation:",""`);
        lines.push(`"Sum of Amount (Base Gratuity):","${s.sumAmount}"`);
        lines.push(`"One Month EQB:","${s.oneMonthEQB}"`);
        lines.push(`"One Year EQB:","${s.oneYearEQB}"`);
        lines.push(`"Interest (${s.interestRate}%):","${s.interestAmt}"`);
        lines.push(`"Deducting Tax (${s.taxRate}%):","${s.taxDeduction}"`);
        lines.push(`"Interest After Tax:","${s.interestAfterTax}"`);
        lines.push(`"NET DUE:","${s.netDue}"`);

        const csvContent = lines.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const filename = `Gratuity_Statement_${String(stmt.employee.empId).replace(/[^a-zA-Z0-9_-]/g, '_')}_${stmt.cutoffYearMonth}.csv`;
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        _toast(`Exported statement for ${stmt.employee.name}`, 'success');
    }

    function printCurrentPFStatement() {
        if (!_currentPFStatement) {
            _toast('No PF statement data available to print.', 'warning');
            return;
        }
        if (typeof window.PFPrintManager !== 'undefined' && typeof window.PFPrintManager.printEmployeePFStatement === 'function') {
            window.PFPrintManager.printEmployeePFStatement(_currentPFStatement.employee, _currentPFStatement);
        } else {
            _toast('Print manager is not available.', 'error');
        }
    }

    function exportCurrentPFStatementCSV() {
        if (!_currentPFStatement) {
            _toast('No PF statement data to export.', 'warning');
            return;
        }

        const stmt = _currentPFStatement;
        const s = stmt.summary;

        const lines = [
            `"CANTONMENT PUBLIC SCHOOL AND COLLEGE LALMONIRHAT"`,
            `"Provident Fund (PF) Statement"`,
            `""`,
            `"Employee Name:","${stmt.employee.name}"`,
            `"Employee ID:","${stmt.employee.empId}"`,
            `"Designation:","${stmt.employee.designation}"`,
            `"Period:","${stmt.periodRange}"`,
            `"Total PF Accumulated:","${s.totalPF}"`,
            `""`,
            `"S. N","Month","Monthly Contribution (BDT)","Cumulative Balance (BDT)","Remarks"`
        ];

        stmt.rows.forEach(r => {
            lines.push(`"${r.sn}","${r.month}","${r.amount}","${r.cumulative}","${r.rmks || ''}"`);
        });

        lines.push(`""`);
        lines.push(`"Summary Breakdown:",""`);
        lines.push(`"Total PF Deposited:","${s.totalPF}"`);
        lines.push(`"Total Active Contribution Months:","${s.activeMonths}"`);
        lines.push(`"Average Monthly PF:","${s.avgMonthly}"`);

        const csvContent = lines.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const filename = `PF_Statement_${String(stmt.employee.empId).replace(/[^a-zA-Z0-9_-]/g, '_')}_${stmt.cutoffYearMonth || 'all'}.csv`;
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        _toast(`Exported PF statement for ${stmt.employee.name}`, 'success');
    }

    // ── Loading & Error States ────────────────────────────────
    function _renderLoadingState() {
        const container = document.getElementById('pf-view-container');
        if (!container) return;

        container.innerHTML = `
        <div style="background:#fff; border-radius:14px; border:1px solid #e2e8f0; padding:60px 20px; text-align:center; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
            <i class="fa-solid fa-spinner fa-spin" style="font-size:2.4rem; color:#4f46e5; margin-bottom:14px;"></i>
            <h3 style="font-size:1.2rem; font-weight:700; color:#1e293b; margin:0 0 6px 0;">Loading Gratuity Records…</h3>
            <p style="font-size:0.86rem; color:#64748b; margin:0;">Connecting to Firebase Realtime Database (cpscl_pf_gratuity/employees)…</p>
        </div>`;
    }

    function _renderErrorState(errMsg) {
        const container = document.getElementById('pf-view-container');
        if (!container) return;

        container.innerHTML = `
        <div style="background:#fff; border-radius:14px; border:1px solid #fecdd3; padding:40px 24px; text-align:center; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
            <i class="fa-solid fa-circle-exclamation" style="font-size:2.4rem; color:#e11d48; margin-bottom:12px;"></i>
            <h3 style="font-size:1.15rem; font-weight:700; color:#9f1239; margin:0 0 8px 0;">Failed to Load Gratuity Records</h3>
            <p style="font-size:0.86rem; color:#64748b; max-width:500px; margin:0 auto 18px auto;">${errMsg}</p>
            <button onclick="PFLedgerView.reloadFromFirebase()"
                    style="padding:10px 20px; background:#4f46e5; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer;">
                <i class="fa-solid fa-rotate-right" style="margin-right:6px;"></i> Retry Connection
            </button>
        </div>`;
    }

    // ── Backwards Compatibility API ───────────────────────────
    function reloadFromFirebase() {
        return loadEmployeesFromFirebase();
    }

    function setData(records = []) {
        _legacyRecords = records;
        if (records && records.length > 0) {
            // Adapt legacy records if passed
            _employees = records.map((r, i) => ({
                empId: r.id || `EMP_${String(i + 1).padStart(3, '0')}`,
                name: r.name || 'Unnamed',
                designation: r.designation || 'Staff',
                totalHistoricalGratuity: r.grossAmount || 0,
                gratuity_ledger: r.gratuity_ledger || {}
            }));
            _applyFilter();
            if (_employees.length > 0 && !_selectedEmpId) {
                _selectedEmpId = _employees[0].empId;
            }
            _renderLayout();
        }
    }

    function getData() {
        return _employees;
    }

    function getCurrentStatement() {
        return _currentStatement;
    }

    // ── Public API ────────────────────────────────────────────
    return {
        renderLedgerView,
        loadEmployeesFromFirebase,
        reloadFromFirebase,
        selectEmployee,
        switchTab,
        setData,
        getData,
        getCurrentStatement,
        getCurrentPFStatement: () => _currentPFStatement,
        printCurrentStatement,
        exportCurrentStatementCSV,
        printCurrentPFStatement,
        exportCurrentPFStatementCSV,
        _onSearch,
        _onCutoffChange,
        _exportCSV: exportCurrentStatementCSV
    };

})();

// Clean export to window
window.PFLedgerView = PFLedgerView;
console.log('[PFLedgerView] Enhanced Ledger view module loaded.');
