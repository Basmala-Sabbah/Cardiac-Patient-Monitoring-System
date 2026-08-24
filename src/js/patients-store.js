// patients-store.js
// إدارة "المرضى الجدد" اللي بيسجلهم موظف الاستقبال من الداشبورد
// (مرضى مش موجودين أصلاً بـ patients.json، فبنخزّنهم بالـ localStorage
//  وندمجهم مع باقي المرضى بكل صفحة بتعرض بيانات مرضى)
// حطي هاد الملف بمسار: src/js/patients-store.js
// لازم يكون اللينك تبعه بعد notifications.js مباشرة بكل صفحة
// ============================================

const NEW_PATIENTS_KEY = "nabd_newPatients";

// الحالة الافتراضية لأي مريض جديد لسا الطبيب ما شخّص حالته
const AWAITING_DIAGNOSIS_STATUS = "بانتظار التشخيص";

// بيرجع كل المرضى الجدد المخزّنين محليًا
function getNewPatients() {
    try {
        const data = JSON.parse(localStorage.getItem(NEW_PATIENTS_KEY) || "[]");
        return Array.isArray(data) ? data : [];
    } catch (e) {
        console.error("خطأ في قراءة المرضى الجدد:", e);
        return [];
    }
}

function saveNewPatients(list) {
    localStorage.setItem(NEW_PATIENTS_KEY, JSON.stringify(list));
    // بث حدث عشان أي صفحة/تبويب تاني يحدّث نفسه فورًا (نفس نمط باقي الملف)
    window.dispatchEvent(new Event("storage"));
    document.dispatchEvent(new CustomEvent("nabd:patients-updated"));
}

/**
 * بتسجّل مريض جديد من نموذج الاستقبال وبترجع كامل بيانات المريض المخزّن
 * الحقول المطلوبة: name, phone, gender, age
 * رقم الهوية (idNumber) اختياري
 */
function addNewPatient({ name, phone, gender, age, idNumber, registeredBy, registeredById }) {
    const list = getNewPatients();

    const patient = {
        id: Date.now().toString(),
        name: String(name || "").trim(),
        phone: String(phone || "").trim(),
        gender: gender || "",
        age: age ? Number(age) : null,
        idNumber: idNumber ? String(idNumber).trim() : "",
        bloodType: "",
        condition: AWAITING_DIAGNOSIS_STATUS,
        diagnosis: "",
        heartRate: null,
        bloodPressure: "",
        oxygenLevel: null,
        doctorId: "",
        registeredBy: registeredBy || "",
        registeredById: registeredById || "",
        createdAt: new Date().toISOString()
    };

    list.unshift(patient);
    saveNewPatients(list);

    return patient;
}

/**
 * بتدمج قائمة مرضى (عادة جايّة من patients.json) مع المرضى الجدد المخزّنين محليًا
 * المرضى الجدد بيظهروا أول القائمة (الأحدث أولًا)، ومنع أي تكرار بالـ id
 */
function mergeWithNewPatients(basePatients) {
    const base = Array.isArray(basePatients) ? basePatients : [];
    const newOnes = getNewPatients();

    const baseIds = new Set(base.map(p => String(p.id)));
    const extra = newOnes.filter(p => !baseIds.has(String(p.id)));

    return [...extra, ...base];
}

// ============================================
// طبقة "البيانات السريرية" المشتركة (فصيلة الدم + العلامات الحيوية)
// هاي أهم إضافة: بتخلي أي تحديث (من صفحة الممرض/الدكتور بالعلامات الحيوية،
// أو من نموذج الدكتور بفصيلة الدم) يظهر فورًا بكل الجداول (الداشبورد،
// جدول المرضى، صفحة تفاصيل المريض) لأنها كلها بتقرأ من نفس المصدر هون
// ============================================

const VITALS_KEY = "nabd_patientVitals";       // { [patientId]: { heartRate, bloodPressure, oxygenLevel, updatedAt } }
const BLOOD_TYPE_KEY = "nabd_patientBloodTypes"; // { [patientId]: bloodType }

function readObjectFromStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "{}");
        return (data && typeof data === "object" && !Array.isArray(data)) ? data : {};
    } catch (e) {
        console.error(`خطأ في قراءة ${key}:`, e);
        return {};
    }
}

function broadcastPatientsUpdated() {
    window.dispatchEvent(new Event("storage"));
    document.dispatchEvent(new CustomEvent("nabd:patients-updated"));
}

// بيرجع كل العلامات الحيوية المخزّنة محليًا لكل مريض (آخر قراءة لكل مريض)
function getSavedVitals() {
    return readObjectFromStorage(VITALS_KEY);
}

/**
 * بتخزّن آخر علامات حيوية لمريض معيّن (بتنكتب من صفحة العلامات الحيوية
 * سواء دخلها الممرض أو الدكتور) وبتبث حدث تحديث عشان باقي الصفحات تتحدث
 */
function saveVitals(patientId, { heartRate, bloodPressure, oxygenLevel } = {}) {
    if (!patientId) return null;

    const id = String(patientId);
    const all = getSavedVitals();
    const previous = all[id] || {};

    all[id] = {
        heartRate: (heartRate !== undefined && heartRate !== "" && heartRate !== null)
            ? Number(heartRate)
            : (previous.heartRate ?? null),
        bloodPressure: bloodPressure || previous.bloodPressure || "",
        oxygenLevel: (oxygenLevel !== undefined && oxygenLevel !== "" && oxygenLevel !== null)
            ? Number(oxygenLevel)
            : (previous.oxygenLevel ?? null),
        updatedAt: new Date().toISOString()
    };

    localStorage.setItem(VITALS_KEY, JSON.stringify(all));
    broadcastPatientsUpdated();

    return all[id];
}

// بيرجع كل فصائل الدم المخزّنة محليًا (اللي بيدخلها الدكتور)
function getSavedBloodTypes() {
    return readObjectFromStorage(BLOOD_TYPE_KEY);
}

/**
 * بتخزّن فصيلة دم مريض معيّن (بتنكتب من نموذج "تسجيل حالة متابعة" عند الدكتور)
 */
function saveBloodType(patientId, bloodType) {
    if (!patientId || !bloodType) return null;

    const id = String(patientId);
    const all = getSavedBloodTypes();
    all[id] = String(bloodType).trim();

    localStorage.setItem(BLOOD_TYPE_KEY, JSON.stringify(all));
    broadcastPatientsUpdated();

    return all[id];
}

/**
 * بتدمج كل التحديثات السريرية المحفوظة محليًا (فصيلة الدم + آخر علامات حيوية)
 * على كائن مريض واحد. هاي الدالة هي المصدر الموحّد اللي المفروض
 * كل صفحة (الداشبورد، جدول المرضى، تفاصيل المريض، العلامات الحيوية)
 * تستخدمه قبل ما تعرض بيانات المريض، عشان تضمن ترابط البيانات بكل مكان
 */
function applyClinicalUpdates(patient) {
    if (!patient) return patient;

    const id = String(patient.id);
    const vitals = getSavedVitals()[id];
    const savedBloodType = getSavedBloodTypes()[id];

    return {
        ...patient,
        bloodType: savedBloodType || patient.bloodType || patient.blood_type || "",
        heartRate: (vitals && vitals.heartRate !== null && vitals.heartRate !== undefined)
            ? vitals.heartRate
            : (patient.heartRate ?? null),
        bloodPressure: (vitals && vitals.bloodPressure) ? vitals.bloodPressure : (patient.bloodPressure || ""),
        oxygenLevel: (vitals && vitals.oxygenLevel !== null && vitals.oxygenLevel !== undefined)
            ? vitals.oxygenLevel
            : (patient.oxygenLevel ?? null)
    };
}

// نفس الدالة فوق بس على قائمة مرضى كاملة دفعة وحدة
function applyClinicalUpdatesToList(patients) {
    return (Array.isArray(patients) ? patients : []).map(applyClinicalUpdates);
}

// نعرضها عالنطاق العام عشان كل ملفات الـ JS (dashboard.js, patients.js, ...) تقدر تستخدمها
window.PatientsStore = {
    AWAITING_DIAGNOSIS_STATUS,
    getNewPatients,
    addNewPatient,
    mergeWithNewPatients,
    getSavedVitals,
    saveVitals,
    getSavedBloodTypes,
    saveBloodType,
    applyClinicalUpdates,
    applyClinicalUpdatesToList
};
