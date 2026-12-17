/**
 * Tab 2: Teacher & Staff Directory & Bulk Excel Import
 */
(function () {
    "use strict";

    const FIREBASE_URL = "https://mousumi-computer-default-rtdb.firebaseio.com/cpscl_staff_directory.json";
    const STORAGE_KEY = "cpscl_staff_directory_cache";

    window.CertDirectory = {
        staffList: [],

        init: function () {
            this.loadData();
            this.renderTable();
        },

        loadData: async function () {
            const cached = localStorage.getItem(STORAGE_KEY);
            if (cached) {
                try { this.staffList = JSON.parse(cached); } catch (e) {}
            }

            if (!this.staffList || this.staffList.length === 0) {
                this.staffList = [
                    {
                        name: "Shamim Ahamed", gender: "Male", rel: "S/O",
                        father: "Md. Abdul Mannan", mother: "Mst. Hafiza Begum",
                        vill: "Kazipara", post: "Dauiltgang", thana: "Jibannagar", dist: "Chuadanga",
                        desig: "Lecturer (Political Science)", joinDate: "April 01, 2019", endDate: "till today"
                    },
                    {
                        name: "Nusrat Jahan", gender: "Female", rel: "D/O",
                        father: "Md. Rafiqul Islam", mother: "Mrs. Salma Begum",
                        vill: "Saptana", post: "Lalmonirhat", thana: "Lalmonirhat Sadar", dist: "Lalmonirhat",
                        desig: "Assistant Teacher (English)", joinDate: "January 15, 2021", endDate: "till today"
                    }
                ];
            }

            try {
                const res = await fetch(FIREBASE_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data) && data.length > 0) {
                        this.staffList = data;
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.staffList));
                        this.renderTable();
                        if (window.CertGenerator) window.CertGenerator.populateSearchDropdown();
                    }
                }
            } catch (err) {
                console.log("Firebase sync note: Operating in local/cached mode.");
            }
        },

        syncToCloud: async function () {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.staffList));
            try {
                await fetch(FIREBASE_URL, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(this.staffList)
                });
            } catch (e) {
                console.error("Cloud sync error:", e);
            }
        },

        renderTable: function () {
            const q = (document.getElementById('scDirSearchInput')?.value || '').toLowerCase().trim();
            const tbody = document.getElementById('scStaffTableBody');
            const badge = document.getElementById('scStaffCountBadge');
            if (badge) badge.innerText = this.staffList.length;
            if (!tbody) return;

            tbody.innerHTML = '';
            let sl = 0;

            this.staffList.forEach((s, idx) => {
                const hay = `${s.name} ${s.desig} ${s.father} ${s.mother} ${s.vill} ${s.dist}`.toLowerCase();
                if (q && !hay.includes(q)) return;
                sl++;
                tbody.innerHTML += `
                    <tr>
                        <td>${sl}</td>
                        <td><b>${s.name}</b></td>
                        <td>${s.gender} (${s.rel || 'S/O'})</td>
                        <td>${s.father} & ${s.mother}</td>
                        <td>Vill- ${s.vill}, Post- ${s.post}, Thana- ${s.thana}, Dist- ${s.dist}</td>
                        <td>${s.desig}</td>
                        <td>${s.joinDate}</td>
                        <td>
                            <button class="sc-mini-btn green" onclick="CertDirectory.generateForStaff(${idx})">Generate</button>
                            <button class="sc-mini-btn" onclick="CertDirectory.openEditModal(${idx})">Edit</button>
                            <button class="sc-mini-btn red" onclick="CertDirectory.deleteStaff(${idx})">Delete</button>
                        </td>
                    </tr>
                `;
            });

            if (sl === 0) {
                tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:#64748b; padding:20px;">No staff records found.</td></tr>';
            }
        },

        generateForStaff: function (idx) {
            const s = this.staffList[idx];
            if (!s) return;
            if (window.CertGenerator) window.CertGenerator.loadStaffData(s);
            if (window.CertMain) window.CertMain.switchTab('tab-gen');
        },

        downloadSampleExcel: function () {
            const sample = [
                {
                    "Name": "Shamim Ahamed",
                    "Gender": "Male",
                    "Relation": "S/O",
                    "Father Name": "Md. Abdul Mannan",
                    "Mother Name": "Mst. Hafiza Begum",
                    "Village": "Kazipara",
                    "Post": "Dauiltgang",
                    "Thana": "Jibannagar",
                    "District": "Chuadanga",
                    "Designation": "Lecturer (Political Science)",
                    "Joining Date": "April 01, 2019"
                },
                {
                    "Name": "Nusrat Jahan",
                    "Gender": "Female",
                    "Relation": "D/O",
                    "Father Name": "Md. Rafiqul Islam",
                    "Mother Name": "Mrs. Salma Begum",
                    "Village": "Saptana",
                    "Post": "Lalmonirhat",
                    "Thana": "Lalmonirhat Sadar",
                    "District": "Lalmonirhat",
                    "Designation": "Assistant Teacher (English)",
                    "Joining Date": "January 15, 2021"
                }
            ];

            if (window.XLSX) {
                const ws = XLSX.utils.json_to_sheet(sample);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Staff");
                XLSX.writeFile(wb, "CPSCL_Teacher_Staff_Sample.xlsx");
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
                rows.forEach(r => {
                    if (r["Name"]) {
                        window.CertDirectory.staffList.push({
                            name: r["Name"] || "",
                            gender: r["Gender"] || "Male",
                            rel: r["Relation"] || (r["Gender"] === "Female" ? "D/O" : "S/O"),
                            father: r["Father Name"] || "",
                            mother: r["Mother Name"] || "",
                            vill: r["Village"] || "",
                            post: r["Post"] || "",
                            thana: r["Thana"] || "",
                            dist: r["District"] || "",
                            desig: r["Designation"] || "",
                            joinDate: r["Joining Date"] || "",
                            endDate: "till today"
                        });
                        added++;
                    }
                });
                window.CertDirectory.syncToCloud();
                window.CertDirectory.renderTable();
                if (window.CertGenerator) window.CertGenerator.populateSearchDropdown();
                alert(`✅ Successfully imported ${added} staff record(s) from Excel!`);
            };
            reader.readAsArrayBuffer(file);
        },

        deleteStaff: function (idx) {
            const s = this.staffList[idx];
            if (confirm(`Remove "${s.name}" from directory?`)) {
                this.staffList.splice(idx, 1);
                this.syncToCloud();
                this.renderTable();
                if (window.CertGenerator) window.CertGenerator.populateSearchDropdown();
            }
        },

        openAddModal: function () {
            document.getElementById('scModalTitle').innerText = "Add Single Staff";
            document.getElementById('scEditIdx').value = "-1";
            document.getElementById('scModName').value = "";
            document.getElementById('scModGender').value = "Male";
            document.getElementById('scModRel').value = "S/O";
            document.getElementById('scModFather').value = "";
            document.getElementById('scModMother').value = "";
            document.getElementById('scModVill').value = "";
            document.getElementById('scModPost').value = "";
            document.getElementById('scModThana').value = "";
            document.getElementById('scModDist').value = "";
            document.getElementById('scModDesig').value = "";
            document.getElementById('scModJoinDate').value = "";
            document.getElementById('scStaffModal').classList.add('open');
        },

        openEditModal: function (idx) {
            const s = this.staffList[idx];
            if (!s) return;
            document.getElementById('scModalTitle').innerText = "Edit Staff Details";
            document.getElementById('scEditIdx').value = idx;
            document.getElementById('scModName').value = s.name || "";
            document.getElementById('scModGender').value = s.gender || "Male";
            document.getElementById('scModRel').value = s.rel || (s.gender === "Female" ? "D/O" : "S/O");
            document.getElementById('scModFather').value = s.father || "";
            document.getElementById('scModMother').value = s.mother || "";
            document.getElementById('scModVill').value = s.vill || "";
            document.getElementById('scModPost').value = s.post || "";
            document.getElementById('scModThana').value = s.thana || "";
            document.getElementById('scModDist').value = s.dist || "";
            document.getElementById('scModDesig').value = s.desig || "";
            document.getElementById('scModJoinDate').value = s.joinDate || "";
            document.getElementById('scStaffModal').classList.add('open');
        },

        saveModalStaff: function () {
            const idx = parseInt(document.getElementById('scEditIdx').value, 10);
            const staffObj = {
                name: document.getElementById('scModName').value.trim(),
                gender: document.getElementById('scModGender').value,
                rel: document.getElementById('scModRel').value,
                father: document.getElementById('scModFather').value.trim(),
                mother: document.getElementById('scModMother').value.trim(),
                vill: document.getElementById('scModVill').value.trim(),
                post: document.getElementById('scModPost').value.trim(),
                thana: document.getElementById('scModThana').value.trim(),
                dist: document.getElementById('scModDist').value.trim(),
                desig: document.getElementById('scModDesig').value.trim(),
                joinDate: document.getElementById('scModJoinDate').value.trim(),
                endDate: "till today"
            };

            if (!staffObj.name) {
                alert("Please enter full name.");
                return;
            }

            if (idx >= 0) {
                this.staffList[idx] = staffObj;
            } else {
                this.staffList.unshift(staffObj);
            }

            this.syncToCloud();
            this.renderTable();
            if (window.CertGenerator) window.CertGenerator.populateSearchDropdown();
            document.getElementById('scStaffModal').classList.remove('open');
        }
    };
})();