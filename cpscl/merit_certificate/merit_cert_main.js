/**
 * Main Controller: Student Merit Certificate Suite (English ERP UI)
 */
(function () {
    "use strict";

    window.MeritCertMain = {
        init: function () {
            this.injectSidebarMenu();
            this.injectViewPanel();
        },

        injectSidebarMenu: function () {
            const anchor = document.getElementById('menu-staff-cert-root') || document.getElementById('trust-cpscl-exam-module-root');
            if (!anchor) {
                setTimeout(() => window.MeritCertMain.injectSidebarMenu(), 200);
                return;
            }

            if (document.getElementById('menu-merit-cert-root')) return;

            const li = document.createElement('li');
            li.className = 'menu-item';
            li.id = 'menu-merit-cert-root';
            li.innerHTML = `
                <a onclick="window.MeritCertMain.openModule()">
                    <span class="menu-link-inner">
                        <i class="fa-solid fa-medal"></i>
                        <span>Student Merit Certificate</span>
                    </span>
                </a>
            `;

            anchor.parentNode.insertBefore(li, anchor.nextSibling);
        },

        injectViewPanel: function () {
            const mainWrapper = document.querySelector('.main-wrapper') || document.querySelector('.dashboard-layout');
            if (!mainWrapper) {
                setTimeout(() => window.MeritCertMain.injectViewPanel(), 200);
                return;
            }

            if (document.getElementById('cpscl-merit-cert-view')) return;

            const panel = document.createElement('div');
            panel.className = 'view-panel';
            panel.id = 'cpscl-merit-cert-view';
            panel.innerHTML = `
                <!-- Topbar Navigation (English UI) -->
                <div class="mc-topbar">
                    <div class="mc-title-box">
                        <span class="mc-badge">CPSCL ACADEMIC</span>
                        <h3>Student Merit Certificate</h3>
                    </div>
                    <div class="mc-tabs-bar">
                        <button class="mc-tab-btn active" onclick="MeritCertMain.switchTab('tab-gen', this)">📜 Certificate Generator</button>
                        <button class="mc-tab-btn" onclick="MeritCertMain.switchTab('tab-excel', this)">📊 Bulk Excel & Print (<span id="mcStudentCountBadge">3</span>)</button>
                    </div>
                </div>

                <!-- TAB 1: SINGLE GENERATOR -->
                <div id="mc-tab-gen" class="mc-tab-panel active">
                    <div class="mc-split-grid">
                        <div id="mc-generator-form-container"></div>

                        <!-- Right A4 Landscape Canvas Preview -->
                        <div class="mc-preview-wrap">
                            <div class="cert-canvas" id="mcCertCanvas">
                                <div class="border-outer">
                                    <div class="border-inner">
                                        <div class="motto-row">
                                            <span>শৃঙ্খলা</span>
                                            <span>জ্ঞান</span>
                                            <span>নৈতিকতা</span>
                                        </div>

                                        <div class="crest">
                                    <img src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg-795xmOcuKYH8wjija8JrA-qVjfOp_4KieeZ1pOQJaqX2uXsqGLMo09AXsGGsfGjH9LpK5fPlUNGbebFguiAzPC_YvbRXcHePj7cORQd6GMxDUg-LCeXtmNkccGI2K4Hv73PJqJkGX0Ju9N4knQuqKOAImqB6qy_WWFXpKeIaQhRgk7YbLqBLpCmL0cio/s1600/%E0%A6%95%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%A8%E0%A7%8D%E0%A6%9F%E0%A6%A8%E0%A6%AE%E0%A7%87%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%AA%E0%A6%BE%E0%A6%AC%E0%A6%B2%E0%A6%BF%E0%A6%95_%E0%A6%B8%E0%A7%8D%E0%A6%9F%E0%A7%81%E0%A6%B2_%E0%A6%AE%E0%A7%8B_%E0%A6%95%E0%A6%B2%E0%A7%87%E0%A6%9C_%E0%A6%B2%E0%A6%BE%E0%A6%B2%E0%A6%AE%E0%A6%A8%E0%A6%BF%E0%A6%B0%E0%A6%B9%E0%A6%BE%E0%A6%9F%E0%A7%87%E0%A6%B0_%E0%A6%B2%E0%A7%8B%E0%A6%97%E0%A7%8B.png" alt="CPSCL Logo" class="crest-img">
                                </div>

                                        <div class="inst-name">ক্যান্টনমেন্ট পাবলিক স্কুল ও কলেজ লালমনিরহাট</div>
                                        <h1 class="cert-heading">মেধা সনদ</h1>

                                        <div>
                                            <div class="rank-pill" id="mcPrevRankPill">প্রথম স্থান</div>
                                        </div>

                                        <div class="certify-line">এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,</div>

                                        <div>
                                            <span class="student-name" id="mcPrevStudentName">তাহমীদ হাসান</span>
                                        </div>

                                        <div class="meta-row">
                                            <span>শ্রেণি: <span class="meta-val" id="mcPrevClassVal">ষষ্ঠ</span></span>
                                            <span style="margin: 0 25px;">শাখা: <span class="meta-val" id="mcPrevSecVal">পদ্মা</span></span>
                                            <span>রোল নং: <span class="meta-val" id="mcPrevRollVal">০১</span></span>
                                        </div>

                                        <div class="body-desc" id="mcPrevBodyDesc">
                                            ২০২৬ শিক্ষাবর্ষের স্কুল শাখার বার্ষিক পরীক্ষায় শ্রেণিভিত্তিক মেধা তালিকায় <strong>প্রথম স্থান</strong> অর্জন করায় এই সার্টিফিকেট প্রদান করা হলো। আমরা তার উজ্জ্বল ভবিষ্যৎ কামনা করি।
                                        </div>

                                        <div class="footer-signatures">
                                            <div class="sign-field" id="mcPrevCoordSign">কোর্স কো-অর্ডিনেটর</div>
                                            <div class="sign-field" id="mcPrevVicePrinSign">উপাধ্যক্ষ (স্কুল)</div>
                                            <div class="sign-field" id="mcPrevPrinSign">অধ্যক্ষ</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- TAB 2: EXCEL BULK & LIST -->
                <div id="mc-tab-excel" class="mc-tab-panel">
                    <div class="mc-card">
                        <div class="mc-toolbar">
                            <div>
                                <h4 style="margin:0 0 4px 0; font-size:15px; color:#0f172a;">Merit List Excel Import & Bulk Print</h4>
                                <span style="font-size:12px; color:#64748b;">Upload merit list via Excel and print all certificates in one click.</span>
                            </div>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button class="mc-btn mc-btn-outline" onclick="MeritCertExcel.downloadSampleExcel()">⬇️ Download Sample Excel</button>
                                <label class="mc-btn mc-btn-gold" style="cursor:pointer; margin:0;">
                                    ⬆️ Upload Excel File
                                    <input type="file" accept=".xlsx,.xls,.csv" style="display:none;" onchange="MeritCertExcel.handleExcelUpload(event)">
                                </label>
                                <button class="mc-btn mc-btn-gold" style="background:#047857;" onclick="MeritCertExcel.bulkPrintAll()">🖨️ Bulk Print All Certificates</button>
                            </div>
                        </div>

                        <div class="mc-table-search">
                            <span style="font-size:12.5px; font-weight:600; color:#475569;">🔍 Quick Search:</span>
                            <input type="text" id="mcExcelSearchInput" class="mc-input" style="max-width:350px;" placeholder="Search by name, roll, or rank..." oninput="MeritCertExcel.renderTable()">
                        </div>

                        <table class="mc-table">
                            <thead>
                                <tr>
                                    <th>SL</th>
                                    <th>Student Name</th>
                                    <th>Class</th>
                                    <th>Section</th>
                                    <th>Roll</th>
                                    <th>Rank</th>
                                    <th>Exam Name</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody id="mcExcelTableBody"></tbody>
                        </table>
                    </div>
                </div>

                <!-- Floating Print Button (English) -->
                <button class="mc-floating-print-btn" id="mcFloatingPrintBtn" onclick="MeritCertGenerator.printSingle()">
                    🖨️ Print Certificate (Landscape)
                </button>
            `;

            mainWrapper.appendChild(panel);
        },

        openModule: function () {
            document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
            const p = document.getElementById('cpscl-merit-cert-view');
            if (p) p.classList.add('active');

            const topTitle = document.getElementById('top-title');
            if (topTitle) topTitle.innerText = "CPSCL — Student Merit Certificate Suite";

            if (window.MeritCertGenerator) window.MeritCertGenerator.init();
            if (window.MeritCertExcel) window.MeritCertExcel.init();
        },

        switchTab: function (tabKey, btn) {
            document.querySelectorAll('.mc-tab-panel').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.mc-tab-btn').forEach(b => b.classList.remove('active'));

            if (tabKey === 'tab-gen') {
                document.getElementById('mc-tab-gen')?.classList.add('active');
                if (btn) btn.classList.add('active');
                document.getElementById('mcFloatingPrintBtn').style.display = 'flex';
                if (window.MeritCertGenerator) window.MeritCertGenerator.updatePreview();
            } else if (tabKey === 'tab-excel') {
                document.getElementById('mc-tab-excel')?.classList.add('active');
                if (btn) btn.classList.add('active');
                document.getElementById('mcFloatingPrintBtn').style.display = 'none';
                if (window.MeritCertExcel) window.MeritCertExcel.renderTable();
            }
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.MeritCertMain.init());
    } else {
        window.MeritCertMain.init();
    }
})();