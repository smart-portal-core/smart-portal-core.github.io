/**
 * Tab 3: Issued Certificate Log & Re-print Engine
 */
(function () {
    "use strict";

    const FIREBASE_URL = "https://mousumi-computer-default-rtdb.firebaseio.com/cpscl_staff_certificates.json";
    const STORAGE_KEY = "cpscl_staff_certificates_cache";

    window.CertHistory = {
        historyList: [],

        init: function () {
            this.loadData();
            this.renderTable();
        },

        loadData: async function () {
            const cached = localStorage.getItem(STORAGE_KEY);
            if (cached) {
                try { this.historyList = JSON.parse(cached); } catch (e) {}
            }

            try {
                const res = await fetch(FIREBASE_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data)) {
                        this.historyList = data;
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.historyList));
                        this.renderTable();
                    }
                }
            } catch (e) {
                console.log("History sync note: Running in cached mode.");
            }
        },

        syncToCloud: async function () {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.historyList));
            try {
                await fetch(FIREBASE_URL, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(this.historyList)
                });
            } catch (e) {
                console.error("History cloud sync error:", e);
            }
        },

        addRecord: function (certData) {
            this.historyList.unshift(certData);
            this.syncToCloud();
            this.renderTable();
        },

        renderTable: function () {
            const q = (document.getElementById('scHistSearchInput')?.value || '').toLowerCase().trim();
            const tbody = document.getElementById('scHistTableBody');
            const badge = document.getElementById('scHistCountBadge');
            if (badge) badge.innerText = this.historyList.length;
            if (!tbody) return;

            tbody.innerHTML = '';
            let count = 0;

            this.historyList.forEach((item, idx) => {
                const hay = `${item.date} ${item.ref} ${item.name} ${item.desig}`.toLowerCase();
                if (q && !hay.includes(q)) return;
                count++;
                tbody.innerHTML += `
                    <tr>
                        <td>${item.date}</td>
                        <td><b>${item.ref || 'N/A'}</b></td>
                        <td>${item.name}</td>
                        <td>${item.desig}</td>
                        <td>
                            <button class="sc-mini-btn green" onclick="CertHistory.loadAndReprint(${idx})">Load & Re-Print</button>
                            <button class="sc-mini-btn red" onclick="CertHistory.deleteRecord(${idx})">Delete</button>
                        </td>
                    </tr>
                `;
            });

            if (count === 0) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#64748b; padding:20px;">No issued certificates found.</td></tr>';
            }
        },

        loadAndReprint: function (idx) {
            const item = this.historyList[idx];
            if (!item) return;
            if (window.CertGenerator) {
                window.CertGenerator.loadStaffData(item);
                if (item.ref) {
                    const refInp = document.getElementById('scInpRef');
                    const showCheck = document.getElementById('scShowRefCheck');
                    if (refInp) refInp.value = item.ref;
                    if (showCheck) showCheck.checked = true;
                }
                window.CertGenerator.updatePreview();
            }
            if (window.CertMain) window.CertMain.switchTab('tab-gen');
        },

        deleteRecord: function (idx) {
            if (confirm("Delete this certificate record from history?")) {
                this.historyList.splice(idx, 1);
                this.syncToCloud();
                this.renderTable();
            }
        }
    };
})();