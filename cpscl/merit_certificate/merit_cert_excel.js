/**
 * Tab 2: Merit List Excel Import & Bulk Landscape Printing Engine (English UI)
 */
(function () {
    "use strict";

    window.MeritCertExcel = {
        detectThemeFromRank: function (rank) {
            const r = String(rank || '').toLowerCase();
            if (r.includes('প্রথম') || r.includes('1st') || r.includes('1') || r.includes('gold')) return 'gold';
            if (r.includes('দ্বিতীয়') || r.includes('2nd') || r.includes('2') || r.includes('silver')) return 'silver';
            if (r.includes('তৃতীয়') || r.includes('3rd') || r.includes('3') || r.includes('bronze')) return 'bronze';
            return 'gold';
        },
        meritList: [],

        init: function () {
            if (this.meritList.length === 0) {
                this.meritList = [
                    { name: "তাহমীদ হাসান", className: "ষষ্ঠ", section: "পদ্মা", roll: "০১", rank: "প্রথম স্থান", year: "২০২৬", branch: "স্কুল শাখার", exam: "বার্ষিক পরীক্ষায়", category: "শ্রেণিভিত্তিক মেধা তালিকায়" },
                    { name: "আফরিদা জামান", className: "ষষ্ঠ", section: "পদ্মা", roll: "০২", rank: "দ্বিতীয় স্থান", year: "২০২৬", branch: "স্কুল শাখার", exam: "বার্ষিক পরীক্ষায়", category: "শ্রেণিভিত্তিক মেধা তালিকায়" },
                    { name: "সাদমান সাদিক", className: "ষষ্ঠ", section: "পদ্মা", roll: "০৩", rank: "তৃতীয় স্থান", year: "২০২৬", branch: "স্কুল শাখার", exam: "বার্ষিক পরীক্ষায়", category: "শ্রেণিভিত্তিক মেধা তালিকায়" }
                ];
            }
            this.renderTable();
        },

        downloadSampleExcel: function () {
            const sample = [
                {
                    "Student Name": "তাহমীদ হাসান",
                    "Class": "ষষ্ঠ",
                    "Section": "পদ্মা",
                    "Roll": "০১",
                    "Rank": "প্রথম স্থান",
                    "Academic Year": "২০২৬",
                    "Branch Type": "স্কুল শাখার",
                    "Exam Name": "বার্ষিক পরীক্ষায়",
                    "Category": "শ্রেণিভিত্তিক মেধা তালিকায়"
                },
                {
                    "Student Name": "আফরিদা জামান",
                    "Class": "ষষ্ঠ",
                    "Section": "পদ্মা",
                    "Roll": "০২",
                    "Rank": "দ্বিতীয় স্থান",
                    "Academic Year": "২০২৬",
                    "Branch Type": "স্কুল শাখার",
                    "Exam Name": "বার্ষিক পরীক্ষায়",
                    "Category": "শ্রেণিভিত্তিক মেধা তালিকায়"
                }
            ];

            if (window.XLSX) {
                const ws = XLSX.utils.json_to_sheet(sample);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "MeritList");
                XLSX.writeFile(wb, "CPSCL_Merit_List_Sample.xlsx");
            } else {
                alert("Excel library is not loaded.");
            }
        },

        handleExcelUpload: function (e) {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function (evt) {
                const data = new Uint8Array(evt.target.result);
                const wb = XLSX.read(data, { type: 'array' });
                const sheet = wb.Sheets[wb.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(sheet);

                let added = 0;
                const newList = [];

                rows.forEach(r => {
                    const name = r["Student Name"] || r["নাম (Name)"] || r["Name"] || r["নাম"] || "";
                    if (name) {
                        newList.push({
                            name: name,
                            className: r["Class"] || r["শ্রেণি (Class)"] || r["শ্রেণি"] || "ষষ্ঠ",
                            section: r["Section"] || r[" শাখা (Section)"] || r["শাখা"] || "পদ্মা",
                            roll: String(r["Roll"] || r["রোল নং (Roll)"] || r["রোল"] || "০১"),
                            rank: r["Rank"] || r["স্থান (Rank)"] || r["স্থান"] || "প্রথম স্থান",
                            year: String(r["Academic Year"] || r["Year"] || r["শিক্ষাবর্ষ"] || "২০২৬"),
                            branch: r["Branch Type"] || r["Branch"] || r["শাখার নাম"] || "স্কুল শাখার",
                            exam: r["Exam Name"] || r["Exam"] || r["পরীক্ষার নাম"] || "বার্ষিক পরীক্ষায়",
                            category: r["Category"] || r["মেধার ধরন"] || "শ্রেণিভিত্তিক মেধা তালিকায়"
                        });
                        added++;
                    }
                });

                if (added > 0) {
                    window.MeritCertExcel.meritList = newList;
                    window.MeritCertExcel.renderTable();
                    alert(`✅ Success! Imported ${added} student(s) into merit list.`);
                } else {
                    alert("⚠️ No valid student records found. Please check sample Excel template.");
                }
            };
            reader.readAsArrayBuffer(file);
        },

        renderTable: function () {
            const q = (document.getElementById('mcExcelSearchInput')?.value || '').toLowerCase().trim();
            const tbody = document.getElementById('mcExcelTableBody');
            const badge = document.getElementById('mcStudentCountBadge');
            if (badge) badge.innerText = this.meritList.length;
            if (!tbody) return;

            tbody.innerHTML = '';
            let count = 0;

            this.meritList.forEach((s, idx) => {
                const hay = `${s.name} ${s.className} ${s.section} ${s.roll} ${s.rank} ${s.exam}`.toLowerCase();
                if (q && !hay.includes(q)) return;
                count++;

                tbody.innerHTML += `
                    <tr>
                        <td>${count}</td>
                        <td><b>${s.name}</b></td>
                        <td>${s.className}</td>
                        <td>${s.section}</td>
                        <td>${s.roll}</td>
                        <td><span style="background:#fef3c7; color:#b45309; padding:2px 8px; border-radius:12px; font-weight:700;">${s.rank}</span></td>
                        <td>${s.exam}</td>
                        <td>
                            <button class="mc-mini-btn gold" onclick="MeritCertExcel.loadToPreview(${idx})">👁️ Preview</button>
                            <button class="mc-mini-btn gold" onclick="MeritCertExcel.printSingleFromList(${idx})">🖨️ Print</button>
                            <button class="mc-mini-btn red" onclick="MeritCertExcel.deleteStudent(${idx})">Delete</button>
                        </td>
                    </tr>
                `;
            });

            if (count === 0) {
                tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:#64748b; padding:20px;">No students found matching your search.</td></tr>';
            }
        },

        loadToPreview: function (idx) {
            const s = this.meritList[idx];
            if (!s) return;
            const theme = s.theme || this.detectThemeFromRank(s.rank);
            if (window.MeritCertGenerator) { window.MeritCertGenerator.setTheme(theme, document.getElementById('btnTheme' + theme.charAt(0).toUpperCase() + theme.slice(1))); window.MeritCertGenerator.loadStudentData(s); }
            if (window.MeritCertMain) window.MeritCertMain.switchTab('tab-gen');
        },

        printSingleFromList: function (idx) {
            const s = this.meritList[idx];
            if (!s || !window.MeritCertGenerator) return;
            const fullData = {
                ...s,
                coord: document.getElementById('mcInpCoord')?.value || 'কোর্স কো-অর্ডিনেটর',
                prin: document.getElementById('mcInpPrin')?.value || 'অধ্যক্ষ',
                vicePrin: document.getElementById('mcInpVicePrin')?.value || 'উপাধ্যক্ষ (স্কুল)'
            };
            const html = window.MeritCertGenerator.buildSingleCertificateHtml(fullData);
            window.MeritCertGenerator.executePrint(html);
        },

        deleteStudent: function (idx) {
            const s = this.meritList[idx];
            if (confirm(`Remove "${s.name}" from the list?`)) {
                this.meritList.splice(idx, 1);
                this.renderTable();
            }
        },

        bulkPrintAll: function () {
            if (this.meritList.length === 0) {
                alert("No students in the list to print!");
                return;
            }

            if (!confirm(`Are you sure you want to print all (${this.meritList.length}) merit certificates together?`)) {
                return;
            }

            const coord = document.getElementById('mcInpCoord')?.value || 'কোর্স কো-অর্ডিনেটর';
            const prin = document.getElementById('mcInpPrin')?.value || 'অধ্যক্ষ';
            const vicePrin = document.getElementById('mcInpVicePrin')?.value || 'উপাধ্যক্ষ (স্কুল)';

            let combinedHtml = '';
            this.meritList.forEach(s => {
                const theme = s.theme || this.detectThemeFromRank(s.rank);
                const fullData = { ...s, theme, coord, vicePrin, prin };
                combinedHtml += window.MeritCertGenerator.buildSingleCertificateHtml(fullData);
            });

            window.MeritCertGenerator.executePrint(combinedHtml);
        }
    };
})();