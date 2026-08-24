document.addEventListener("DOMContentLoaded", () => {
    initDarkMode();
    loadPatientsAndVitals();

    const addVitalForm = document.getElementById("addVitalForm");
    const searchInput = document.getElementById("vitalsSearch");
    const statusFilter = document.getElementById("readingStatusFilter");

    addVitalForm?.addEventListener("submit", handleAddVital);
    document.getElementById("cancelVitalEdit")?.addEventListener("click", resetVitalForm);
    searchInput?.addEventListener("input", filterVitalsTable);
    statusFilter?.addEventListener("change", filterVitalsTable);

    window.addEventListener("storage", () => {
        loadPatientsAndVitals();
    });

    setInterval(() => {
        if (allPatients.length > 0) {
            loadPatientsAndVitals(true);
        }
    }, 2000);
});

let allPatients = [];
let vitalsRecords = [];
let editingVitalId = null;


/* =========================================================
   تنسيق التاريخ والوقت (نفس أسلوب صفحة المواعيد)
========================================================= */

function formatTimestamp(value) {
    if (!value) return "-";

    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, "0");
    const min = String(date.getMinutes()).padStart(2, "0");

    return `${dd}/${mm}/${yyyy} - ${hh}:${min}`;
}

function isValidBloodPressure(value) {
    return /^\s*\d{2,3}\s*\/\s*\d{2,3}\s*$/.test(String(value || ""));
}

function showVitalAlert(message) {
    if (window.Swal) {
        Swal.fire({
            icon: "warning",
            title: "تنبيه",
            text: message,
            confirmButtonColor: "#16a34a"
        });
    } else {
        alert(message);
    }
}

function showVitalSuccess(message) {
    if (window.Swal) {
        Swal.fire({
            icon: "success",
            title: "تم بنجاح",
            text: message,
            confirmButtonColor: "#16a34a",
            timer: 2200,
            timerProgressBar: true
        });
    } else {
        alert(message);
    }
}

/* =========================================================
   CONDITION
========================================================= */

function normalizeCondition(condition) {
    if (!condition) return "Stable";

    const value = String(condition).trim().toLowerCase();

    if (value === "critical" || value === "حرجة" || value === "حرج") {
        return "Critical";
    }

    if (
        value === "needs follow-up" ||
        value === "needs follow up" ||
        value === "follow-up" ||
        value === "follow up" ||
        value === "تحتاج إلى متابعة" ||
        value === "يحتاج إلى متابعة" ||
        value === "متابعة" ||
        value === "عاجلة"
    ) {
        return "Needs Follow-up";
    }

    if (value === "awaiting diagnosis" || value === "بانتظار التشخيص") {
        return "Awaiting Diagnosis";
    }

    return "Stable";
}

function getConditionBadge(condition) {
    const normalized = normalizeCondition(condition);

    if (normalized === "Critical") {
        return `
            <span class="inline-flex items-center rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600 dark:bg-red-950/30 dark:text-red-400">
                حرج
            </span>
        `;
    }

    if (normalized === "Needs Follow-up") {
        return `
            <span class="inline-flex items-center rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                يحتاج متابعة
            </span>
        `;
    }

    if (normalized === "Awaiting Diagnosis") {
        return `
            <span class="inline-flex items-center rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-600 dark:bg-sky-950/30 dark:text-sky-400">
                بانتظار التشخيص
            </span>
        `;
    }

    return `
        <span class="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
            مستقر
        </span>
    `;
}

/* =========================================================
   LOCAL STORAGE
========================================================= */

function getSavedPatientUpdates() {
    const updates = {};

    const doctorUpdates = JSON.parse(
        localStorage.getItem("doctorPatientUpdates") || "[]"
    );

    if (Array.isArray(doctorUpdates)) {
        doctorUpdates.forEach(item => {
            if (item.patientId && item.condition) {
                updates[String(item.patientId)] = normalizeCondition(item.condition);
            }
        });
    }

    const patientUpdates = JSON.parse(
        localStorage.getItem("patientUpdates") || "{}"
    );

    if (typeof patientUpdates === "object" && !Array.isArray(patientUpdates)) {
        Object.entries(patientUpdates).forEach(([id, cond]) => {
            updates[String(id)] = normalizeCondition(cond);
        });
    }

    const possibleKeys = [
        "patientStatuses",
        "patientStatusUpdates",
        "dashboardPatientUpdates",
        "followUpRecords",
        "followUpData",
        "patientsUpdates"
    ];

    possibleKeys.forEach(key => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            collectUpdates(parsed, updates);
        } catch (error) {
            console.warn(`تعذر قراءة ${key}`, error);
        }
    });

    return updates;
}

function collectUpdates(data, updates) {
    if (!data) return;

    if (Array.isArray(data)) {
        data.forEach(item => collectUpdates(item, updates));
        return;
    }

    if (typeof data !== "object") return;

    const patientId = data.patientId ?? data.patient_id ?? data.patientID ?? data.id;
    const condition = data.condition ?? data.status ?? data.state;

    if (patientId !== undefined && condition !== undefined) {
        updates[String(patientId)] = normalizeCondition(condition);
    }

    Object.values(data).forEach(value => {
        if (value && typeof value === "object") {
            collectUpdates(value, updates);
        }
    });
}

/* =========================================================
   READING STATUS
========================================================= */

function calculateReadingStatus(heartRate, bloodPressure, oxygen) {
    const hr = Number(heartRate);
    const ox = Number(oxygen);

    let sys = 120;
    let dia = 80;

    if (bloodPressure && bloodPressure.includes("/")) {
        const parts = bloodPressure.split("/");
        sys = Number(parts[0]) || 120;
        dia = Number(parts[1]) || 80;
    }

    if (ox < 90 || hr > 120 || hr < 50 || sys >= 160 || dia >= 100) {
        return "حرج";
    }

    if (
        (ox >= 90 && ox <= 94) ||
        (hr >= 100 && hr <= 120) ||
        (sys >= 130 && sys <= 159) ||
        (dia >= 85 && dia <= 99)
    ) {
        return "تحذير";
    }

    return "طبيعي";
}

/* =========================================================
   LOAD DATA
========================================================= */

async function loadPatientsAndVitals(isSilent = false) {
    try {
        const possiblePaths = [
            "../src/data/patients.json",
            "src/data/patients.json",
            "/src/data/patients.json",
            "../data/patients.json"
        ];

        let jsonPatients = null;

        for (const path of possiblePaths) {
            try {
                const res = await fetch(path, { cache: "no-store" });
                if (res.ok) {
                    jsonPatients = await res.json();
                    break;
                }
            } catch (e) {
                // تجربة المسار التالي
            }
        }

        if (!jsonPatients) {
            throw new Error("تعذر جلب ملف المرضى");
        }

        if (window.PatientsStore) {
            jsonPatients = window.PatientsStore.mergeWithNewPatients(jsonPatients);
            // دمج فصيلة الدم وآخر علامات حيوية محفوظة (من هاي الصفحة نفسها
            // أو من صفحة الدكتور) عشان القائمة تكون محدّثة دايمًا
            jsonPatients = window.PatientsStore.applyClinicalUpdatesToList(jsonPatients);
        }

        const updates = getSavedPatientUpdates();

        allPatients = jsonPatients.map(p => {
            const updatedCond = updates[String(p.id)];
            return {
                ...p,
                condition: updatedCond || p.condition || "Stable"
            };
        });

        if (!isSilent) {
            populatePatientDropdown(allPatients);
        }

        const storedVitals = localStorage.getItem("vitalsHistory");

        const baseRecords = allPatients.map(p => ({
            id: `base-${p.id}`,
            patientId: p.id,
            patientName: p.name,
            heartRate: p.heartRate || 75,
            bloodPressure: p.bloodPressure || "120/80",
            oxygenLevel: p.oxygenLevel || 98,
            patientCondition: p.condition,
            readingStatus: calculateReadingStatus(
                p.heartRate || 75,
                p.bloodPressure || "120/80",
                p.oxygenLevel || 98
            ),
            isBase: true,
            timestamp: "2026-08-12T08:00:00"
        }));

        if (storedVitals) {
            const baseIds = new Set(baseRecords.map(r => r.id));

            vitalsRecords = JSON.parse(storedVitals).map((record, index) => {
                const currentCond = updates[String(record.patientId)] || record.patientCondition;

                // ترحيل السجلات القديمة المخزّنة قبل إضافة الحقول الجديدة
                const guessedBaseId = `base-${record.patientId}`;
                const isBase = record.isBase !== undefined
                    ? record.isBase
                    : baseIds.has(guessedBaseId);

                return {
                    ...record,
                    id: record.id || (isBase ? guessedBaseId : `vital-${Date.now()}-${index}`),
                    isBase: Boolean(isBase),
                    patientCondition: currentCond,
                    // ترحيل: بعض السجلات القديمة المخزّنة محليًا محفوظة بدون تاريخ تسجيل أصلاً
                    timestamp: record.timestamp || (isBase ? "2026-08-12T08:00:00" : new Date().toISOString())
                };
            });

            // ضمان بقاء السجلات الأساسية لأي مريض موجود بالداتا
            const existingIds = new Set(vitalsRecords.map(r => String(r.id)));
            baseRecords.forEach(record => {
                if (!existingIds.has(record.id)) {
                    vitalsRecords.push(record);
                }
            });
        } else {
            vitalsRecords = baseRecords;
        }

        localStorage.setItem("vitalsHistory", JSON.stringify(vitalsRecords));
        filterVitalsTable();

    } catch (err) {
        console.error("خطأ في تحميل البيانات:", err);
    }
}

function populatePatientDropdown(patients) {
    const select = document.getElementById("patientSelect");
    if (!select) return;

    select.innerHTML =
        '<option value="">اختر المريض...</option>' +
        patients
            .map(p => `<option value="${p.id}">${escapeHTML(p.name)}</option>`)
            .join("");
}

/* =========================================================
   ADD VITAL
========================================================= */

function handleAddVital(e) {
    e.preventDefault();

    const patientId = document.getElementById("patientSelect").value;
    const heartRate = document.getElementById("heartRateInput").value;
    const bloodPressure = document.getElementById("bloodPressureInput").value.trim();
    const oxygen = document.getElementById("oxygenInput").value;

    const patient = allPatients.find(p => String(p.id) === String(patientId));
    if (!patient) {
        showVitalAlert("يرجى اختيار المريض أولاً.");
        return;
    }

    // ضغط الدم لازم يكون على شكل كسر (الانقباضي/الانبساطي)
    if (!isValidBloodPressure(bloodPressure)) {
        showVitalAlert("يرجى إدخال ضغط الدم على شكل كسر مثل 120/80.");
        return;
    }

    // نبض القلب لازم يكون 40 أو أكثر
    if (Number(heartRate) < 40) {
        showVitalAlert("نبض القلب يجب أن يكون 40 نبضة/دقيقة أو أكثر.");
        return;
    }

    const normalizedBP = bloodPressure.replace(/\s+/g, "");
    const calculatedStatus = calculateReadingStatus(heartRate, normalizedBP, oxygen);

    if (editingVitalId) {
        const index = vitalsRecords.findIndex(r => String(r.id) === String(editingVitalId));
        if (index !== -1) {
            vitalsRecords[index] = {
                ...vitalsRecords[index],
                patientId: patient.id,
                patientName: patient.name,
                heartRate: heartRate,
                bloodPressure: normalizedBP,
                oxygenLevel: oxygen,
                patientCondition: patient.condition || "Stable",
                readingStatus: calculatedStatus,
                timestamp: new Date().toISOString()
            };
        }
    } else {
        const newRecord = {
            id: `vital-${Date.now()}`,
            patientId: patient.id,
            patientName: patient.name,
            heartRate: heartRate,
            bloodPressure: normalizedBP,
            oxygenLevel: oxygen,
            patientCondition: patient.condition || "Stable",
            readingStatus: calculatedStatus,
            isBase: false,
            timestamp: new Date().toISOString()
        };

        vitalsRecords.unshift(newRecord);
    }

    localStorage.setItem("vitalsHistory", JSON.stringify(vitalsRecords));

    // تخزين العلامات الحيوية بالمصدر الموحّد عشان تظهر فورًا بصفحة الداشبورد
    // وصفحة تفاصيل المريض وجدول المرضى (مش بس بجدول هاي الصفحة)
    if (window.PatientsStore) {
        window.PatientsStore.saveVitals(patient.id, {
            heartRate,
            bloodPressure: normalizedBP,
            oxygenLevel: oxygen
        });

        patient.heartRate = heartRate;
        patient.bloodPressure = normalizedBP;
        patient.oxygenLevel = oxygen;
    }

    const wasEditing = Boolean(editingVitalId);

    filterVitalsTable();

    // إرسال إشعار للطرف التاني (لو دكتور ضاف -> بوصل للممرضة، ولو ممرضة -> بيوصل للدكتور)
    const senderRole = (window.currentUser && window.currentUser.role) || localStorage.getItem("currentUserRole");
    const senderName = (window.currentUser && window.currentUser.name) ||
        (senderRole === "doctor" ? "الطبيب" : senderRole === "nurse" ? "الممرضة" : "موظف الاستقبال");

    if (window.NotificationsApp && senderRole) {
        window.NotificationsApp.addNotification({
            title: wasEditing ? "تعديل قراءة حيوية" : "قراءة حيوية جديدة",
            message: `${senderName} ${wasEditing ? "عدّل/ت" : "أضاف/ت"} قراءة حيوية للمريض ${patient.name}`,
            icon: "fa-solid fa-wave-square",
            type: "vital",
            link: "./vital-signs.html",
            createdByRole: senderRole,
            createdByName: senderName
        });
    }

    showVitalSuccess(
        wasEditing
            ? `تم تعديل القراءة الحيوية للمريض ${patient.name} بنجاح.`
            : `تم إضافة القراءة الحيوية للمريض ${patient.name} بنجاح.`
    );

    resetVitalForm();
}

/* =========================================================
   EDIT / DELETE / RESET
========================================================= */

function resetVitalForm() {
    editingVitalId = null;

    const form = document.getElementById("addVitalForm");
    if (form) form.reset();

    const submitBtn = document.getElementById("submitVitalBtn");
    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i><span>حفظ القراءة</span>';
    }

    const cancelBtn = document.getElementById("cancelVitalEdit");
    if (cancelBtn) {
        cancelBtn.classList.add("hidden");
        cancelBtn.classList.remove("inline-flex");
    }
}

window.editVitalRecord = function (id) {
    const record = vitalsRecords.find(r => String(r.id) === String(id));
    if (!record || record.isBase) return;

    editingVitalId = record.id;

    document.getElementById("patientSelect").value = record.patientId;
    document.getElementById("heartRateInput").value = record.heartRate;
    document.getElementById("bloodPressureInput").value = record.bloodPressure;
    document.getElementById("oxygenInput").value = record.oxygenLevel;

    const submitBtn = document.getElementById("submitVitalBtn");
    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fa-solid fa-check"></i><span>تحديث القراءة</span>';
    }

    const cancelBtn = document.getElementById("cancelVitalEdit");
    if (cancelBtn) {
        cancelBtn.classList.remove("hidden");
        cancelBtn.classList.add("inline-flex");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
};

window.deleteVitalRecord = function (id) {
    const record = vitalsRecords.find(r => String(r.id) === String(id));
    if (!record || record.isBase) return;

    const remove = () => {
        vitalsRecords = vitalsRecords.filter(r => String(r.id) !== String(id));
        localStorage.setItem("vitalsHistory", JSON.stringify(vitalsRecords));
        if (String(editingVitalId) === String(id)) resetVitalForm();
        filterVitalsTable();
    };

    if (window.Swal) {
        Swal.fire({
            title: "هل أنت متأكد؟",
            text: "لن تتمكن من استعادة هذه القراءة بعد الحذف!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            confirmButtonText: "نعم، احذفها",
            cancelButtonText: "إلغاء"
        }).then(result => {
            if (result.isConfirmed) {
                remove();
                Swal.fire({
                    icon: "success",
                    title: "تم الحذف",
                    text: "تم حذف القراءة بنجاح.",
                    timer: 1500,
                    showConfirmButton: false
                });
            }
        });
    } else if (confirm("هل تريد حذف هذه القراءة؟")) {
        remove();
    }
};

/* =========================================================
   TABLE
========================================================= */

function renderVitalsTable(data) {
    const tbody = document.getElementById("vitalsTableBody");
    if (!tbody) return;

    if (!data || data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="px-5 py-8 text-center text-slate-400">
                    لا توجد سجلات حيوية مطابقة للبحث
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = data
        .map(item => {
            return `
                <tr class="border-b border-slate-100 transition hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-800/40">
                    <td class="px-5 py-4 font-bold text-slate-800 dark:text-slate-200">
                        ${escapeHTML(item.patientName)}
                    </td>
                    <td class="px-5 py-4 font-bold">
                        ${escapeHTML(item.heartRate)} نبضة/دقيقة
                    </td>
                    <td class="px-5 py-4 font-bold" dir="ltr">
                        ${escapeHTML(item.bloodPressure)}
                    </td>
                    <td class="px-5 py-4 font-bold">
                        ${escapeHTML(item.oxygenLevel)}%
                    </td>
                    <td class="px-5 py-4">
                        ${getConditionBadge(item.patientCondition)}
                    </td>
                    <td class="px-5 py-4">
                        ${getReadingStatusBadge(item.readingStatus)}
                    </td>
                    <td class="px-5 py-4 font-medium text-slate-500 dark:text-slate-400" dir="ltr">
                        ${escapeHTML(formatTimestamp(item.timestamp || (item.isBase ? "2026-08-12T08:00:00" : new Date().toISOString())))}
                    </td>
                    <td class="px-5 py-4">
                        ${item.isBase
                            ? `<span class="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    <i class="fa-solid fa-database"></i> سجل أساسي
                               </span>`
                            : `<span class="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                    <i class="fa-solid fa-plus"></i> مدخل حديثًا
                               </span>`}
                    </td>
                </tr>
            `;
        })
        .join("");
}

function getReadingStatusBadge(status) {
    let style = "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800";

    if (status === "حرج") {
        style = "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800";
    }

    if (status === "تحذير") {
        style = "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800";
    }

    return `
        <span class="inline-flex rounded-lg px-2.5 py-1 font-bold ${style}">
            ${escapeHTML(status)}
        </span>
    `;
}

/* =========================================================
   SEARCH & FILTER
========================================================= */

function filterVitalsTable() {
    const searchInput = document.getElementById("vitalsSearch");
    const statusFilter = document.getElementById("readingStatusFilter");

    const search = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const filter = statusFilter ? statusFilter.value : "all";

    const filtered = vitalsRecords.filter(item => {
        const matchesName = String(item.patientName || "").toLowerCase().includes(search);
        const matchesStatus = filter === "all" || item.readingStatus === filter;
        return matchesName && matchesStatus;
    });

    renderVitalsTable(filtered);
}

/* =========================================================
   DARK MODE
========================================================= */

function updateDarkModeIcon(isDark) {
    const toggleBtn = document.getElementById("darkModeToggle");

    if (toggleBtn) {
        toggleBtn.innerHTML = isDark
            ? '<i class="fa-solid fa-sun text-slate-500"></i>'
            : '<i class="fa-solid fa-moon"></i>';
    }
}

function initDarkMode() {
    const toggleBtn = document.getElementById("darkModeToggle");
    const savedTheme = localStorage.getItem("theme");
    const isDark = savedTheme === "dark";

    if (isDark) {
        document.documentElement.classList.add("dark");
    } else {
        document.documentElement.classList.remove("dark");
    }

    updateDarkModeIcon(isDark);

    toggleBtn?.addEventListener("click", () => {
        const dark = document.documentElement.classList.toggle("dark");
        localStorage.setItem("theme", dark ? "dark" : "light");
        updateDarkModeIcon(dark);
    });
}

/* =========================================================
   ESCAPE HTML
========================================================= */

function escapeHTML(str) {
    return String(str ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}



        const openSidebarBtn = document.getElementById('openSidebar');
        const closeSidebarBtn = document.getElementById('closeSidebar');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');

        function toggleSidebar() {
            if (sidebar && overlay) {
                sidebar.classList.toggle('translate-x-full');
                overlay.classList.toggle('hidden');
                document.body.classList.toggle('overflow-hidden');
            }
        }

        if (openSidebarBtn) openSidebarBtn.addEventListener('click', toggleSidebar);
        if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', toggleSidebar);
        if (overlay) overlay.addEventListener('click', toggleSidebar);