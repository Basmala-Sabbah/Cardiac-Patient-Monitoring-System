// ============================================
// roles.js
// الملف المركزي لإدارة أدوار المستخدمين (دكتور / ممرضة / استقبال)
// حطي هاد الملف بمسار: src/js/roles.js
// ============================================

// 1) ترجمة الدور من الإنجليزي (المخزّن بالنظام) للعربي (يظهر للمستخدم)
const roleLabels = {
    doctor: "الطبيب",
    nurse: "الممرضة",
    receptionist: "موظف الاستقبال"
};

// عنوان كل دور بالداشبورد تحديدًا (ممكن تختلف عن roleLabels لو حبيتي)
const dashboardTitles = {
    doctor: "لوحة تحكم الطبيب",
    nurse: "لوحة تحكم الممرضة",
    receptionist: "لوحة تحكم الاستقبال"
};

// صور الطاقم حسب الدور (نفس صور قسم فريق العمل بالصفحة الرئيسية)
const roleAvatars = {
    doctor: "../assets/images/team-doctor.jpg",
    nurse: "../assets/images/team-nurse.jpg",
    receptionist: "../assets/images/team-reception.jpg"
};


// العنوان الفرعي تحت عنوان كل داشبورد، حسب الدور (نفس نص المرجع)
const dashboardSubtitles = {
    doctor: "ملخص يساعد على متابعة المرضى والحالات والمواعيد والعلامات الحيوية من مكان واحد.",
    nurse: "مساحة متابعة تركز على فحوصات العلامات الحيوية، الحالات الحرجة، ومهام الرعاية القادمة.",
    receptionist: "عرض مخصص لموظف الاستقبال لمتابعة بيانات المرضى الأساسية وتنسيق المواعيد."
};

// 2) أي صفحة مسموحة لأي دور
// اسم الصفحة هون هو اسم ملف الـ HTML بدون .html
const routeAccess = {
    "dashboard": ["doctor", "nurse", "receptionist"],
    "patients": ["doctor", "nurse", "receptionist"],
    "patient-details": ["doctor", "nurse", "receptionist"],
    "vital-signs": ["doctor", "nurse"],
    "appointments": ["doctor", "nurse", "receptionist"],
    "Reports": ["doctor"]
};

// 2.1) نفس منطق routeAccess بس مستخدم لتحديد شو يظهر بروابط السايدبار
// (اسم الملف كما هو مكتوب بـ href جوا الـ <a> بالسايدبار)
const sidebarNavAccess = {
    "dashboard.html": ["doctor", "nurse", "receptionist"],
    "patients.html": ["doctor", "nurse", "receptionist"],
    "vital-signs.html": ["doctor", "nurse"],
    "appointments.html": ["doctor", "nurse", "receptionist"],
    "Reports.html": ["doctor"]
};

// 3) بيجيب اسم الصفحة الحالية من الـ URL (مثلاً dashboard.html -> dashboard)
function getCurrentPageName() {
    const path = window.location.pathname;
    const fileName = path.substring(path.lastIndexOf("/") + 1);
    return fileName.replace(".html", "");
}

// 4) بيجيب بيانات المستخدم الحالي (id, name, role) من users.json حسب اللي محفوظ بالـ localStorage
async function getCurrentUser() {
    const role = localStorage.getItem("currentUserRole");
    const userId = localStorage.getItem("currentUserId");
    const isLoggedIn = localStorage.getItem("isLoggedIn");

    if (!isLoggedIn || !role || !userId) {
        return null;
    }

    try {
        const response = await fetch("../src/data/users.json");
        if (!response.ok) throw new Error("فشل تحميل users.json");

        const users = await response.json();
        const user = users.find((u) => String(u.id) === String(userId));

        if (!user) return null;

        return {
            id: user.id,
            name: user.name,
            role: user.role,
            email: user.email
        };
    } catch (error) {
        console.error("خطأ في جلب بيانات المستخدم:", error);
        return null;
    }
}

// 5) بتتأكد إذا المستخدم مسموح له يدخل الصفحة الحالية، وإلا بترجعه للـ login
function checkPageAccess(role) {
    const currentPage = getCurrentPageName();
    const allowedRoles = routeAccess[currentPage];

    // إذا الصفحة مش موجودة أصلاً بالقايمة، ما منعمل شي (احتياط)
    if (!allowedRoles) return true;

    if (!allowedRoles.includes(role)) {
        window.location.href = "./login.html";
        return false;
    }

    return true;
}

// 5.1) بتخفي روابط السايدبار الي مش من صلاحية الدور الحالي
// بتدوّر على كل <a> جوا عنصر السايدبار وتقارن الـ href تبعه مع sidebarNavAccess
function hideRestrictedNavLinks(role) {
    // بندوّر جوا nav بالسايدبار، بس منقدر ندوّر على كل الصفحة كمان لأنه آمن
    const navLinks = document.querySelectorAll('aside a[href]');

    navLinks.forEach((link) => {
        // بناخد بس اسم الملف من الـ href (مثلاً "./vital-signs.html" -> "vital-signs.html")
        const href = link.getAttribute("href");
        if (!href) return;

        const fileName = href.substring(href.lastIndexOf("/") + 1);
        const allowedRoles = sidebarNavAccess[fileName];

        // إذا الرابط مش موجود بالقايمة أصلاً (مثلاً رابط تسجيل الخروج أو الشعار)، ما منلمسه
        if (!allowedRoles) return;

        if (!allowedRoles.includes(role)) {
            // بنخفي كامل الرابط (الـ <a>) مش بس النص جواه
            link.style.display = "none";
        } else {
            link.style.display = "";
        }
    });
}

// 6) بتحدّث كل عناصر السايدبار (اسم المستخدم + الدور) وعنوان الصفحة تلقائيًا
//    لازم تكون هاي الـ ids موجودة بالـ HTML: sidebarUserName, sidebarUserRole, pageTitleText
function applyUserInfoToPage(user) {
    const currentPage = getCurrentPageName();

    const sidebarUserRole = document.getElementById("sidebarUserRole");
    if (sidebarUserRole) {
        sidebarUserRole.textContent = roleLabels[user.role] || user.role;
    }

    const sidebarUserName = document.getElementById("sidebarUserName");
    if (sidebarUserName) {
        sidebarUserName.textContent = user.name;
    }

    // صورة المستخدم بالشريط العلوي (عرض فقط)
    const userAvatarImg = document.getElementById("userAvatarImg");
    if (userAvatarImg) {
        userAvatarImg.src = roleAvatars[user.role] || roleAvatars.doctor;
        userAvatarImg.alt = user.name;
    }

    const headerUserName = document.getElementById("headerUserName");
    if (headerUserName) {
        headerUserName.textContent = user.name;
    }

    const headerUserRole = document.getElementById("headerUserRole");
    if (headerUserRole) {
        headerUserRole.textContent = roleLabels[user.role] || user.role;
    }

    const pageTitleText = document.getElementById("pageTitleText");
    if (pageTitleText && currentPage === "dashboard") {
        pageTitleText.textContent = dashboardTitles[user.role] || dashboardTitles.doctor;
    }

    // رسالة ترحيب باسم المستخدم تحت عنوان الداشبورد
    const welcomeText = document.getElementById("welcomeText");
    if (welcomeText) {
        welcomeText.textContent = `مرحبًا بك، ${user.name} 👋`;
        welcomeText.classList.remove("hidden");
    }

    const pageSubtitleText = document.getElementById("pageSubtitleText");
    if (pageSubtitleText && currentPage === "dashboard") {
        pageSubtitleText.textContent = dashboardSubtitles[user.role] || dashboardSubtitles.doctor;
    }

    // إخفاء روابط السايدبار الي مش من صلاحية الدور
    hideRestrictedNavLinks(user.role);
}


// 7) الدالة الرئيسية اللي بتشتغل بكل صفحة أول ما تفتح
async function initRoleGuard() {
    const user = await getCurrentUser();

    if (!user) {
        // ما في مستخدم مسجل دخول -> رجعيه عالـ login
        window.location.href = "./login.html";
        return null;
    }

    const allowed = checkPageAccess(user.role);
    if (!allowed) return null;

    applyUserInfoToPage(user);

    // حفظ المستخدم الحالي على النطاق العام عشان أي ملف JS تاني يقدر يستخدمه فورًا (بدون ما يستنى الحدث)
    window.currentUser = user;

    // بث حدث "userReady" عشان أي ملف تاني (زي notifications.js) يعرف مين المستخدم الحالي ويبلش شغله
    document.dispatchEvent(new CustomEvent("userReady", { detail: user }));

    return user;
}

// شغّليها تلقائيًا بمجرد ما الصفحة تحمّل
document.addEventListener("DOMContentLoaded", () => {
    initRoleGuard();
});