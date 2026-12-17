/**
 * Tab 1: Certificate Generator Engine (With Isolated Iframe Print)
 */
(function () {
    "use strict";

    window.CertGenerator = {
        currentStaff: null,

        init: function () {
            this.renderForm();
            this.populateSearchDropdown();
            this.bindEvents();
            this.updatePreview();
        },

        renderForm: function () {
            const container = document.getElementById('sc-generator-form-container');
            if (!container) return;

            container.innerHTML = `
                <div class="sc-card sc-form-panel">
                    <div class="sc-card-header">
                        <span>Certificate Form Details</span>
                        <button class="sc-mini-btn" onclick="CertGenerator.resetForm()">Reset</button>
                    </div>

                    <div class="sc-search-box">
                        <label class="sc-label" style="color:#047857;">🔍 Select Teacher / Staff (Auto-Fill)</label>
                        <div class="sc-search-input-wrap">
                            <span class="sc-search-icon">🔎</span>
                            <input type="text" id="scGenSearchInput" class="sc-input" placeholder="Type name, designation, or district..." oninput="CertGenerator.filterDropdown()">
                        </div>
                        <select id="scStaffSelect" class="sc-select" onchange="CertGenerator.onStaffSelected()"></select>
                    </div>

                    <div class="sc-form-row">
                        <div class="sc-form-group">
                            <label class="sc-label">Full Name</label>
                            <input type="text" id="scInpName" class="sc-input" value="Shamim Ahamed" oninput="CertGenerator.updatePreview()">
                        </div>
                        <div class="sc-form-group">
                            <label class="sc-label">Gender (Auto Pronoun)</label>
                            <select id="scInpGender" class="sc-select" onchange="CertGenerator.onGenderChange()">
                                <option value="Male">Male (S/O, He/His)</option>
                                <option value="Female">Female (D/O, She/Her)</option>
                            </select>
                        </div>
                    </div>

                    <div class="sc-form-row">
                        <div class="sc-form-group">
                            <label class="sc-label">Relation</label>
                            <select id="scInpRel" class="sc-select" onchange="CertGenerator.updatePreview()">
                                <option value="S/O">S/O (Son of)</option>
                                <option value="D/O">D/O (Daughter of)</option>
                                <option value="W/O">W/O (Wife of)</option>
                            </select>
                        </div>
                        <div class="sc-form-group">
                            <label class="sc-label">Father's Name</label>
                            <input type="text" id="scInpFather" class="sc-input" value="Md. Abdul Mannan" oninput="CertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div class="sc-form-group">
                        <label class="sc-label">Mother's Name</label>
                        <input type="text" id="scInpMother" class="sc-input" value="Mst. Hafiza Begum" oninput="CertGenerator.updatePreview()">
                    </div>

                    <div class="sc-form-row">
                        <div class="sc-form-group">
                            <label class="sc-label">Village (Vill)</label>
                            <input type="text" id="scInpVill" class="sc-input" value="Kazipara" oninput="CertGenerator.updatePreview()">
                        </div>
                        <div class="sc-form-group">
                            <label class="sc-label">Post Office (Post)</label>
                            <input type="text" id="scInpPost" class="sc-input" value="Dauiltgang" oninput="CertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div class="sc-form-row">
                        <div class="sc-form-group">
                            <label class="sc-label">Thana / Upazila</label>
                            <input type="text" id="scInpThana" class="sc-input" value="Jibannagar" oninput="CertGenerator.updatePreview()">
                        </div>
                        <div class="sc-form-group">
                            <label class="sc-label">District (Dist)</label>
                            <input type="text" id="scInpDist" class="sc-input" value="Chuadanga" oninput="CertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div class="sc-form-group">
                        <label class="sc-label">Designation & Subject</label>
                        <input type="text" id="scInpDesig" class="sc-input" value="Lecturer (Political Science)" oninput="CertGenerator.updatePreview()">
                    </div>

                    <div class="sc-form-row">
                        <div class="sc-form-group">
                            <label class="sc-label">Joining Date</label>
                            <input type="text" id="scInpJoinDate" class="sc-input" value="April 01, 2019" oninput="CertGenerator.updatePreview()">
                        </div>
                        <div class="sc-form-group">
                            <label class="sc-label">End Date / Status</label>
                            <input type="text" id="scInpEndDate" class="sc-input" value="till today" oninput="CertGenerator.updatePreview()">
                        </div>
                    </div>

                    <!-- Pad & Print Configuration -->
                    <div class="sc-pad-controls">
                        <div class="sc-switch-row">
                            <span>Print Mode:</span>
                            <select id="scPadMode" class="sc-select" style="width: 58%;" onchange="CertGenerator.updatePreview()">
                                <option value="pad">Official Printed Pad (Blank Top)</option>
                                <option value="plain">Plain Paper (With School Header)</option>
                            </select>
                        </div>
                        <div class="sc-switch-row">
                            <span>Top Pad Margin: <b id="scMarginVal">62 mm</b></span>
                            <input type="range" id="scMarginSlider" min="15" max="95" value="62" style="width: 50%;" oninput="CertGenerator.updatePreview()">
                        </div>
                        <div class="sc-switch-row">
                            <label style="margin:0; display:flex; align-items:center; gap:6px; cursor:pointer;">
                                <input type="checkbox" id="scShowRefCheck" onchange="CertGenerator.updatePreview()"> Show Ref No. & Date
                            </label>
                            <input type="text" id="scInpRef" class="sc-input" value="CPSCL/2026/104" style="width: 48%; padding: 4px 8px;" oninput="CertGenerator.updatePreview()">
                        </div>
                        <div class="sc-form-row" style="margin-top:8px;">
                            <input type="text" id="scInpPrinName" class="sc-input" value="Md. Shah Alam" placeholder="Principal Name" oninput="CertGenerator.updatePreview()">
                            <input type="text" id="scInpPrinRank" class="sc-input" value="Major" placeholder="Rank (e.g. Major)" oninput="CertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div style="margin-top: 15px; display:flex; gap:10px;">
                        <button class="sc-btn sc-btn-primary" style="flex:1;" onclick="CertGenerator.saveToHistory()">💾 Save to History</button>
                        <button class="sc-btn sc-btn-primary" style="background:#1e293b; padding:10px 20px;" onclick="CertGenerator.printCertificate()">🖨️ Print</button>
                    </div>
                </div>
            `;
        },

        bindEvents: function () {},

        populateSearchDropdown: function () {
            const sel = document.getElementById('scStaffSelect');
            if (!sel) return;
            const staff = (window.CertDirectory && window.CertDirectory.staffList) || [];
            sel.innerHTML = '<option value="">-- Select from Directory --</option>';
            staff.forEach((s, idx) => {
                sel.innerHTML += `<option value="${idx}">${s.name} — ${s.desig || ''}</option>`;
            });
        },

        filterDropdown: function () {
            const q = (document.getElementById('scGenSearchInput').value || '').toLowerCase().trim();
            const sel = document.getElementById('scStaffSelect');
            const staff = (window.CertDirectory && window.CertDirectory.staffList) || [];
            sel.innerHTML = '';

            let matched = [];
            staff.forEach((s, idx) => {
                const hay = `${s.name} ${s.desig} ${s.dist} ${s.father}`.toLowerCase();
                if (!q || hay.includes(q)) matched.push(idx);
            });

            if (matched.length === 0) {
                sel.innerHTML = '<option value="">No matching staff found</option>';
                return;
            }

            sel.innerHTML = q ? `<option value="">-- ${matched.length} match(es) (Select) --</option>` : '<option value="">-- Select from Directory --</option>';
            matched.forEach(idx => {
                sel.innerHTML += `<option value="${idx}">${staff[idx].name} — ${staff[idx].desig || ''}</option>`;
            });

            if (q && matched.length === 1) {
                sel.value = matched[0];
                this.onStaffSelected();
            }
        },

        onStaffSelected: function () {
            const sel = document.getElementById('scStaffSelect');
            const idx = sel ? sel.value : '';
            if (idx === '') return;
            const staff = (window.CertDirectory && window.CertDirectory.staffList) || [];
            const s = staff[idx];
            if (!s) return;
            this.loadStaffData(s);
        },

        loadStaffData: function (s) {
            document.getElementById('scInpName').value = s.name || '';
            document.getElementById('scInpGender').value = s.gender || 'Male';
            document.getElementById('scInpRel').value = s.rel || (s.gender === 'Female' ? 'D/O' : 'S/O');
            document.getElementById('scInpFather').value = s.father || '';
            document.getElementById('scInpMother').value = s.mother || '';
            document.getElementById('scInpVill').value = s.vill || '';
            document.getElementById('scInpPost').value = s.post || '';
            document.getElementById('scInpThana').value = s.thana || '';
            document.getElementById('scInpDist').value = s.dist || '';
            document.getElementById('scInpDesig').value = s.desig || '';
            document.getElementById('scInpJoinDate').value = s.joinDate || '';
            document.getElementById('scInpEndDate').value = s.endDate || 'till today';
            this.updatePreview();
        },

        onGenderChange: function () {
            const g = document.getElementById('scInpGender').value;
            document.getElementById('scInpRel').value = (g === 'Female') ? 'D/O' : 'S/O';
            this.updatePreview();
        },

        updatePreview: function () {
            const name = document.getElementById('scInpName')?.value || 'Shamim Ahamed';
            const gender = document.getElementById('scInpGender')?.value || 'Male';
            const rel = document.getElementById('scInpRel')?.value || 'S/O';
            const father = document.getElementById('scInpFather')?.value || 'Md. Abdul Mannan';
            const mother = document.getElementById('scInpMother')?.value || 'Mst. Hafiza Begum';
            const vill = document.getElementById('scInpVill')?.value || 'Kazipara';
            const post = document.getElementById('scInpPost')?.value || 'Dauiltgang';
            const thana = document.getElementById('scInpThana')?.value || 'Jibannagar';
            const dist = document.getElementById('scInpDist')?.value || 'Chuadanga';
            const desig = document.getElementById('scInpDesig')?.value || 'Lecturer (Political Science)';
            const joinDate = document.getElementById('scInpJoinDate')?.value || 'April 01, 2019';
            const endDate = document.getElementById('scInpEndDate')?.value.trim() || 'till today';

            const He = (gender === 'Female') ? 'She' : 'He';
            const he = (gender === 'Female') ? 'she' : 'he';
            const him = (gender === 'Female') ? 'her' : 'him';
            const his = (gender === 'Female') ? 'her' : 'his';

            const datePhrase = (endDate.toLowerCase() === 'till today')
                ? `from ${joinDate} till today.`
                : `from ${joinDate} to ${endDate}.`;

            const p1 = document.getElementById('scP1');
            const p2 = document.getElementById('scP2');
            const p3 = document.getElementById('scP3');

            if (p1) p1.innerHTML = `This is to certify that <b>${name}</b>, ${rel}: ${father} & ${mother}, Vill- ${vill}, Post- ${post}, Thana- ${thana}, Dist- ${dist}. ${He} has been working as a <b>${desig}</b> in this institution ${datePhrase}`;
            if (p2) p2.innerHTML = `To the best of my knowledge, ${he} bears a good moral character. ${He} did not take part in any activity subversive of the state or the discipline.`;
            if (p3) p3.innerHTML = `I wish ${him} all the very best in ${his} future endeavours.`;

            // Margin & Header options
            const padMode = document.getElementById('scPadMode')?.value || 'pad';
            const slider = document.getElementById('scMarginSlider');
            const paper = document.getElementById('scA4Paper');
            const plainHeader = document.getElementById('scPlainHeader');
            const marginVal = document.getElementById('scMarginVal');

            if (paper) {
                if (padMode === 'plain') {
                    if (plainHeader) plainHeader.style.display = 'block';
                    paper.style.paddingTop = '22mm';
                    if (marginVal) marginVal.innerText = 'Auto (Header)';
                } else {
                    if (plainHeader) plainHeader.style.display = 'none';
                    const mm = slider ? slider.value : '62';
                    paper.style.paddingTop = mm + 'mm';
                    if (marginVal) marginVal.innerText = mm + ' mm';
                }
            }

            const showRef = document.getElementById('scShowRefCheck')?.checked;
            const refRow = document.getElementById('scRefDateRow');
            if (refRow) refRow.style.display = showRef ? 'flex' : 'none';

            const outRef = document.getElementById('scOutRef');
            if (outRef) outRef.innerText = document.getElementById('scInpRef')?.value || '';

            const outPrinName = document.getElementById('scOutPrinName');
            const outPrinRank = document.getElementById('scOutPrinRank');
            if (outPrinName) outPrinName.innerText = document.getElementById('scInpPrinName')?.value || 'Md. Shah Alam';
            if (outPrinRank) outPrinRank.innerText = document.getElementById('scInpPrinRank')?.value || 'Major';
        },

        saveToHistory: function () {
            const data = {
                name: document.getElementById('scInpName').value,
                gender: document.getElementById('scInpGender').value,
                rel: document.getElementById('scInpRel').value,
                father: document.getElementById('scInpFather').value,
                mother: document.getElementById('scInpMother').value,
                vill: document.getElementById('scInpVill').value,
                post: document.getElementById('scInpPost').value,
                thana: document.getElementById('scInpThana').value,
                dist: document.getElementById('scInpDist').value,
                desig: document.getElementById('scInpDesig').value,
                joinDate: document.getElementById('scInpJoinDate').value,
                endDate: document.getElementById('scInpEndDate').value,
                ref: document.getElementById('scInpRef').value,
                date: new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' })
            };

            if (window.CertHistory) {
                window.CertHistory.addRecord(data);
                alert("✅ Certificate record saved to Issued History & Cloud successfully!");
            }
        },

        resetForm: function () {
            const defaultStaff = {
                name: "Shamim Ahamed", gender: "Male", rel: "S/O",
                father: "Md. Abdul Mannan", mother: "Mst. Hafiza Begum",
                vill: "Kazipara", post: "Dauiltgang", thana: "Jibannagar", dist: "Chuadanga",
                desig: "Lecturer (Political Science)", joinDate: "April 01, 2019", endDate: "till today"
            };
            this.loadStaffData(defaultStaff);
            document.getElementById('scGenSearchInput').value = '';
            this.populateSearchDropdown();
        },

        // ======================================================================
        // ISOLATED IFRAME PRINT ENGINE (১০০% নির্ভুল ও নির্ভেজাল প্রিন্ট)
        // ======================================================================
        printCertificate: function () {
            this.updatePreview();

            const padMode = document.getElementById('scPadMode')?.value || 'pad';
            const slider = document.getElementById('scMarginSlider');
            const topMargin = (padMode === 'plain') ? '22mm' : ((slider ? slider.value : '62') + 'mm');
            const showRef = document.getElementById('scShowRefCheck')?.checked;
            const refNo = document.getElementById('scInpRef')?.value || '';
            const todayDate = new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' });

            const p1Text = document.getElementById('scP1')?.innerHTML || '';
            const p2Text = document.getElementById('scP2')?.innerHTML || '';
            const p3Text = document.getElementById('scP3')?.innerHTML || '';

            const prinName = document.getElementById('scInpPrinName')?.value || 'Md. Shah Alam';
            const prinRank = document.getElementById('scInpPrinRank')?.value || 'Major';

            const printHtml = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>Staff Certificate - CPSCL</title>
                    <style>
                        @page {
                            size: A4 portrait;
                            margin: 0;
                        }
                        * {
                            box-sizing: border-box;
                            margin: 0;
                            padding: 0;
                        }
                        body {
                            background: #ffffff;
                            margin: 0;
                            padding: 0;
                            font-family: "Times New Roman", Times, Georgia, serif;
                            color: #000000;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                        }
                        .page-container {
                            width: 210mm;
                            min-height: 297mm;
                            padding-top: ${topMargin};
                            padding-left: 25mm;
                            padding-right: 25mm;
                            padding-bottom: 25mm;
                            margin: 0 auto;
                            position: relative;
                        }
                        .plain-header {
                            text-align: center;
                            border-bottom: 2px solid #000000;
                            padding-bottom: 10px;
                            margin-bottom: 25px;
                            display: ${padMode === 'plain' ? 'block' : 'none'};
                        }
                        .plain-header h1 {
                            font-size: 19pt;
                            text-transform: uppercase;
                            margin-bottom: 4px;
                            font-weight: bold;
                        }
                        .plain-header p {
                            font-size: 11pt;
                        }
                        .ref-row {
                            display: ${showRef ? 'flex' : 'none'};
                            justify-content: space-between;
                            font-size: 12pt;
                            margin-bottom: 26px;
                        }
                        .cert-title {
                            text-align: center;
                            font-size: 15pt;
                            font-weight: bold;
                            text-decoration: underline;
                            letter-spacing: 0.5px;
                            margin-bottom: 28px;
                        }
                        .cert-body p {
                            font-size: 13.5pt;
                            line-height: 1.7;
                            margin-bottom: 22px;
                            text-align: justify;
                            text-justify: inter-word;
                            word-break: normal;
                        }
                        .cert-body b {
                            font-weight: bold;
                        }
                        .signature-block {
                            margin-top: 65px;
                            margin-left: auto;
                            width: 220px;
                            text-align: left;
                            font-size: 13.5pt;
                            line-height: 1.35;
                        }
                    </style>
                </head>
                <body>
                    <div class="page-container">
                        <div class="plain-header">
                            <h1>Cantonment Public School & College, Lalmonirhat</h1>
                            <p>Lalmonirhat Cantonment, Lalmonirhat | EIIN: 122916</p>
                        </div>
                        <div class="ref-row">
                            <span>Ref: ${refNo}</span>
                            <span>Date: ${todayDate}</span>
                        </div>
                        <div class="cert-title">TO WHOM IT MAY CONCERN</div>
                        <div class="cert-body">
                            <p>${p1Text}</p>
                            <p>${p2Text}</p>
                            <p>${p3Text}</p>
                        </div>
                        <div class="signature-block">
                            <div>${prinName}</div>
                            <div>${prinRank}</div>
                            <div>Principal</div>
                        </div>
                    </div>
                </body>
                </html>
            `;

            let iframe = document.getElementById('sc-print-hidden-frame');
            if (!iframe) {
                iframe = document.createElement('iframe');
                iframe.id = 'sc-print-hidden-frame';
                iframe.style.position = 'fixed';
                iframe.style.top = '-9999px';
                iframe.style.left = '-9999px';
                iframe.style.width = '1px';
                iframe.style.height = '1px';
                iframe.style.border = 'none';
                document.body.appendChild(iframe);
            }

            const frameDoc = iframe.contentWindow.document;
            frameDoc.open();
            frameDoc.write(printHtml);
            frameDoc.close();

            setTimeout(() => {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            }, 350);
        }
    };
})();