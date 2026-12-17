/**
 * Main Controller: Teacher & Staff Certificate Suite
 * Conforms to cpscl_core/sidebar.css & sidebar.js architecture
 */
(function () {
    "use strict";

    window.CertMain = {
        init: function () {
            this.injectSidebarMenu();
            this.injectViewPanel();
        },

        injectSidebarMenu: function () {
            // Find Student Registration or Exam Manager in Sidebar
            const anchor = document.getElementById('trust-cpscl-exam-module-root') || document.getElementById('trust-cpscl-module-root');
            if (!anchor) {
                setTimeout(() => window.CertMain.injectSidebarMenu(), 200);
                return;
            }

            if (document.getElementById('menu-staff-cert-root')) return;

            const li = document.createElement('li');
            li.className = 'menu-item';
            li.id = 'menu-staff-cert-root';
            li.innerHTML = `
                <a onclick="window.CertMain.openModule()">
                    <span class="menu-link-inner">
                        <i class="fa-solid fa-award"></i>
                        <span>Teacher & Staff Certificate</span>
                    </span>
                </a>
            `;

            anchor.parentNode.insertBefore(li, anchor.nextSibling);
        },

        injectViewPanel: function () {
            const mainWrapper = document.querySelector('.main-wrapper') || document.querySelector('.dashboard-layout');
            if (!mainWrapper) {
                setTimeout(() => window.CertMain.injectViewPanel(), 200);
                return;
            }

            if (document.getElementById('cpscl-staff-cert-view')) return;

            const panel = document.createElement('div');
            panel.className = 'view-panel';
            panel.id = 'cpscl-staff-cert-view';
            panel.innerHTML = `
                <!-- Topbar Navigation -->
                <div class="sc-topbar">
                    <div class="sc-title-box">
                        <span class="sc-badge">CPSCL SUITE</span>
                        <h3>Teacher & Staff Certificate</h3>
                    </div>
                    <div class="sc-tabs-bar">
                        <button class="sc-tab-btn active" onclick="CertMain.switchTab('tab-gen', this)">📄 Certificate Generator</button>
                        <button class="sc-tab-btn" onclick="CertMain.switchTab('tab-dir', this)">📊 Staff Directory & Excel (<span id="scStaffCountBadge">0</span>)</button>
                        <button class="sc-tab-btn" onclick="CertMain.switchTab('tab-hist', this)">🕒 Issued History (<span id="scHistCountBadge">0</span>)</button>
                    </div>
                </div>

                <!-- TAB 1: GENERATOR -->
                <div id="sc-tab-gen" class="sc-tab-panel active">
                    <div class="sc-split-grid">
                        <div id="sc-generator-form-container"></div>

                        <!-- Right A4 Paper Preview -->
                        <div class="sc-preview-wrap">
                            <div class="sc-a4-paper" id="scA4Paper">
                                <div class="sc-plain-header" id="scPlainHeader">
                                    <h1>Cantonment Public School & College, Lalmonirhat</h1>
                                    <p>Lalmonirhat Cantonment, Lalmonirhat | EIIN: 122916</p>
                                </div>

                                <div class="sc-ref-date-row" id="scRefDateRow">
                                    <span>Ref: <span id="scOutRef">CPSCL/2026/104</span></span>
                                    <span>Date: <span id="scOutDate">December 15, 2026</span></span>
                                </div>

                                <div class="sc-cert-title">TO WHOM IT MAY CONCERN</div>

                                <div class="sc-cert-body">
                                    <p id="scP1"></p>
                                    <p id="scP2"></p>
                                    <p id="scP3"></p>
                                </div>

                                <div class="sc-signature-block">
                                    <div id="scOutPrinName">Md. Shah Alam</div>
                                    <div id="scOutPrinRank">Major</div>
                                    <div>Principal</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- TAB 2: DIRECTORY & EXCEL -->
                <div id="sc-tab-dir" class="sc-tab-panel">
                    <div class="sc-card">
                        <div class="sc-toolbar">
                            <div>
                                <h4 style="margin:0 0 4px 0; font-size:15px; color:#0f172a;">Staff Directory & Bulk Import</h4>
                                <span style="font-size:12px; color:#64748b;">Download the sample Excel template or upload your file to sync staff records.</span>
                            </div>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button class="sc-btn sc-btn-outline" onclick="CertDirectory.downloadSampleExcel()">⬇️ Download Sample Excel</button>
                                <label class="sc-btn sc-btn-primary" style="cursor:pointer; margin:0;">
                                    ⬆️ Upload Excel File
                                    <input type="file" accept=".xlsx,.xls,.csv" style="display:none;" onchange="CertDirectory.handleExcelUpload(event)">
                                </label>
                                <button class="sc-btn sc-btn-primary" style="background:#1e293b;" onclick="CertDirectory.openAddModal()">➕ Add Staff</button>
                            </div>
                        </div>

                        <div class="sc-table-search">
                            <span style="font-size:12.5px; font-weight:600; color:#475569;">🔍 Search Staff:</span>
                            <input type="text" id="scDirSearchInput" class="sc-input" style="max-width:350px;" placeholder="Search by name, designation, district..." oninput="CertDirectory.renderTable()">
                        </div>

                        <table class="sc-table">
                            <thead>
                                <tr>
                                    <th>SL</th>
                                    <th>Name</th>
                                    <th>Gender</th>
                                    <th>Parents Name</th>
                                    <th>Address</th>
                                    <th>Designation</th>
                                    <th>Joining Date</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody id="scStaffTableBody"></tbody>
                        </table>
                    </div>
                </div>

                <!-- TAB 3: ISSUED HISTORY -->
                <div id="sc-tab-hist" class="sc-tab-panel">
                    <div class="sc-card">
                        <div class="sc-card-header">
                            <span>Issued Certificate History Log</span>
                        </div>
                        <div class="sc-table-search">
                            <span style="font-size:12.5px; font-weight:600; color:#475569;">🔍 Search Log:</span>
                            <input type="text" id="scHistSearchInput" class="sc-input" style="max-width:350px;" placeholder="Search by name, ref, designation, date..." oninput="CertHistory.renderTable()">
                        </div>
                        <table class="sc-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Ref No.</th>
                                    <th>Teacher Name</th>
                                    <th>Designation</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody id="scHistTableBody"></tbody>
                        </table>
                    </div>
                </div>

                <!-- Floating Print Button -->
                <button class="sc-floating-print-btn" id="scFloatingPrintBtn" onclick="CertMain.printNow()">
                    🖨️ Print Certificate (A4)
                </button>

                <!-- Edit/Add Staff Modal -->
                <div class="sc-modal-overlay" id="scStaffModal">
                    <div class="sc-modal-card">
                        <h4 id="scModalTitle" style="margin:0 0 16px 0; font-size:15px; color:#0f172a; border-bottom:1px solid #e2e8f0; padding-bottom:8px;">Add / Edit Staff</h4>
                        <input type="hidden" id="scEditIdx" value="-1">
                        <div class="sc-form-row">
                            <div class="sc-form-group">
                                <label class="sc-label">Full Name</label>
                                <input type="text" id="scModName" class="sc-input">
                            </div>
                            <div class="sc-form-group">
                                <label class="sc-label">Gender</label>
                                <select id="scModGender" class="sc-select">
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>
                        </div>
                        <div class="sc-form-row">
                            <div class="sc-form-group">
                                <label class="sc-label">Relation</label>
                                <select id="scModRel" class="sc-select">
                                    <option value="S/O">S/O</option>
                                    <option value="D/O">D/O</option>
                                    <option value="W/O">W/O</option>
                                </select>
                            </div>
                            <div class="sc-form-group">
                                <label class="sc-label">Father's Name</label>
                                <input type="text" id="scModFather" class="sc-input">
                            </div>
                        </div>
                        <div class="sc-form-group">
                            <label class="sc-label">Mother's Name</label>
                            <input type="text" id="scModMother" class="sc-input">
                        </div>
                        <div class="sc-form-row">
                            <div class="sc-form-group">
                                <label class="sc-label">Village</label>
                                <input type="text" id="scModVill" class="sc-input">
                            </div>
                            <div class="sc-form-group">
                                <label class="sc-label">Post Office</label>
                                <input type="text" id="scModPost" class="sc-input">
                            </div>
                        </div>
                        <div class="sc-form-row">
                            <div class="sc-form-group">
                                <label class="sc-label">Thana</label>
                                <input type="text" id="scModThana" class="sc-input">
                            </div>
                            <div class="sc-form-group">
                                <label class="sc-label">District</label>
                                <input type="text" id="scModDist" class="sc-input">
                            </div>
                        </div>
                        <div class="sc-form-row">
                            <div class="sc-form-group">
                                <label class="sc-label">Designation & Subject</label>
                                <input type="text" id="scModDesig" class="sc-input">
                            </div>
                            <div class="sc-form-group">
                                <label class="sc-label">Joining Date</label>
                                <input type="text" id="scModJoinDate" class="sc-input" placeholder="e.g. April 01, 2019">
                            </div>
                        </div>
                        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
                            <button class="sc-btn sc-btn-outline" onclick="document.getElementById('scStaffModal').classList.remove('open')">Cancel</button>
                            <button class="sc-btn sc-btn-primary" onclick="CertDirectory.saveModalStaff()">Save Staff</button>
                        </div>
                    </div>
                </div>
            `;

            mainWrapper.appendChild(panel);
        },

        openModule: function () {
            document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
            const p = document.getElementById('cpscl-staff-cert-view');
            if (p) p.classList.add('active');

            const topTitle = document.getElementById('top-title');
            if (topTitle) topTitle.innerText = "CPSCL — Teacher & Staff Experience Certificate Suite";

            if (window.CertGenerator) window.CertGenerator.init();
            if (window.CertDirectory) window.CertDirectory.init();
            if (window.CertHistory) window.CertHistory.init();
        },

        switchTab: function (tabKey, btn) {
            document.querySelectorAll('.sc-tab-panel').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.sc-tab-btn').forEach(b => b.classList.remove('active'));

            if (tabKey === 'tab-gen') {
                document.getElementById('sc-tab-gen')?.classList.add('active');
                if (btn) btn.classList.add('active');
                document.getElementById('scFloatingPrintBtn').style.display = 'flex';
                if (window.CertGenerator) window.CertGenerator.updatePreview();
            } else if (tabKey === 'tab-dir') {
                document.getElementById('sc-tab-dir')?.classList.add('active');
                if (btn) btn.classList.add('active');
                document.getElementById('scFloatingPrintBtn').style.display = 'none';
                if (window.CertDirectory) window.CertDirectory.renderTable();
            } else if (tabKey === 'tab-hist') {
                document.getElementById('sc-tab-hist')?.classList.add('active');
                if (btn) btn.classList.add('active');
                document.getElementById('scFloatingPrintBtn').style.display = 'none';
                if (window.CertHistory) window.CertHistory.renderTable();
            }
        },

        printNow: function () {
            this.switchTab('tab-gen', document.querySelectorAll('.sc-tab-btn')[0]);
            if (window.CertGenerator) { window.CertGenerator.printCertificate(); } else { window.print(); }
        }
    };

    // Auto-init on page ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.CertMain.init());
    } else {
        window.CertMain.init();
    }
})();