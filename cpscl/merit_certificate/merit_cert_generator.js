/**
 * Tab 1: Student Merit Certificate Generator Engine (Balanced Layout + 1 Enter Sign Space)
 */
(function () {
    "use strict";

    const CPSCL_LOGO = "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg-795xmOcuKYH8wjija8JrA-qVjfOp_4KieeZ1pOQJaqX2uXsqGLMo09AXsGGsfGjH9LpK5fPlUNGbebFguiAzPC_YvbRXcHePj7cORQd6GMxDUg-LCeXtmNkccGI2K4Hv73PJqJkGX0Ju9N4knQuqKOAImqB6qy_WWFXpKeIaQhRgk7YbLqBLpCmL0cio/s1600/%E0%A6%95%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%A8%E0%A7%8D%E0%A6%9F%E0%A6%A8%E0%A6%AE%E0%A7%87%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%AA%E0%A6%BE%E0%A6%AC%E0%A6%B2%E0%A6%BF%E0%A6%95_%E0%A6%B8%E0%A7%8D%E0%A6%9F%E0%A7%81%E0%A6%B2_%E0%A6%AE%E0%A7%8B_%E0%A6%95%E0%A6%B2%E0%A7%87%E0%A6%9C_%E0%A6%B2%E0%A6%BE%E0%A6%B2%E0%A6%AE%E0%A6%A8%E0%A6%BF%E0%A6%B0%E0%A6%B9%E0%A6%BE%E0%A6%9F%E0%A7%87%E0%A6%B0_%E0%A6%B2%E0%A7%8B%E0%A6%97%E0%A7%8B.png";

    window.MeritCertGenerator = {
        currentTheme: 'gold',

        init: function () {
            this.renderForm();
            this.updatePreview();
        },

        renderForm: function () {
            const container = document.getElementById('mc-generator-form-container');
            if (!container) return;

            container.innerHTML = `
                <div class="mc-card">
                    <div class="mc-card-header">
                        <span>Student Merit Details</span>
                        <button class="mc-mini-btn" onclick="MeritCertGenerator.resetToSample()">Reset Sample</button>
                    </div>

                    <!-- 3 Color Edition Buttons (Gold, Silver, Bronze) -->
                    <div class="mc-form-group">
                        <label class="mc-label">Certificate Color Edition</label>
                        <div class="theme-selector-box">
                            <button type="button" class="theme-select-btn theme-gold-btn active" id="btnThemeGold" onclick="MeritCertGenerator.setTheme('gold', this)">🥇 Gold (১ম স্থান)</button>
                            <button type="button" class="theme-select-btn theme-silver-btn" id="btnThemeSilver" onclick="MeritCertGenerator.setTheme('silver', this)">🥈 Silver (২য় স্থান)</button>
                            <button type="button" class="theme-select-btn theme-bronze-btn" id="btnThemeBronze" onclick="MeritCertGenerator.setTheme('bronze', this)">🥉 Bronze (৩য় স্থান)</button>
                        </div>
                    </div>

                    <div class="mc-form-group">
                        <label class="mc-label">Student Full Name</label>
                        <input type="text" id="mcInpName" class="mc-input" value="তাহমীদ হাসান" oninput="MeritCertGenerator.updatePreview()">
                    </div>

                    <div class="mc-form-row">
                        <div class="mc-form-group">
                            <label class="mc-label">Position / Rank</label>
                            <input type="text" id="mcInpRank" class="mc-input" value="প্রথম স্থান" placeholder="e.g. প্রথম স্থান" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                        <div class="mc-form-group">
                            <label class="mc-label">Roll No.</label>
                            <input type="text" id="mcInpRoll" class="mc-input" value="০১" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div class="mc-form-row">
                        <div class="mc-form-group">
                            <label class="mc-label">Class</label>
                            <input type="text" id="mcInpClass" class="mc-input" value="ষষ্ঠ" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                        <div class="mc-form-group">
                            <label class="mc-label">Section</label>
                            <input type="text" id="mcInpSection" class="mc-input" value="পদ্মা" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div class="mc-form-row">
                        <div class="mc-form-group">
                            <label class="mc-label">Academic Year</label>
                            <input type="text" id="mcInpYear" class="mc-input" value="২০২৬" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                        <div class="mc-form-group">
                            <label class="mc-label">Branch Type</label>
                            <select id="mcInpBranch" class="mc-select" onchange="MeritCertGenerator.updatePreview()">
                                <option value="স্কুল শাখার">স্কুল শাখার (School Branch)</option>
                                <option value="কলেজ শাখার">কলেজ শাখার (College Branch)</option>
                            </select>
                        </div>
                    </div>

                    <div class="mc-form-row">
                        <div class="mc-form-group">
                            <label class="mc-label">Exam Name</label>
                            <input type="text" id="mcInpExam" class="mc-input" value="বার্ষিক পরীক্ষায়" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                        <div class="mc-form-group">
                            <label class="mc-label">Merit Category</label>
                            <select id="mcInpCategory" class="mc-select" onchange="MeritCertGenerator.updatePreview()">
                                <option value="শ্রেণিভিত্তিক মেধা তালিকায়">শ্রেণিভিত্তিক মেধা তালিকায়</option>
                                <option value="শাখাভিত্তিক মেধা তালিকায়">শাখাভিত্তিক মেধা তালিকায়</option>
                                <option value="সম্মিলিত মেধা তালিকায়">সম্মিলিত মেধা তালিকায়</option>
                            </select>
                        </div>
                    </div>

                    <div class="mc-form-row" style="grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
                        <div class="mc-form-group">
                            <label class="mc-label">Left Signatory</label>
                            <input type="text" id="mcInpCoord" class="mc-input" value="কোর্স কো-অর্ডিনেটর" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                        <div class="mc-form-group">
                            <label class="mc-label">Middle Signatory</label>
                            <input type="text" id="mcInpVicePrin" class="mc-input" value="উপাধ্যক্ষ (স্কুল)" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                        <div class="mc-form-group">
                            <label class="mc-label">Right Signatory</label>
                            <input type="text" id="mcInpPrin" class="mc-input" value="অধ্যক্ষ" oninput="MeritCertGenerator.updatePreview()">
                        </div>
                    </div>

                    <div style="margin-top: 15px;">
                        <button class="mc-btn mc-btn-gold" style="width:100%;" onclick="MeritCertGenerator.printSingle()">🖨️ Print Certificate (Landscape)</button>
                    </div>
                </div>
            `;
        },

        setTheme: function (themeName, btn) {
            this.currentTheme = themeName;
            document.querySelectorAll('.theme-select-btn').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');

            const canvas = document.getElementById('mcCertCanvas');
            if (canvas) {
                canvas.classList.remove('theme-gold', 'theme-silver', 'theme-bronze');
                canvas.classList.add('theme-' + themeName);
            }

            const rankInp = document.getElementById('mcInpRank');
            if (rankInp) {
                if (themeName === 'gold' && (rankInp.value === 'দ্বিতীয় স্থান' || rankInp.value === 'তৃতীয় স্থান')) rankInp.value = 'প্রথম স্থান';
                if (themeName === 'silver' && (rankInp.value === 'প্রথম স্থান' || rankInp.value === 'তৃতীয় স্থান')) rankInp.value = 'দ্বিতীয় স্থান';
                if (themeName === 'bronze' && (rankInp.value === 'প্রথম স্থান' || rankInp.value === 'দ্বিতীয় স্থান')) rankInp.value = 'তৃতীয় স্থান';
            }
            this.updatePreview();
        },

        getCurrentFormData: function () {
            return {
                theme: this.currentTheme,
                name: document.getElementById('mcInpName')?.value || 'তাহমীদ হাসান',
                rank: document.getElementById('mcInpRank')?.value || 'প্রথম স্থান',
                roll: document.getElementById('mcInpRoll')?.value || '০১',
                className: document.getElementById('mcInpClass')?.value || 'ষষ্ঠ',
                section: document.getElementById('mcInpSection')?.value || 'পদ্মা',
                year: document.getElementById('mcInpYear')?.value || '২০২৬',
                branch: document.getElementById('mcInpBranch')?.value || 'স্কুল শাখার',
                exam: document.getElementById('mcInpExam')?.value || 'বার্ষিক পরীক্ষায়',
                category: document.getElementById('mcInpCategory')?.value || 'শ্রেণিভিত্তিক মেধা তালিকায়',
                coord: document.getElementById('mcInpCoord')?.value || 'কোর্স কো-অর্ডিনেটর',
                vicePrin: document.getElementById('mcInpVicePrin')?.value || 'উপাধ্যক্ষ (স্কুল)',
                prin: document.getElementById('mcInpPrin')?.value || 'অধ্যক্ষ'
            };
        },

        loadStudentData: function (data) {
            if (!data) return;
            if (document.getElementById('mcInpName')) document.getElementById('mcInpName').value = data.name || '';
            if (document.getElementById('mcInpRank')) document.getElementById('mcInpRank').value = data.rank || 'প্রথম স্থান';
            if (document.getElementById('mcInpRoll')) document.getElementById('mcInpRoll').value = data.roll || '';
            if (document.getElementById('mcInpClass')) document.getElementById('mcInpClass').value = data.className || '';
            if (document.getElementById('mcInpSection')) document.getElementById('mcInpSection').value = data.section || '';
            if (document.getElementById('mcInpYear')) document.getElementById('mcInpYear').value = data.year || '২০২৬';
            if (document.getElementById('mcInpBranch')) document.getElementById('mcInpBranch').value = data.branch || 'স্কুল শাখার';
            if (document.getElementById('mcInpExam')) document.getElementById('mcInpExam').value = data.exam || 'বার্ষিক পরীক্ষায়';
            if (document.getElementById('mcInpCategory')) document.getElementById('mcInpCategory').value = data.category || 'শ্রেণিভিত্তিক মেধা তালিকায়';
            this.updatePreview();
        },

        updatePreview: function () {
            const d = this.getCurrentFormData();

            const rankPill = document.getElementById('mcPrevRankPill');
            const studentName = document.getElementById('mcPrevStudentName');
            const classVal = document.getElementById('mcPrevClassVal');
            const secVal = document.getElementById('mcPrevSecVal');
            const rollVal = document.getElementById('mcPrevRollVal');
            const bodyDesc = document.getElementById('mcPrevBodyDesc');
            const coordSign = document.getElementById('mcPrevCoordSign');
            const vicePrinSign = document.getElementById('mcPrevVicePrinSign');
            const prinSign = document.getElementById('mcPrevPrinSign');

            if (rankPill) rankPill.innerText = d.rank;
            if (studentName) studentName.innerText = d.name;
            if (classVal) classVal.innerText = d.className;
            if (secVal) secVal.innerText = d.section;
            if (rollVal) rollVal.innerText = d.roll;

            if (bodyDesc) {
                bodyDesc.innerHTML = `${d.year} শিক্ষাবর্ষের ${d.branch} ${d.exam} ${d.category} <strong>${d.rank}</strong> অর্জন করায় এই সার্টিফিকেট প্রদান করা হলো। আমরা তার উজ্জ্বল ভবিষ্যৎ কামনা করি।`;
            }

            if (coordSign) coordSign.innerText = d.coord;
            if (vicePrinSign) vicePrinSign.innerText = d.vicePrin;
            if (prinSign) prinSign.innerText = d.prin;
        },

        resetToSample: function () {
            this.setTheme('gold', document.getElementById('btnThemeGold'));
            this.loadStudentData({
                name: 'তাহমীদ হাসান',
                rank: 'প্রথম স্থান',
                roll: '০১',
                className: 'ষষ্ঠ',
                section: 'পদ্মা',
                year: '২০২৬',
                branch: 'স্কুল শাখার',
                exam: 'বার্ষিক পরীক্ষায়',
                category: 'শ্রেণিভিত্তিক মেধা তালিকায়'
            });
        },

        buildSingleCertificateHtml: function (d) {
            const th = d.theme || 'gold';
            const accent = (th === 'silver') ? '#475569' : ((th === 'bronze') ? '#78350f' : '#5e4514');
            const bg = (th === 'silver') ? '#eef2f7' : ((th === 'bronze') ? '#f7ebe1' : '#f9f3e3');

            return `
                <div class="print-page">
                    <div class="cert-canvas theme-${th}" style="--cert-accent: ${accent}; --cert-bg: ${bg};">
                        <div class="border-outer">
                            <div class="border-inner">
                                <div class="motto-row">
                                    <span>শৃঙ্খলা</span>
                                    <span>জ্ঞান</span>
                                    <span>নৈতিকতা</span>
                                </div>

                                <div class="crest">
                                    <img src="${CPSCL_LOGO}" alt="CPSCL Logo" class="crest-img">
                                </div>

                                <div class="inst-name">ক্যান্টনমেন্ট পাবলিক স্কুল ও কলেজ লালমনিরহাট</div>
                                <h1 class="cert-heading">মেধা সনদ</h1>

                                <div class="rank-badge-wrap">
                                    <div class="rank-pill">${d.rank}</div>
                                </div>

                                <div class="certify-line">এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,</div>

                                <div>
                                    <span class="student-name">${d.name}</span>
                                </div>

                                <div class="meta-row">
                                    <span>শ্রেণি: <span class="meta-val">${d.className}</span></span>
                                    <span style="margin: 0 25px;">শাখা: <span class="meta-val">${d.section}</span></span>
                                    <span>রোল নং: <span class="meta-val">${d.roll}</span></span>
                                </div>

                                <div class="body-desc">
                                    ${d.year} শিক্ষাবর্ষের ${d.branch} ${d.exam} ${d.category} <strong>${d.rank}</strong> অর্জন করায় এই সার্টিফিকেট প্রদান করা হলো। আমরা তার উজ্জ্বল ভবিষ্যৎ কামনা করি।
                                </div>

                                <div class="footer-signatures">
                                    <div class="sign-field">${d.coord}</div>
                                    <div class="sign-field">${d.vicePrin}</div>
                                    <div class="sign-field">${d.prin}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        },

        printSingle: function () {
            const data = this.getCurrentFormData();
            const bodyHtml = this.buildSingleCertificateHtml(data);
            this.executePrint(bodyHtml);
        },

        executePrint: function (bodyHtml) {
            const printDocumentHtml = `
                <!DOCTYPE html>
                <html lang="bn">
                <head>
                    <meta charset="UTF-8">
                    <title>Student Merit Certificate</title>
                    <link rel="preconnect" href="https://fonts.googleapis.com">
                    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                    <link href="https://fonts.googleapis.com/css2?family=Galada&family=Noto+Serif+Bengali:wght@500;600;700;800&family=Tiro+Bangla:ital@0;1&display=swap" rel="stylesheet">
                    <style>
                        @page {
                            size: A4 landscape;
                            margin: 0;
                        }
                        * {
                            box-sizing: border-box;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                        }
                        body {
                            margin: 0;
                            padding: 0;
                            background: #ffffff;
                        }
                        .print-page {
                            width: 297mm;
                            height: 210mm;
                            page-break-after: always;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            padding: 0;
                            margin: 0;
                            overflow: hidden;
                        }
                        .print-page:last-child {
                            page-break-after: avoid;
                        }
                        .cert-canvas.theme-gold { --cert-accent: #5e4514; --cert-bg: #f9f3e3; }
                        .cert-canvas.theme-silver { --cert-accent: #475569; --cert-bg: #eef2f7; }
                        .cert-canvas.theme-bronze { --cert-accent: #78350f; --cert-bg: #f7ebe1; }
                        .cert-canvas {
                            width: 1020px;
                            height: 695px;
                            background-color: var(--cert-bg, #f9f3e3) !important;
                            padding: 16px;
                            box-sizing: border-box;
                        }
                        .border-outer {
                            border: 4.5px solid var(--cert-accent, #5e4514) !important;
                            height: 100%;
                            padding: 6px;
                            box-sizing: border-box;
                        }
                        .border-inner {
                            border: 1.5px solid var(--cert-accent, #5e4514) !important;
                            height: 100%;
                            padding: 14px 45px 16px 45px;
                            display: flex;
                            flex-direction: column;
                            justify-content: space-between !important;
                            text-align: center;
                            box-sizing: border-box;
                        }
                        .motto-row, .motto-row * {
                            display: flex;
                            justify-content: space-between;
                            font-family: 'Noto Serif Bengali', serif !important;
                            font-size: 20px !important;
                            font-weight: 700 !important;
                            color: var(--cert-accent, #5e4514) !important;
                            padding: 0 15px;
                        }
                        .crest {
                            display: flex !important;
                            justify-content: center !important;
                            align-items: center !important;
                            margin: 2px auto !important;
                            text-align: center !important;
                        }
                        .crest img, .crest-img {
                            width: 78px !important;
                            height: 78px !important;
                            max-width: 78px !important;
                            max-height: 78px !important;
                            object-fit: contain !important;
                            display: block !important;
                            margin: 0 auto !important;
                        }
                        .inst-name, .inst-name * {
                            font-family: 'Noto Serif Bengali', serif !important;
                            font-size: 25px !important;
                            font-weight: 800 !important;
                            color: var(--cert-accent, #5e4514) !important;
                            margin-top: 2px;
                        }
                        .cert-heading, .cert-heading * {
                            font-family: 'Galada', cursive !important;
                            font-size: 44px !important;
                            font-weight: normal !important;
                            color: var(--cert-accent, #5e4514) !important;
                            margin: 0;
                            line-height: 1.15;
                        }
                        .rank-badge-wrap {
                            margin: 2px auto 4px auto;
                        }
                        .rank-pill, .rank-pill * {
                            background-color: var(--cert-accent, #5e4514) !important;
                            color: #ffffff !important;
                            font-family: 'Noto Serif Bengali', serif !important;
                            font-size: 19px !important;
                            font-weight: 700 !important;
                            padding: 4px 42px;
                            border-radius: 25px;
                            display: inline-block;
                        }
                        .certify-line, .certify-line * {
                            font-family: 'Tiro Bangla', serif !important;
                            font-size: 19px !important;
                            color: #222 !important;
                            margin: 4px 0 6px 0;
                        }
                        .student-name, .student-name * {
                            font-family: 'Noto Serif Bengali', serif !important;
                            font-size: 24px !important;
                            font-weight: 700 !important;
                            color: #0f0f0f !important;
                            border-bottom: 2px dotted #444 !important;
                            min-width: 440px;
                            display: inline-block;
                            padding-bottom: 2px;
                        }
                        .meta-row, .meta-row * {
                            font-family: 'Tiro Bangla', serif !important;
                            font-size: 19px !important;
                            color: #262626 !important;
                            margin: 8px 0;
                        }
                        .meta-val, .meta-val * {
                            font-family: 'Noto Serif Bengali', serif !important;
                            font-weight: 600 !important;
                            border-bottom: 1.5px dotted #555 !important;
                            padding: 0 15px;
                            color: #000 !important;
                        }
                        .body-desc, .body-desc * {
                            font-family: 'Tiro Bangla', serif !important;
                            font-size: 18.5px !important;
                            line-height: 1.7 !important;
                            color: #242424 !important;
                            max-width: 860px;
                            margin: 0 auto;
                        }
                        .body-desc strong {
                            font-family: 'Noto Serif Bengali', serif !important;
                            color: var(--cert-accent, #5e4514) !important;
                            font-weight: 700 !important;
                        }
                        .footer-signatures,
                        .footer-signatures *,
                        .sign-field,
                        .sign-field * {
                            font-family: 'Tiro Bangla', serif !important;
                            font-size: 17px !important;
                            color: #222222 !important;
                        }
                        .footer-signatures {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-end;
                            margin-top: 48px !important; /* ঠিক ১ এন্টার পরিমাণ স্পেস */
                            padding: 0 10px;
                        }
                        .sign-field {
                            width: 215px;
                            border-top: 1.5px solid #333 !important;
                            padding-top: 6px;
                            text-align: center;
                        }
                    </style>
                </head>
                <body>
                    ${bodyHtml}
                </body>
                </html>
            `;

            let iframe = document.getElementById('mc-print-hidden-frame');
            if (!iframe) {
                iframe = document.createElement('iframe');
                iframe.id = 'mc-print-hidden-frame';
                iframe.style.position = 'fixed';
                iframe.style.top = '-9999px';
                iframe.style.left = '-9999px';
                iframe.style.width = '1px';
                iframe.style.height = '1px';
                iframe.style.border = 'none';
                document.body.appendChild(iframe);
            }

            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(printDocumentHtml);
            doc.close();

            setTimeout(() => {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            }, 400);
        }
    };
})();