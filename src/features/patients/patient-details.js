document.addEventListener("DOMContentLoaded", async () => {
    initDarkMode();

    let currentRole = "doctor";
    try {
        const user = typeof getCurrentUser === "function" ? await getCurrentUser() : null;
        currentRole = user?.role || localStorage.getItem("currentUserRole") || "doctor";
    } catch (error) {
        currentRole = localStorage.getItem("currentUserRole") || "doctor";
    }

    applyRoleViewDetails(currentRole);

    const urlParams = new URLSearchParams(window.location.search);
    const patientId = urlParams.get("id");

    fetchAndDisplayPatient(patientId, currentRole);
});

/* =========================================================
   RECEPTIONIST VIEW (مطابق لمنطق المرجع: بيانات أساسية بس)
========================================================= */

function applyRoleViewDetails(role) {
    const isReceptionist = role === "receptionist";
    const isNurse = role === "nurse";

    // الاستقبال: بيانات أساسية بس
    const receptionistHidden = [
        "bloodCard",
        "conditionCard",
        "doctorIdCard",
        "diagnosisCard",
        "vitalsSection",
        "appointmentsSection"
    ];

    receptionistHidden.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle("hidden", isReceptionist);
    });

    // الممرض/الممرضة: من البطاقات العلوية بس (الاسم، العمر، الجنس، الحالة)
    // وباقي الأقسام تحتها بتضل زي ما هي
    const nurseHiddenCards = ["phoneCard", "bloodCard", "doctorIdCard", "diagnosisCard"];

    nurseHiddenCards.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (isNurse) el.classList.add("hidden");
    });

    // زر طباعة التقرير: يظهر لموظف الاستقبال فقط
    const printBtn = document.getElementById("printReportBtn");
    if (printBtn) {
        printBtn.classList.toggle("hidden", !isReceptionist);
    }
}

/* =========================================================
   CONDITION HELPERS (مطابقة لصفحة المرضى)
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

/* =========================================================
   GET SAVED UPDATES FROM LOCALSTORAGE
========================================================= */

function getSavedPatientUpdates() {
    const updates = {};

    // 1. قراءة doctorPatientUpdates
    const doctorUpdates = JSON.parse(localStorage.getItem("doctorPatientUpdates") || "[]");
    if (Array.isArray(doctorUpdates)) {
        doctorUpdates.forEach(item => {
            if (item.patientId && item.condition) {
                updates[String(item.patientId)] = normalizeCondition(item.condition);
            }
        });
    }

    // 2. قراءة patientUpdates
    const patientUpdates = JSON.parse(localStorage.getItem("patientUpdates") || "{}");
    if (typeof patientUpdates === "object" && !Array.isArray(patientUpdates)) {
        Object.entries(patientUpdates).forEach(([id, cond]) => {
            updates[String(id)] = normalizeCondition(cond);
        });
    }

    // 3. قراءة باقي المفاتيح المحتملة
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

// بترجع آخر تشخيص سجّله الطبيب لمريض معيّن من doctorPatientUpdates (إن وجد)
function getSavedPatientDiagnosis(patientId) {
    try {
        const doctorUpdates = JSON.parse(localStorage.getItem("doctorPatientUpdates") || "[]");
        if (!Array.isArray(doctorUpdates)) return null;

        const record = doctorUpdates.find(item => String(item.patientId) === String(patientId));
        return record && record.diagnosis ? record.diagnosis : null;
    } catch (e) {
        return null;
    }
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
   MAIN FETCH & RENDER
========================================================= */

async function fetchAndDisplayPatient(id, currentRole = "doctor") {
    const loadingState = document.getElementById("loadingState");
    const contentArea = document.getElementById("patientDetailsContent");
    const isReceptionist = currentRole === "receptionist";

    try {
        if (!id) {
            throw new Error("لم يتم تحديد رقم المريض في الرابط");
        }

        // جلب البيانات من ملفات الـ JSON
        const [patientsRes, appointmentsRes, usersRes] = await Promise.all([
            fetch("../src/data/patients.json", { cache: "no-store" }),
            fetch("../src/data/appointments.json", { cache: "no-store" }),
            fetch("../src/data/users.json", { cache: "no-store" })
        ]);

        if (!patientsRes.ok || !appointmentsRes.ok || !usersRes.ok) {
            throw new Error("حدث خطأ أثناء تحميل بيانات الملفات الطبية");
        }

        let patients = await patientsRes.json();
        if (window.PatientsStore) {
            patients = window.PatientsStore.mergeWithNewPatients(patients);
        }
        const jsonAppointments = await appointmentsRes.json();
        const users = await usersRes.json();

        // قراءة المواعيد الإضافية المجهزة من LocalStorage
        const localAppointments = JSON.parse(localStorage.getItem("nabd_appointments") || "[]");

        // دمج مواعيد الـ JSON مع مواعيد الـ LocalStorage ومنع التكرار حسب الـ ID
        const allAppointmentsMap = new Map();
        jsonAppointments.forEach(app => allAppointmentsMap.set(String(app.id), app));
        localAppointments.forEach(app => allAppointmentsMap.set(String(app.id), app));

        const appointments = Array.from(allAppointmentsMap.values());

        // 1. البحث عن المريض من الـ JSON
        let patient = patients.find(p => String(p.id) === String(id));

        if (!patient) {
            throw new Error(`المريض برقم ${id} غير موجود`);
        }

        // 2. تحديث حالة المريض من LocalStorage (إن وجدت)
        const savedUpdates = getSavedPatientUpdates();
        const updatedCondition = savedUpdates[String(patient.id)];
        
        if (updatedCondition) {
            patient.condition = updatedCondition;
        } else {
            patient.condition = normalizeCondition(patient.condition);
        }

        // 2.1 تحديث التشخيص من آخر متابعة سجّلها الطبيب (إن وجدت)
        const savedDiagnosis = getSavedPatientDiagnosis(patient.id);
        if (savedDiagnosis) {
            patient.diagnosis = savedDiagnosis;
        }

        // 2.2 دمج فصيلة الدم (من نموذج الدكتور) وآخر علامات حيوية
        // (من صفحة العلامات الحيوية عند الممرض/الدكتور) عشان تظهر هون فورًا
        if (window.PatientsStore) {
            patient = window.PatientsStore.applyClinicalUpdates(patient);
        }

                // 3. البحث عن الطبيب المسؤول
        // المرضى الجدد (المسجّلين من الاستقبال) بيكون doctorId فاضي عندهم،
        // فمنحاول نلاقي الطبيب من مواعيد المريض، وإذا ما في مواعيد
        // منرجع أول طبيب موجود بالنظام كطبيب مسؤول افتراضي
        let resolvedDoctorId = patient.doctorId ? String(patient.doctorId) : "";

        if (!resolvedDoctorId) {
            const patientAppointment = appointments.find(a =>
                a.doctorId &&
                (String(a.patientId) === String(patient.id) ||
                    (a.patientName && patient.name && a.patientName.trim() === patient.name.trim()))
            );
            if (patientAppointment) {
                resolvedDoctorId = String(patientAppointment.doctorId);
            }
        }

        if (!resolvedDoctorId) {
            const defaultDoctor = users.find(u => u.role === "doctor");
            if (defaultDoctor) resolvedDoctorId = String(defaultDoctor.id);
        }

        patient.doctorId = resolvedDoctorId;
        const doctor = users.find(u => String(u.id) === String(resolvedDoctorId));


        // 4. البحث عن مواعيد المريض بالاعتماد على patientId أو المطابقة بالاسم
        // (الاستقبال ما بيحتاج تفاصيل المواعيد هون - نفس منطق المرجع)
        const patientAppointments = isReceptionist
            ? []
            : appointments.filter(a =>
                String(a.patientId) === String(patient.id) ||
                (a.patientName && a.patientName.trim() === patient.name.trim())
            );

        // 5. تعبئة البيانات الأساسية في HTML (متاحة لكل الأدوار)
        setElementText("patientName", patient.name);
        setElementText("patientAge", patient.age ? `${patient.age} سنة` : "--");
        setElementText("patientGender", patient.gender === "Male" ? "ذكر" : patient.gender === "Female" ? "أنثى" : patient.gender);
        setElementText("patientPhone", patient.phone);

        if (!isReceptionist) {
            // 5.1 بيانات سريرية/إدارية - دكتور وممرضة بس
            setElementText("patientBlood", patient.bloodType || patient.blood_type);
            setElementText("doctorId", patient.doctorId ? `#DOC-${patient.doctorId}` : "--");
            setElementText("patientDiagnosis", patient.diagnosis);

            // 6. تعبئة العلامات الحيوية
            setElementText("vitalHeartRate", patient.heartRate ? `${patient.heartRate} نبضة/دقيقة` : "--");
            setElementText("vitalBloodPressure", patient.bloodPressure);
            setElementText("vitalOxygen", patient.oxygenLevel ? `${patient.oxygenLevel}%` : "--");

            // 7. عرض شارة حالة المريض (بعد التحديث)
            renderConditionBadge(patient.condition);

            // 8. عرض جدول المواعيد
            renderAppointmentsTable(patientAppointments);
        }

        // 8.5 تجهيز بيانات تقرير الطباعة (اسم المريض، العمر، الجنس، الجوال، الحالة، التشخيص، الطبيب)
        window.__patientReportData = {
            name: patient.name || "--",
            age: patient.age ? `${patient.age} سنة` : "--",
            gender: patient.gender === "Male" ? "ذكر" : patient.gender === "Female" ? "أنثى" : (patient.gender || "--"),
            phone: patient.phone || "--",
            condition: getConditionLabel(patient.condition),
            diagnosis: patient.diagnosis || "لم يتم تسجيل تشخيص بعد",
            doctorName: (doctor && doctor.name) ? (String(doctor.name).startsWith("د.") ? doctor.name : `د. ${doctor.name}`) : "الطبيب المسؤول"
        };

        // 9. إظهار المحتوى وإخفاء التحميل
        if (loadingState) loadingState.classList.add("hidden");
        if (contentArea) contentArea.classList.remove("hidden");

    } catch (error) {
        console.error("خطأ أثناء جلب بيانات المريض:", error);
        showLoadingError(loadingState, error.message);
    }
}

/* =========================================================
   HELPERS & RENDER FUNCTIONS
========================================================= */

function renderConditionBadge(condition) {
    const badgeContainer = document.getElementById("patientStatusBadge");
    if (!badgeContainer) return;

    const normalized = normalizeCondition(condition);

    let style = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800";
    let icon = "fa-circle-check";
    let text = "مستقر";

    if (normalized === "Critical") {
        style = "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800";
        icon = "fa-triangle-exclamation";
        text = "حرج";
    } else if (normalized === "Needs Follow-up") {
        style = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800";
        icon = "fa-clock";
        text = "يحتاج متابعة";
    } else if (normalized === "Awaiting Diagnosis") {
        style = "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-800";
        icon = "fa-user-doctor";
        text = "بانتظار التشخيص";
    }

    badgeContainer.innerHTML = `
        <span class="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold ${style}">
            <i class="fa-solid ${icon}"></i>
            <span>${escapeHTML(text)}</span>
        </span>
    `;
}

function renderAppointmentsTable(appointments) {
    const tbody = document.getElementById("appointmentsTableBody");
    if (!tbody) return;

    if (!appointments || appointments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="px-6 py-6 text-center text-xs font-bold text-slate-400">
                    لا توجد مواعيد مسجلة لهذا المريض
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = appointments.map(app => {
        let statusStyle = "bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400";
        if (app.status === "عاجل" || app.type === "طوارئ") {
            statusStyle = "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400";
        } else if (app.status === "مكتمل") {
            statusStyle = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
        }

        return `
            <tr class="border-b border-slate-100 transition hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-900/50">
                <td class="px-6 py-4 text-sm font-bold text-slate-800 dark:text-slate-200">
                    ${escapeHTML(app.date || "--")}
                </td>
                <td class="px-6 py-4 text-sm font-bold text-slate-800 dark:text-slate-200" dir="ltr">
                    ${escapeHTML(app.time || "--")}
                </td>
                <td class="px-6 py-4">
                    <span class="inline-flex rounded-lg px-2.5 py-1 text-xs font-bold ${statusStyle}">
                        ${escapeHTML(app.status || "مجدول")}
                    </span>
                </td>
                <td class="px-6 py-4 text-sm font-medium text-slate-600 dark:text-slate-400">
                    ${escapeHTML(app.reason || app.notes || "--")}
                </td>
            </tr>
        `;
    }).join("");
}

function setElementText(id, value) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = (value !== undefined && value !== null && value !== "") ? value : "--";
    }
}

function showLoadingError(loadingState, message) {
    if (!loadingState) return;
    loadingState.innerHTML = `
        <div class="flex flex-col items-center justify-center p-6 text-center">
            <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400">
                <i class="fa-solid fa-triangle-exclamation text-xl"></i>
            </div>
            <p class="text-sm font-bold text-red-600 dark:text-red-400">تعذر تحميل بيانات المريض</p>
            <p class="mt-1 text-xs text-slate-400">${escapeHTML(message)}</p>
        </div>
    `;
}

function escapeHTML(str) {
    return String(str ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

/* =========================================================
   DARK MODE
========================================================= */

function initDarkMode() {
    const toggleBtn = document.getElementById("darkModeToggle");
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
    } else if (savedTheme === "light") {
        document.documentElement.classList.remove("dark");
    }

    updateDarkModeIcon();

    if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
            const isDark = document.documentElement.classList.toggle("dark");
            localStorage.setItem("theme", isDark ? "dark" : "light");
            updateDarkModeIcon();
        });
    }
}

function updateDarkModeIcon() {
    const toggleBtn = document.getElementById("darkModeToggle");
    if (!toggleBtn) return;
    const icon = toggleBtn.querySelector("i");
    if (!icon) return;

    const isDark = document.documentElement.classList.contains("dark");
    icon.className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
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

/* =========================================================
   PRINT REPORT (موظف الاستقبال فقط)
   بيفتح صفحة طباعة نظيفة فيها بيانات المريض والتشخيص فقط
========================================================= */

function getConditionLabel(condition) {
    const normalized = normalizeCondition(condition);
    if (normalized === "Critical") return "حالة حرجة";
    if (normalized === "Needs Follow-up") return "تحتاج إلى متابعة";
    if (normalized === "Awaiting Diagnosis") return "بانتظار التشخيص";
    return "مستقرة";
}

function buildPatientReportHTML(data) {
    const now = new Date();
    const printDate = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;

    const row = (label, value) => `
        <tr>
            <th>${escapeHTML(label)}</th>
            <td>${escapeHTML(value)}</td>
        </tr>`;

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>تقرير المريض - ${escapeHTML(data.name)}</title>
<style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body {
        margin: 0;
        font-family: "Segoe UI", Tahoma, Arial, sans-serif;
        color: #0f172a;
        background: #ffffff;
    }
    .report { max-width: 720px; margin: 0 auto; }
    .head {
        text-align: center;
        border-bottom: 2px solid #16a34a;
        padding-bottom: 14px;
        margin-bottom: 26px;
    }
    .head h1 { margin: 0; font-size: 22px; color: #15803d; }
    .head p { margin: 6px 0 0; font-size: 12px; color: #64748b; }
    h2 { font-size: 15px; margin: 0 0 10px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th, td {
        border: 1px solid #e2e8f0;
        padding: 10px 12px;
        font-size: 13px;
        text-align: right;
    }
    th { width: 35%; background: #f8fafc; font-weight: 700; color: #475569; }
    .diagnosis {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 14px;
        font-size: 13px;
        line-height: 1.9;
        min-height: 70px;
        margin-bottom: 40px;
    }
    .sign { margin-top: 50px; text-align: left; font-size: 13px; }
    .sign .line { width: 200px; border-top: 1px solid #94a3b8; margin-bottom: 6px; }
    .sign .name { font-weight: 700; }
    .sign .role { color: #64748b; font-size: 12px; }
    .foot { margin-top: 34px; text-align: center; font-size: 11px; color: #94a3b8; }
</style>
</head>
<body>
<div class="report">
    <div class="head">
        <h1>تقرير حالة المريض</h1>
        <p>عيادة نبض &mdash; تاريخ الطباعة: ${printDate}</p>
    </div>

    <h2>بيانات المريض</h2>
    <table>
        ${row("اسم المريض", data.name)}
        ${row("العمر", data.age)}
        ${row("الجنس", data.gender)}
        ${row("رقم الجوال", data.phone)}
        ${row("حالة المريض", data.condition)}
    </table>

    <h2>التشخيص الطبي</h2>
    <div class="diagnosis">${escapeHTML(data.diagnosis)}</div>

    <div class="sign">
        <div class="line"></div>
        <div class="name">${escapeHTML(data.doctorName)}</div>
        <div class="role">الطبيب المسؤول</div>
    </div>

    <div class="foot">تم إصدار هذا التقرير إلكترونيًا من نظام نبض الطبي</div>
</div>
</body>
</html>`;
}

function printPatientReport() {
    const data = window.__patientReportData;
    if (!data) {
        if (window.Swal) {
            Swal.fire({ icon: "warning", title: "تنبيه", text: "بيانات المريض غير جاهزة بعد، حاول مرة أخرى.", confirmButtonColor: "#16a34a" });
        } else {
            alert("بيانات المريض غير جاهزة بعد.");
        }
        return;
    }

    const frame = document.createElement("iframe");
    frame.style.position = "fixed";
    frame.style.right = "-10000px";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    document.body.appendChild(frame);

    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(buildPatientReportHTML(data));
    doc.close();

    frame.onload = () => {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        setTimeout(() => frame.remove(), 1000);
    };
}

// تعريف دالة الطباعة على النطاق العام لأن الملف يُحمَّل كـ module
window.printPatientReport = printPatientReport;
window.buildPatientReportHTML = buildPatientReportHTML;
