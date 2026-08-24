//لا نبدأ تشغيل كود الـ Dashboard إلا بعد ما يخلص تحميل الـ HTML.
document.addEventListener("DOMContentLoaded", () => {

    const darkModeToggle = document.getElementById("darkModeToggle");
    const notificationButton = document.getElementById("notificationButton");
    const notificationPanel = document.getElementById("notificationPanel");
    const notificationBadge = document.getElementById("notificationBadge");
    const notificationCount = document.getElementById("notificationCount");
    const notificationList = document.getElementById("notificationList");

    let patients = [];
    let appointments = [];
    let users = [];

    //هون بنعطي أسماء ثابتة لأماكن التخزين في localStorage.
    const PATIENT_UPDATES_KEY = "doctorPatientUpdates"; //يخزن آخر تحديث لحالة المريض.
    const GENERAL_UPDATES_KEY = "patientUpdates"; //يخزن تحديثات عامة مرتبطة بحالة المريض.
    const FOLLOW_UP_HISTORY_KEY = "doctorFollowUpHistory";//يخزن سجل المتابعات السابقة.

    // دور المستخدم الحالي (doctor / nurse / receptionist) اللي خزّناه بصفحة login
    const currentRole = localStorage.getItem("currentUserRole") || "doctor";


    //Dark Mode 
    function setupDarkMode() {
        const savedTheme = localStorage.getItem("theme");
        const isDark = savedTheme === "dark";
        document.documentElement.classList.toggle("dark", isDark);
        updateDarkModeIcon(isDark);

        if (!darkModeToggle) return;

        darkModeToggle.addEventListener("click", () => {
            const dark = document.documentElement.classList.toggle("dark");
            localStorage.setItem("theme", dark ? "dark" : "light");
            updateDarkModeIcon(dark);
        });
    }

    function updateDarkModeIcon(isDark) {
        if (darkModeToggle) {
            darkModeToggle.innerHTML = isDark
                ? '<i class="fa-solid fa-sun"></i>'
                : '<i class="fa-solid fa-moon"></i>';
        }
    }



    //جزئية تحميل البيانات :) 
    //استخدمنا async لأن داخلها عمليات تحتاج انتظار، مثل fetch.
    async function loadData() {
        //استخدمت ال promise all عشان ينتظرهم كلهم بدل ما يحمل واحد واحد 
        try {
            const [patientsResponse, appointmentsResponse, usersResponse] = await Promise.all([
                fetch("../src/data/patients.json"),
                fetch("../src/data/appointments.json"),
                fetch("../src/data/users.json")
            ]);

            //فحص لنجاح طلبات الـ Fetch (Error Handling) لثلاثة ملفات JSON مختلفة
            if (!patientsResponse.ok) throw new Error(`patients.json - ${patientsResponse.status}`);
            if (!appointmentsResponse.ok) throw new Error(`appointments.json - ${appointmentsResponse.status}`);
            if (!usersResponse.ok) throw new Error(`users.json - ${usersResponse.status}`);

            //تحويل الـ Response إلى JavaScript Object/Array.
            patients = await patientsResponse.json();

            if (window.PatientsStore) {
                //خذ المرضى الأصليين من patients.json، وادمج معهم أي مرضى جدد تم إضافتهم من النظام.
                patients = window.PatientsStore.mergeWithNewPatients(patients);
                //الوظيفة: تمر عبر القائمة المدمجة وتُطبق أي تعديلات طارئة أو تحديثات سريرية (مثل: تغيير حالة مريض، تحديث السجل الحيوي، أو التعديل على التشخيص) تم حفظها سابقاً.
                patients = window.PatientsStore.applyClinicalUpdatesToList(patients);
            }

            users = await usersResponse.json();

            //يفحص المتصفح أولاً ما إذا كانت هناك مواعيد مسبقة محفوظة تحت المفتاح
            const savedApps = localStorage.getItem("nabd_appointments");
            
            if (savedApps) {
                try {
                    //إذا وُجدت بيانات: يحاول تحويل النص المخزن إلى مصفوفة/كائن عبر
                    appointments = JSON.parse(savedApps);
                } catch (e) {
                    //كتلة الأمان (try...catch): إذا كانت البيانات المحفوظة محلياً تالفة أو صيغتها خاطئة وتسببت في خطأ (Error) أثناء الـ Parse، يتجاوز الكود الخطأ ويقوم بطلب بيانات المواعيد الأصلية من ملف הـ JSON من السيرفر كخطة بديلة (appointmentsResponse.json()).
                    appointments = await appointmentsResponse.json();
                }
            } else {
                //إذا كانت هذه أول مرة يفتح فيها المستخدم الصفحة، يجلب البيانات الافتراضية مباشرة من السيرفر/الملف.
                appointments = await appointmentsResponse.json();
            }

            //نرجع التعديلات المحفوظة على المرضى.
            loadSavedPatientUpdates();
           // تشغيل 
            initializeDashboard();

        } catch (error) {
            console.error("ERROR LOADING DASHBOARD DATA:", error);
            showDataError(error);
        }
    }


    // وظيفتها استرجاع التعديلات والبيانات المحفوظة للمرضى من ذاكرة المتصفح وتطبيقها على قائمة المرضى الحالية.
    function loadSavedPatientUpdates() {
        try {
            const saved = JSON.parse(localStorage.getItem(PATIENT_UPDATES_KEY) || "[]");

            //للتأكد انه حولها لمصفوفة 
            if (!Array.isArray(saved)) return;


            //تمر على كل تحديث وتبحث عن المريض 
            saved.forEach(update => {
                const patient = patients.find(
                    p => String(p.id) === String(update.patientId)
                );

                if (!patient) return;
                 
                // هون بعمل التعديل واي تعديل بصير متى ما افتح الداشبورد رح الاقيه موجود 
                if (update.condition) patient.condition = update.condition;
                if (update.note !== undefined) patient.followUpNote = update.note;
                if (update.date) patient.lastFollowUp = update.date;
                if (update.diagnosis) patient.diagnosis = update.diagnosis;
            });

        } catch (error) {
            console.error("خطأ في تحميل تعديلات المرضى:", error);
        }
    }


   //وظيفتها إنها ترجع التحديثات الموجودة داخل localStorage تحت المفتاح:
    function getSavedUpdates() {
        try {
            const data = JSON.parse(
                localStorage.getItem(PATIENT_UPDATES_KEY) || "[]"
            );

            return Array.isArray(data) ? data : [];

        } catch {
            return [];
        }
    }

    // برجع اخر التحديثات الحالية للمريض 
    function getFollowUpHistory() {
        try {
            const data = JSON.parse(
                localStorage.getItem(FOLLOW_UP_HISTORY_KEY) || "[]"
            );

            return Array.isArray(data) ? data : [];

        } catch {
            return [];
        }
    }

    //تأخذ حالة المريض، وتحوّلها إلى صيغة إنجليزية موحدة
    function mapConditionToEnglish(condition) {
        if (condition === "حرجة" || condition === "Critical") return "Critical";
        if (condition === "تحتاج إلى متابعة" || condition === "تحتاج متابعة" || condition === "عاجلة" || condition === "Needs Follow-up") return "Needs Follow-up";
        return "Stable";
    }


    //هذا القسم مهم جدًا لأنه هو المسؤول عن حفظ آخر تحديث للمريض
    function savePatientUpdate(patientId, condition, note, diagnosis) {
        try {
            const updates = getSavedUpdates();
            const update = {
                patientId: String(patientId),
                condition,
                note,
                date: new Date().toISOString()
            };

            if (diagnosis) update.diagnosis = diagnosis;

            //هل هذا الـ Update يخص نفس المريض؟
            const index = updates.findIndex(
                item => String(item.patientId) === String(patientId)
            );

            if (index !== -1) {
                // نحافظ على التشخيص المخزّن سابقًا لو ما انبعث تشخيص جديد هالمرة
                if (!update.diagnosis && updates[index].diagnosis) {
                    update.diagnosis = updates[index].diagnosis;
                }
                updates[index] = update;
            } else {
                updates.push(update);
            }

            localStorage.setItem(PATIENT_UPDATES_KEY, JSON.stringify(updates));

            let generalUpdates = {};
            try {
                generalUpdates = JSON.parse(localStorage.getItem(GENERAL_UPDATES_KEY) || "{}");
                if (Array.isArray(generalUpdates)) generalUpdates = {};
            } catch (e) {
                generalUpdates = {};
            }

            generalUpdates[String(patientId)] = mapConditionToEnglish(condition);
            localStorage.setItem(GENERAL_UPDATES_KEY, JSON.stringify(generalUpdates));

            window.dispatchEvent(new Event("storage"));

            return update;

        } catch (error) {
            console.error("خطأ في حفظ تحديث المريض:", error);
            return null;
        }
    }

    function saveFollowUpHistory(patient, condition, note) {
        try {
            const history = getFollowUpHistory();

            history.unshift({
                id: Date.now().toString(),
                patientId: String(patient.id),
                patientName: patient.name,
                condition,
                note,
                date: new Date().toISOString()
            });

            localStorage.setItem(
                FOLLOW_UP_HISTORY_KEY,
                JSON.stringify(history.slice(0, 50))
            );

            return true;

        } catch (error) {
            console.error("خطأ في حفظ سجل المتابعة:", error);
            return false;
        }
    }

    function initializeDashboard() {
        updateStatistics();
        populatePatientSelect();
        renderFollowUpRecords();
        renderLatestPatients();
        renderCriticalPatients();
        renderFollowUpPatients();
        renderUpcomingAppointments();
        renderVitalSigns();

        setupFollowUpForm();
        setupNewPatientForm();

        applyRoleView();
    }

    // مرضى محتاجين فحص حيوي = حرجين + محتاجين متابعة سوا (نفس منطق داشبورد الممرضة بالمرجع)
    function renderVitalCheckList() {
        const container = document.getElementById("criticalPatientsList");
        if (!container) return;

        const needsCheck = patients.filter(p => isCritical(p.condition) || isFollowUp(p.condition));
        container.innerHTML = "";

        if (!needsCheck.length) {
            container.innerHTML = `<div class="flex min-h-[160px] items-center justify-center text-xs text-slate-400">لا يوجد مرضى بحاجة لفحص حيوي حاليًا</div>`;
            return;
        }

        needsCheck.forEach(patient => {
            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 py-3";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400">
                        <i class="fa-solid fa-heart-circle-exclamation"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patient.name)}</p>
                        <p class="mt-1 text-[11px] text-slate-400">${escapeHTML(patient.diagnosis)}</p>
                    </div>
                </div>
                <span class="${getConditionClass(patient.condition)}">${translateCondition(patient.condition)}</span>
            `;
            container.appendChild(element);
        });
    }

    // بتضبط شكل الداشبورد حسب دور المستخدم الحالي (doctor / nurse / receptionist)
    function applyRoleView() {
        const statCardStable = document.getElementById("statCardStable");
        const latestPatientsCard = document.getElementById("latestPatientsCard");
        const criticalPatientsCard = document.getElementById("criticalPatientsCard");
        const followUpPatientsCard = document.getElementById("followUpPatientsCard");
        const latestCriticalSection = document.getElementById("latestCriticalSection");
        const followUpAppointmentsSection = document.getElementById("followUpAppointmentsSection");
        const criticalCardTitle = document.getElementById("criticalCardTitle");
        const criticalCardSubtitle = document.getElementById("criticalCardSubtitle");
        const statLabelStable = document.getElementById("statLabelStable");
        const statIconStable = document.getElementById("statIconStable");
        const stablePatientsCount = document.getElementById("stablePatientsCount");
        const statLabelCritical = document.getElementById("statLabelCritical");
        const statIconCritical = document.getElementById("statIconCritical");
        const criticalPatientsCount = document.getElementById("criticalPatientsCount");
        const statLabelFollowUp = document.getElementById("statLabelFollowUp");
        const statIconFollowUp = document.getElementById("statIconFollowUp");
        const followUpPatientsCount = document.getElementById("followUpPatientsCount");
        const statLabelAppointments = document.getElementById("statLabelAppointments");
        const statIconAppointments = document.getElementById("statIconAppointments");
        const upcomingAppointmentsCount = document.getElementById("upcomingAppointmentsCount");
        const appointmentsCardTitle = document.getElementById("appointmentsCardTitle");
        const appointmentsCardSubtitle = document.getElementById("appointmentsCardSubtitle");
        const latestPatientsSubtitle = document.getElementById("latestPatientsSubtitle");
        const vitalSignsSection = document.getElementById("vitalSignsSection");
        const followUpFormSection = document.getElementById("followUpFormSection");
        const newPatientFormSection = document.getElementById("newPatientFormSection");

        // نموذج "تسجيل حالة متابعة" للدكتور/الممرضة بس، ونموذج "تسجيل مريض جديد" للاستقبال بس
        if (followUpFormSection) followUpFormSection.classList.toggle("hidden", currentRole === "receptionist");
        if (newPatientFormSection) newPatientFormSection.classList.toggle("hidden", currentRole !== "receptionist");

        if (currentRole === "receptionist") {
            // كرت "مرضى مستقرون" → "مواعيد اليوم"
            if (statLabelStable) statLabelStable.textContent = "مواعيد اليوم";
            if (statIconStable) {
                statIconStable.classList.remove("fa-shield-heart", "fa-heart-pulse");
                statIconStable.classList.add("fa-calendar-day");
            }
            const today = new Date().toISOString().slice(0, 10);
            const todayCount = appointments.filter(a => a.date === today).length;
            if (stablePatientsCount) stablePatientsCount.textContent = todayCount;

            // كرت "مرضى حرجون" → "مواعيد قادمة"
            if (statLabelCritical) statLabelCritical.textContent = "مواعيد قادمة";
            if (statIconCritical) {
                statIconCritical.classList.remove("fa-triangle-exclamation");
                statIconCritical.classList.add("fa-calendar-clock");
            }
            const upcomingCount = appointments.filter(a => ["مجدول", "عاجل", "Scheduled", "Urgent"].includes(a.status)).length;
            if (criticalPatientsCount) criticalPatientsCount.textContent = upcomingCount;

            // كرت "يحتاجون متابعة" → "أحدث المرضى"
            if (statLabelFollowUp) statLabelFollowUp.textContent = "أحدث المرضى";
            if (statIconFollowUp) {
                statIconFollowUp.classList.remove("fa-user-clock");
                statIconFollowUp.classList.add("fa-user-plus");
            }
            if (followUpPatientsCount) followUpPatientsCount.textContent = Math.min(patients.length, 5);

            // كرت "مواعيد قادمة" → "مواعيد مجدولة"
            if (statLabelAppointments) statLabelAppointments.textContent = "مواعيد مجدولة";
            if (statIconAppointments) {
                statIconAppointments.classList.remove("fa-calendar-days");
                statIconAppointments.classList.add("fa-clipboard-list");
            }
            const scheduledCount = appointments.filter(a => ["مجدول", "Scheduled"].includes(a.status)).length;
            if (upcomingAppointmentsCount) upcomingAppointmentsCount.textContent = scheduledCount;

            // إخفاء "الحالات الحرجة" وخلي بس "أحدث المرضى" (بدون حالة المريض — تسجيل أساسي بس)
            if (criticalPatientsCard) criticalPatientsCard.classList.add("hidden");
            if (latestCriticalSection) {
                latestCriticalSection.classList.remove("xl:grid-cols-2");
                latestCriticalSection.classList.add("xl:grid-cols-1");
            }
            if (latestPatientsSubtitle) latestPatientsSubtitle.textContent = "معلومات التسجيل الأساسية فقط";
            renderLatestPatients(false);

            // إخفاء "مرضى يحتاجون متابعة" وخلي بس "المواعيد المجدولة"
            if (followUpPatientsCard) followUpPatientsCard.classList.add("hidden");
            if (followUpAppointmentsSection) {
                followUpAppointmentsSection.classList.remove("xl:grid-cols-2");
                followUpAppointmentsSection.classList.add("xl:grid-cols-1");
            }
            if (appointmentsCardTitle) appointmentsCardTitle.textContent = "المواعيد المجدولة";
            if (appointmentsCardSubtitle) appointmentsCardSubtitle.textContent = "مواعيد مرتبطة بسجلات المرضى";
            renderScheduledAppointments();

            // الاستقبال ما بيحتاج يشوف العلامات الحيوية إطلاقًا
            if (vitalSignsSection) vitalSignsSection.classList.add("hidden");

            return;
        }

        if (currentRole === "nurse") {
            // إخفاء كرت "مرضى مستقرون" وتحويله لكرت "آخر القراءات الحيوية"
            if (statLabelStable) statLabelStable.textContent = "آخر القراءات الحيوية";
            if (statIconStable) {
                statIconStable.classList.remove("fa-shield-heart");
                statIconStable.classList.add("fa-heart-pulse");
            }
            if (stablePatientsCount) stablePatientsCount.textContent = patients.length;

            // إخفاء "أحدث المرضى" لأنه قرار إداري مش شغل الممرضة
            if (latestPatientsCard) latestPatientsCard.classList.add("hidden");
            if (latestCriticalSection) {
                latestCriticalSection.classList.remove("xl:grid-cols-2");
                latestCriticalSection.classList.add("xl:grid-cols-1");
            }

            // دمج "الحالات الحرجة" و"يحتاجون متابعة" بقسم واحد اسمه "مرضى يحتاجون فحصًا حيويًا"
            if (criticalCardTitle) criticalCardTitle.textContent = "مرضى يحتاجون فحصًا حيويًا";
            if (criticalCardSubtitle) criticalCardSubtitle.textContent = "الحالات الحرجة وحالات المتابعة";
            renderVitalCheckList();

            if (appointmentsCardTitle) appointmentsCardTitle.textContent = "المواعيد القادمة";
            if (appointmentsCardSubtitle) appointmentsCardSubtitle.textContent = "مواعيد تحتاج تجهيزًا";

            renderUpcomingAppointments();

            if (followUpPatientsCard) followUpPatientsCard.classList.add("hidden");

            // خلي كرت "مرضى يحتاجون فحصًا حيويًا" وكرت "المواعيد القادمة" جنب بعض
            const appointmentsCard = document.getElementById("appointmentsCard");
            if (latestCriticalSection && appointmentsCard) {
                latestCriticalSection.classList.remove("xl:grid-cols-1");
                latestCriticalSection.classList.add("xl:grid-cols-2");
                latestCriticalSection.appendChild(appointmentsCard);
            }
            if (followUpAppointmentsSection) followUpAppointmentsSection.classList.add("hidden");


            return;
        }

        // أي دور تاني (دكتور حاليًا) بيشوف الشكل الافتراضي الكامل
        if (statCardStable) statCardStable.classList.remove("hidden");
        if (statLabelStable) statLabelStable.textContent = "مرضى مستقرون";
        if (statIconStable) {
            statIconStable.classList.remove("fa-heart-pulse", "fa-calendar-day");
            statIconStable.classList.add("fa-shield-heart");
        }
        if (statLabelCritical) statLabelCritical.textContent = "مرضى حرجون";
        if (statIconCritical) {
            statIconCritical.classList.remove("fa-calendar-clock");
            statIconCritical.classList.add("fa-triangle-exclamation");
        }
        if (statLabelFollowUp) statLabelFollowUp.textContent = "يحتاجون متابعة";
        if (statIconFollowUp) {
            statIconFollowUp.classList.remove("fa-user-plus");
            statIconFollowUp.classList.add("fa-user-clock");
        }
        if (statLabelAppointments) statLabelAppointments.textContent = "مواعيد قادمة";
        if (statIconAppointments) {
            statIconAppointments.classList.remove("fa-clipboard-list");
            statIconAppointments.classList.add("fa-calendar-days");
        }
        if (latestPatientsCard) latestPatientsCard.classList.remove("hidden");
        if (criticalPatientsCard) criticalPatientsCard.classList.remove("hidden");
        if (vitalSignsSection) vitalSignsSection.classList.remove("hidden");
        if (latestPatientsSubtitle) latestPatientsSubtitle.textContent = "آخر السجلات المسجلة";
        if (latestCriticalSection) {
            latestCriticalSection.classList.remove("xl:grid-cols-1");
            latestCriticalSection.classList.add("xl:grid-cols-2");
        }
        if (criticalCardTitle) criticalCardTitle.textContent = "الحالات الحرجة";
        if (criticalCardSubtitle) criticalCardSubtitle.textContent = "مرضى يحتاجون اهتمامًا سريعًا";
        renderLatestPatients(true);
        renderCriticalPatients();

        if (appointmentsCardTitle) appointmentsCardTitle.textContent = "المواعيد القادمة";
        if (appointmentsCardSubtitle) appointmentsCardSubtitle.textContent = "أقرب المواعيد المسجلة";
        renderUpcomingAppointments();

        if (followUpPatientsCard) followUpPatientsCard.classList.remove("hidden");
        if (followUpAppointmentsSection) {
            followUpAppointmentsSection.classList.remove("xl:grid-cols-1");
            followUpAppointmentsSection.classList.add("xl:grid-cols-2");
        }
    }

    // ملاحظة: نظام الإشعارات (فتح/إغلاق اللوحة، عرض العداد والقائمة الحقيقية)
    // بقى مسؤول عنه ملف notifications.js المركزي (NotificationsApp) اللي مربوط
    // بنفس عناصر notificationButton / notificationPanel / notificationBadge...
    // مش لازم نكرر أو نصفّر هالعناصر هون.

    function updateStatistics() {
        const total = patients.length;
        const stable = patients.filter(p => isStable(p.condition)).length;
        const critical = patients.filter(p => isCritical(p.condition)).length;
        const followUp = patients.filter(p => isFollowUp(p.condition)).length;
        const upcoming = appointments.filter(a => ["مجدول", "عاجل", "Scheduled", "Urgent"].includes(a.status)).length;

        const elements = {
            totalPatientsCount: total,
            stablePatientsCount: stable,
            criticalPatientsCount: critical,
            followUpPatientsCount: followUp,
            upcomingAppointmentsCount: upcoming
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });
    }

    function renderFollowUpRecords() {
        const container = document.getElementById("followUpRecords");
        if (!container) return;

        const history = getFollowUpHistory();
        container.innerHTML = "";

        if (!history.length) {
            container.innerHTML = `
                <div class="flex min-h-[100px] items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400 dark:border-slate-700">
                    لا توجد حالات متابعة مسجلة بعد
                </div>
            `;
            return;
        }

        history.slice(0, 10).forEach(record => {
            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getHistoryIconBackground(record.condition)} ${getHistoryIconColor(record.condition)}">
                        <i class="fa-solid ${getHistoryIcon(record.condition)}"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(record.patientName)}</p>
                        <p class="mt-1 truncate text-[11px] text-slate-400">${escapeHTML(record.note)}</p>
                    </div>
                </div>
                <div class="shrink-0 text-left">
                    <span class="${getConditionClass(record.condition)}">${translateCondition(record.condition)}</span>
                    <p class="mt-1 text-[9px] text-slate-400">${formatDateTime(record.date)}</p>
                </div>
            `;
            container.appendChild(element);
        });
    }

    function renderLatestPatients(showCondition = true) {
        const container = document.getElementById("latestPatientsList");
        if (!container) return;

        const updates = getSavedUpdates();
        const updateMap = new Map(updates.map(item => [String(item.patientId), item.date]));

        const latest = [...patients]
            .sort((a, b) => {
                const dateA = updateMap.get(String(a.id)) || "";
                const dateB = updateMap.get(String(b.id)) || "";
                if (dateA && dateB) return dateB.localeCompare(dateA);
                if (dateA) return -1;
                if (dateB) return 1;
                return Number(b.id) - Number(a.id);
            })
            .slice(0, 5);

        container.innerHTML = "";
        latest.forEach(patient => {
            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 py-3";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400">
                        <i class="fa-solid fa-user"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patient.name)}</p>
                        <p class="mt-1 text-[11px] text-slate-400">${escapeHTML(patient.diagnosis)}</p>
                    </div>
                </div>
                ${showCondition ? `<span class="${getConditionClass(patient.condition)}">${translateCondition(patient.condition)}</span>` : ""}
            `;
            container.appendChild(element);
        });
    }

    // نفس منطق "المواعيد القادمة" بس بس الحالة "مجدول" (شغل الاستقبال بترتيب المواعيد)
    function renderScheduledAppointments() {
        const container = document.getElementById("upcomingAppointmentsList");
        if (!container) return;

        const scheduled = appointments
            .filter(a => ["مجدول", "Scheduled"].includes(a.status))
            .sort((a, b) => {
                const dateA = (a.date || "") + " " + (a.time || "");
                const dateB = (b.date || "") + " " + (b.time || "");
                return dateA.localeCompare(dateB);
            })
            .slice(0, 8);

        container.innerHTML = "";

        if (!scheduled.length) {
            container.innerHTML = `<div class="flex min-h-[160px] items-center justify-center text-xs text-slate-400">لا توجد مواعيد مجدولة حاليًا</div>`;
            return;
        }

        scheduled.forEach(appointment => {
            const patient = patients.find(p => String(p.id) === String(appointment.patientId));
            const patientName = patient ? patient.name : (appointment.patientName || appointment.patient || "مريض");

            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 py-3";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                        <i class="fa-solid fa-clipboard-list"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patientName)}</p>
                        <p class="mt-1 truncate text-[11px] text-slate-400">${escapeHTML(appointment.reason || appointment.notes || "موعد طبي")}</p>
                    </div>
                </div>
                <div class="shrink-0 text-left">
                    <p class="text-xs font-bold text-slate-700 dark:text-slate-200">${appointment.time || "--:--"}</p>
                    <p class="mt-1 text-[10px] text-slate-400">${formatDate(appointment.date)}</p>
                </div>
            `;
            container.appendChild(element);
        });
    }

    function renderCriticalPatients() {
        const container = document.getElementById("criticalPatientsList");
        if (!container) return;

        const critical = patients.filter(p => isCritical(p.condition));
        container.innerHTML = "";

        if (!critical.length) {
            container.innerHTML = `<div class="flex min-h-[160px] items-center justify-center text-xs text-slate-400">لا توجد حالات حرجة حاليًا</div>`;
            return;
        }

        critical.forEach(patient => {
            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 py-3";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400">
                        <i class="fa-solid fa-heart-circle-exclamation"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patient.name)}</p>
                        <p class="mt-1 text-[11px] text-slate-400">${escapeHTML(patient.diagnosis)}</p>
                    </div>
                </div>
                <div class="text-left">
                    <p class="text-xs font-bold text-red-500">${patient.heartRate} BPM</p>
                    <p class="mt-1 text-[10px] text-slate-400">${patient.oxygenLevel}% O₂</p>
                </div>
            `;
            container.appendChild(element);
        });
    }

    function renderFollowUpPatients() {
        const container = document.getElementById("followUpPatientsList");
        if (!container) return;

        const followUp = patients.filter(p => isFollowUp(p.condition));
        container.innerHTML = "";

        if (!followUp.length) {
            container.innerHTML = `<div class="flex min-h-[160px] items-center justify-center text-xs text-slate-400">لا توجد حالات تحتاج متابعة حاليًا</div>`;
            return;
        }

        followUp.forEach(patient => {
            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 py-3";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                        <i class="fa-solid fa-user-clock"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patient.name)}</p>
                        <p class="mt-1 text-[11px] text-slate-400">${escapeHTML(patient.diagnosis)}</p>
                    </div>
                </div>
                <span class="${getConditionClass(patient.condition)}">${translateCondition(patient.condition)}</span>
            `;
            container.appendChild(element);
        });
    }

    function renderUpcomingAppointments() {
        const container = document.getElementById("upcomingAppointmentsList");
        if (!container) return;

        const upcoming = appointments
            .filter(a => !a.status || ["مجدول", "عاجل", "Scheduled", "Urgent", "مؤكد", "Confirmed"].includes(a.status))
            .sort((a, b) => {
                const dateA = a.date || "";
                const dateB = b.date || "";
                return dateB.localeCompare(dateA);
            })
            .slice(0, 5);

        container.innerHTML = "";

        if (!upcoming.length) {
            container.innerHTML = `<div class="flex min-h-[160px] items-center justify-center text-xs text-slate-400">لا توجد مواعيد قادمة</div>`;
            return;
        }

        upcoming.forEach(appointment => {
            const patient = patients.find(p => String(p.id) === String(appointment.patientId));
            const patientName = patient ? patient.name : (appointment.patientName || appointment.patient || "مريض");
            const urgent = ["عاجل", "Urgent"].includes(appointment.status) || appointment.type === "طوارئ";

            const element = document.createElement("div");
            element.className = "flex items-center justify-between gap-4 py-3";
            element.innerHTML = `
                <div class="flex min-w-0 items-center gap-3">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${urgent ? "bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400" : "bg-sky-50 text-sky-600 dark:bg-sky-950/30 dark:text-sky-400"}">
                        <i class="fa-regular fa-calendar-check"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="truncate text-sm font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patientName)}</p>
                        <p class="mt-1 truncate text-[11px] text-slate-400">${escapeHTML(appointment.reason || appointment.notes || "موعد طبي")}</p>
                    </div>
                </div>
                <div class="shrink-0 text-left">
                    <p class="text-xs font-bold text-slate-700 dark:text-slate-200">${appointment.time || "--:--"}</p>
                    <p class="mt-1 text-[10px] text-slate-400">${formatDate(appointment.date)}</p>
                </div>
            `;
            container.appendChild(element);
        });
    }

    function renderVitalSigns() {
        const tbody = document.getElementById("vitalSignsTableBody");
        if (!tbody) return;

        tbody.innerHTML = "";

        patients.forEach(patient => {
            const status = getVitalStatus(patient);
            const row = document.createElement("tr");

            row.className = "border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40";
            row.innerHTML = `
                <td class="px-4 py-4">
                    <div class="flex items-center gap-3">
                        <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400">
                            <i class="fa-solid fa-user"></i>
                        </div>
                        <div>
                            <p class="text-xs font-bold text-slate-800 dark:text-slate-200">${escapeHTML(patient.name)}</p>
                            <p class="mt-1 text-[10px] text-slate-400">${escapeHTML(patient.diagnosis)}</p>
                        </div>
                    </div>
                </td>
                <td class="px-4 py-4 text-xs font-bold text-slate-700 dark:text-white">${patient.heartRate ? `${patient.heartRate} BPM` : "--"}</td>
                <td class="px-4 py-4 text-xs font-bold text-slate-700 dark:text-white">${patient.bloodPressure ? escapeHTML(patient.bloodPressure) : "--"}</td>
                <td class="px-4 py-4 text-xs font-bold text-slate-700 dark:text-white">${patient.oxygenLevel ? `${patient.oxygenLevel}%` : "--"}</td>
                <td class="px-4 py-4"><span class="${status.class}">${status.text}</span></td>
            `;
            tbody.appendChild(row);
        });
    }

    // الاعتماد المباشر على حالة المريض المسجلة في الـ State
    function getVitalStatus(patient) {
        if (isCritical(patient.condition)) {
            return { text: "حرجة", class: "rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-500 dark:bg-red-950/30 dark:text-red-400" };
        }
        if (isFollowUp(patient.condition)) {
            return { text: "تحتاج متابعة", class: "rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-600 dark:bg-amber-950/30 dark:text-amber-400" };
        }
        if (isAwaitingDiagnosis(patient.condition)) {
            return { text: "بانتظار التشخيص", class: "rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-600 dark:bg-sky-950/30 dark:text-sky-400" };
        }
        return { text: "مستقرة", class: "rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600 dark:bg-green-950/30 dark:text-green-400" };
    }

    function populatePatientSelect() {
        const patientSelect = document.getElementById("patientSelect");
        const conditionSelect = document.getElementById("conditionSelect");

        if (!patientSelect || !conditionSelect) return;

        patientSelect.innerHTML = '<option value="" selected disabled>اختر المريض</option>';

        patients.forEach(patient => {
            const option = document.createElement("option");
            option.value = patient.id;
            option.textContent = patient.name;
            patientSelect.appendChild(option);
        });

        conditionSelect.innerHTML = `
            <option value="" selected disabled>اختر الحالة</option>
            <option value="مستقرة">مستقرة</option>
            <option value="تحتاج إلى متابعة">تحتاج إلى متابعة</option>
            <option value="حرجة">حرجة</option>
        `;

        patientSelect.addEventListener("change", () => {
            const patient = patients.find(p => String(p.id) === String(patientSelect.value));
            const noteInput = document.getElementById("followUpNote");
            const bloodTypeSelect = document.getElementById("bloodTypeSelect");
            const bloodTypeField = document.getElementById("bloodTypeField");

            if (patient && noteInput) {
                noteInput.placeholder = `أدخل ملاحظة متابعة للمريض ${patient.name}`;
            }

            // لو المريض عنده فصيلة دم مسجّلة مسبقًا، منختارها تلقائيًا بالقائمة
            if (bloodTypeSelect) {
                bloodTypeSelect.value = (patient && patient.bloodType) ? patient.bloodType : "";
            }

            // حقل فصيلة الدم بيظهر بس لو المريض جديد (لسا بانتظار التشخيص وما إلها فصيلة دم مسجّلة)
            // أما المرضى القدامى/المخزّنين اللي حالتهم معروفة أصلًا، ما بيظهر الحقل عندهم
            if (bloodTypeField) {
                const isNewPatient = patient && isAwaitingDiagnosis(patient.condition) && !patient.bloodType;
                bloodTypeField.classList.toggle("hidden", !isNewPatient);
            }

            // حقل المرض / سبب الحالة بيظهر للمريض الجديد اللي لسا ما إله تشخيص مسجّل
            const diagnosisField = document.getElementById("diagnosisField");
            const diagnosisInput = document.getElementById("diagnosisInput");
            if (diagnosisField) {
                const needsDiagnosis = patient && (isAwaitingDiagnosis(patient.condition) || !patient.diagnosis);
                diagnosisField.classList.toggle("hidden", !needsDiagnosis);
            }
            if (diagnosisInput) {
                diagnosisInput.value = (patient && patient.diagnosis) ? patient.diagnosis : "";
            }
        });
    }

    function setupFollowUpForm() {
        const patientSelect = document.getElementById("patientSelect");
        const conditionSelect = document.getElementById("conditionSelect");
        const bloodTypeSelect = document.getElementById("bloodTypeSelect");
        const noteInput = document.getElementById("followUpNote");
        const saveButton = document.getElementById("saveFollowUp");

        if (!patientSelect || !conditionSelect || !noteInput || !saveButton) return;

        if (saveButton.dataset.listenerAttached === "true") return;
        saveButton.dataset.listenerAttached = "true";

        saveButton.addEventListener("click", event => {
            event.preventDefault();

            const patientId = patientSelect.value;
            const condition = conditionSelect.value;
            const bloodType = bloodTypeSelect ? bloodTypeSelect.value : "";
            const note = noteInput.value.trim();

            if (!patientId || !condition || !note) {
                showAlert("يرجى ملء جميع الحقول المطلوبة.", "warning");
                return;
            }

            const patient = patients.find(p => String(p.id) === String(patientId));
            if (!patient) return;

            // حفظ فصيلة الدم (لو الدكتور اختارها) بالمصدر الموحّد عشان تظهر
            // فورًا بجدول المرضى وصفحة تفاصيل المريض
            if (bloodType && window.PatientsStore) {
                window.PatientsStore.saveBloodType(patient.id, bloodType);
                patient.bloodType = bloodType;
            }

            // لو المريض كان بانتظار التشخيص، أول متابعة من الطبيب هي تشخيصه
            const diagnosisInput = document.getElementById("diagnosisInput");
            const typedDiagnosis = diagnosisInput ? diagnosisInput.value.trim() : "";

            const wasAwaitingDiagnosis = isAwaitingDiagnosis(patient.condition) || !patient.diagnosis;
            let diagnosisToSave = patient.diagnosis;

            if (typedDiagnosis) {
                // الطبيب أدخل المرض / سبب الحالة يدويًا
                diagnosisToSave = typedDiagnosis;
                patient.diagnosis = typedDiagnosis;
            } else if (wasAwaitingDiagnosis) {
                diagnosisToSave = note;
                patient.diagnosis = note;
            }

            patient.condition = condition;
            patient.followUpNote = note;
            patient.lastFollowUp = new Date().toISOString();

            savePatientUpdate(patient.id, condition, note, (typedDiagnosis || wasAwaitingDiagnosis) ? diagnosisToSave : undefined);
            saveFollowUpHistory(patient, condition, note);

            // إرسال إشعار للطرف/الأطراف المعنية حسب دور المستخدم الحالي
            // (دكتور -> الممرضة، ممرضة -> الدكتور، استقبال -> الدكتور والممرضة)
            if (window.NotificationsApp) {
                const senderRole = (window.currentUser && window.currentUser.role) || currentRole;
                const senderName = (window.currentUser && window.currentUser.name) ||
                    (senderRole === "doctor" ? "الطبيب" : senderRole === "nurse" ? "الممرضة" : "موظف الاستقبال");

                if (senderRole) {
                    window.NotificationsApp.addNotification({
                        title: "تحديث متابعة مريض",
                        message: `${senderName} حدّث/ت حالة المريض ${patient.name} إلى "${condition}"`,
                        icon: "fa-solid fa-notes-medical",
                        type: "followup",
                        link: "./dashboard.html",
                        createdByRole: senderRole,
                        createdByName: senderName
                    });
                }
            }

            updateStatistics();
            renderFollowUpRecords();
            renderLatestPatients();
            renderCriticalPatients();
            renderFollowUpPatients();
            renderUpcomingAppointments();
            renderVitalSigns();
            applyRoleView();

            patientSelect.value = "";
            conditionSelect.value = "";
            if (bloodTypeSelect) bloodTypeSelect.value = "";
            const bloodTypeField = document.getElementById("bloodTypeField");
            if (bloodTypeField) bloodTypeField.classList.add("hidden");
            if (diagnosisInput) diagnosisInput.value = "";
            const diagnosisFieldReset = document.getElementById("diagnosisField");
            if (diagnosisFieldReset) diagnosisFieldReset.classList.add("hidden");
            noteInput.value = "";

            showAlert(`تم حفظ حالة ${patient.name} بنجاح.`, "success");
        });
    }

    function setupNewPatientForm() {
        const nameInput = document.getElementById("newPatientName");
        const phoneInput = document.getElementById("newPatientPhone");
        const genderSelect = document.getElementById("newPatientGender");
        const ageInput = document.getElementById("newPatientAge");
        const idNumberInput = document.getElementById("newPatientIdNumber");
        const saveButton = document.getElementById("saveNewPatient");

        if (!nameInput || !phoneInput || !genderSelect || !ageInput || !saveButton) return;

        if (saveButton.dataset.listenerAttached === "true") return;
        saveButton.dataset.listenerAttached = "true";

        saveButton.addEventListener("click", event => {
            event.preventDefault();

            if (!window.PatientsStore) {
                showAlert("تعذر تسجيل المريض، حاول تحديث الصفحة.", "error");
                return;
            }

            const name = nameInput.value.trim();
            const phone = phoneInput.value.trim();
            const gender = genderSelect.value;
            const age = ageInput.value.trim();
            const idNumber = idNumberInput ? idNumberInput.value.trim() : "";

            if (!name || !phone || !gender || !age) {
                showAlert("يرجى ملء جميع الحقول المطلوبة.", "warning");
                return;
            }

            const senderRole = (window.currentUser && window.currentUser.role) || currentRole;
            const senderName = (window.currentUser && window.currentUser.name) ||
                (senderRole === "doctor" ? "الطبيب" : senderRole === "nurse" ? "الممرضة" : "موظف الاستقبال");

            const patient = window.PatientsStore.addNewPatient({
                name,
                phone,
                gender,
                age,
                idNumber,
                registeredBy: senderName,
                registeredById: (window.currentUser && window.currentUser.id) || ""
            });

            // إضافة المريض الجديد فورًا لقائمة المرضى المحمّلة بالذاكرة
            patients.unshift(patient);

            // إرسال إشعار لباقي الفريق (الدكتور والممرضة) بتسجيل مريض جديد
            if (window.NotificationsApp && senderRole) {
                window.NotificationsApp.addNotification({
                    title: "تسجيل مريض جديد",
                    message: `${senderName} سجّل/ت مريضًا جديدًا: ${patient.name} (بانتظار التشخيص)`,
                    icon: "fa-solid fa-user-plus",
                    type: "new-patient",
                    link: "./patients.html",
                    createdByRole: senderRole,
                    createdByName: senderName
                });
            }

            updateStatistics();
            populatePatientSelect();
            renderFollowUpRecords();
            renderLatestPatients();
            renderCriticalPatients();
            renderFollowUpPatients();
            renderUpcomingAppointments();
            renderVitalSigns();
            applyRoleView();

            nameInput.value = "";
            phoneInput.value = "";
            genderSelect.value = "";
            ageInput.value = "";
            if (idNumberInput) idNumberInput.value = "";

            showAlert(`تم تسجيل المريض ${patient.name} بنجاح، وحالته الآن بانتظار التشخيص.`, "success");
        });
    }

    function isCritical(condition) { return condition === "حرجة" || condition === "Critical"; }
    function isFollowUp(condition) { return condition === "تحتاج إلى متابعة" || condition === "تحتاج متابعة" || condition === "عاجلة" || condition === "Needs Follow-up"; }
    function isStable(condition) { return condition === "مستقرة" || condition === "Stable"; }
    function isAwaitingDiagnosis(condition) { return condition === "بانتظار التشخيص" || condition === "Awaiting Diagnosis"; }

    function translateCondition(condition) {
        if (isCritical(condition)) return "حرجة";
        if (isFollowUp(condition)) return "تحتاج متابعة";
        if (isAwaitingDiagnosis(condition)) return "بانتظار التشخيص";
        return "مستقرة";
    }

    function getConditionClass(condition) {
        if (isCritical(condition)) return "rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-500 dark:bg-red-950/30 dark:text-red-400";
        if (isFollowUp(condition)) return "rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-600 dark:bg-amber-950/30 dark:text-amber-400";
        if (isAwaitingDiagnosis(condition)) return "rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-600 dark:bg-sky-950/30 dark:text-sky-400";
        return "rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600 dark:bg-green-950/30 dark:text-green-400";
    }

    function getHistoryIcon(condition) {
        if (isCritical(condition)) return "fa-triangle-exclamation";
        if (isFollowUp(condition)) return "fa-user-clock";
        if (isAwaitingDiagnosis(condition)) return "fa-user-doctor";
        return "fa-circle-check";
    }

    function getHistoryIconBackground(condition) {
        if (isCritical(condition)) return "bg-red-50 dark:bg-red-950/30";
        if (isFollowUp(condition)) return "bg-amber-50 dark:bg-amber-950/30";
        if (isAwaitingDiagnosis(condition)) return "bg-sky-50 dark:bg-sky-950/30";
        return "bg-green-50 dark:bg-green-950/30";
    }

    function getHistoryIconColor(condition) {
        if (isCritical(condition)) return "text-red-500 dark:text-red-400";
        if (isFollowUp(condition)) return "text-amber-600 dark:text-amber-400";
        if (isAwaitingDiagnosis(condition)) return "text-sky-600 dark:text-sky-400";
        return "text-green-600 dark:text-green-400";
    }

    function formatDate(date) {
        if (!date) return "";
        const parts = date.split("-");
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : date;
    }

    function formatDateTime(date) {
        if (!date) return "";
        const d = new Date(date);
        return isNaN(d.getTime()) ? "" : d.toLocaleDateString("ar-EG") + " " + d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
    }

    function escapeHTML(value) {
        if (!value) return "";
        return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function showAlert(message, type = "success") {
        if (typeof Swal !== "undefined") {
            Swal.fire({ icon: type, title: type === "success" ? "تم الحفظ" : "تنبيه", text: message, confirmButtonColor: "#16a34a" });
        } else {
            alert(message);
        }
    }

    function showDataError(error) {
        console.error("Error:", error);
    }

    window.addEventListener("storage", (e) => {
        if (e.key === "nabd_appointments") {
            try {
                appointments = JSON.parse(e.newValue || "[]");
                renderUpcomingAppointments();
                updateStatistics();
            } catch (err) {}
        }
    });

    setupDarkMode();
    loadData();
});

    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');

    if (menuToggle && sidebar && sidebarOverlay) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.remove('hidden');
            sidebar.classList.add('flex', 'flex-col');
            sidebarOverlay.classList.remove('hidden');
        });

        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.add('hidden');
            sidebar.classList.remove('flex', 'flex-col');
            sidebarOverlay.classList.add('hidden');
        });
    }