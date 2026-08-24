// ============================================
// notifications.js
// نظام الإشعارات المشترك بين الأدوار
// - أي إشي يسويه الدكتور بيوصل إشعار للممرضة وموظف الاستقبال
// - أي إشي تسويه الممرضة بيوصل إشعار للدكتور وموظف الاستقبال
// - أي إشي يسويه الاستقبال (موعد جديد مثلاً) بيوصل للدكتور والممرضة
// حطي هاد الملف بمسار: src/js/notifications.js
// لازم يكون اللينك تبعه بعد roles.js مباشرة بكل صفحة
// ============================================

const NOTIFICATIONS_KEY = "nabd_notifications";
const ALL_STAFF_ROLES = ["doctor", "nurse", "receptionist"];

// مين المفروض يشوف الإشعار حسب مين سواه (الدور المرسل)
// كل دور بيبعث إشعار لباقي الأدوار التانية (يعني الجميع يوصلهم كل شي)
function getTargetRoles(createdByRole) {
    if (!ALL_STAFF_ROLES.includes(createdByRole)) return [];
    return ALL_STAFF_ROLES.filter((role) => role !== createdByRole);
}

function getAllNotifications() {
    try {
        return JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || "[]");
    } catch (e) {
        return [];
    }
}

function saveAllNotifications(list) {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list));
    // بث حدث محلي عشان نفس الصفحة (نفس التبويب) تحدّث نفسها فورًا
    document.dispatchEvent(new CustomEvent("nabd:notifications-updated"));
}

/**
 * الدالة العامة الي بتنادينها أي صفحة عشان تضيف إشعار جديد
 * مثال استخدام:
 * NotificationsApp.addNotification({
 *   title: "قراءة حيوية جديدة",
 *   message: "لينا أضافت قراءة حيوية للمريض أحمد",
 *   icon: "fa-solid fa-wave-square",
 *   type: "vital",
 *   link: "./vital-signs.html",
 *   createdByRole: "nurse",
 *   createdByName: "لينا"
 * });
 */
function addNotification({ title, message, icon, type, link, createdByRole, createdByName }) {
    const targetRoles = getTargetRoles(createdByRole);
    if (targetRoles.length === 0) return; // ما في حدا يستهدفه هالإشعار (مثلاً دور غير معروف)

    const list = getAllNotifications();

    list.unshift({
        id: "notif-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        title,
        message,
        icon: icon || "fa-regular fa-bell",
        type: type || "general",
        link: link || "#",
        createdByRole,
        createdByName,
        targetRoles,
        readBy: [],
        createdAt: new Date().toISOString()
    });

    // نحتفظ بآخر 50 إشعار بس عشان ما يتضخم localStorage
    saveAllNotifications(list.slice(0, 50));
}

function getNotificationsForRole(role) {
    return getAllNotifications().filter((n) => n.targetRoles.includes(role));
}

function getUnreadCountForRole(role) {
    return getNotificationsForRole(role).filter((n) => !n.readBy.includes(role)).length;
}

function markOneReadForRole(id, role) {
    const list = getAllNotifications();
    const notif = list.find((n) => n.id === id);
    if (!notif) return false;
    if (!notif.targetRoles.includes(role)) return false;
    if (notif.readBy.includes(role)) return false;
    notif.readBy.push(role);
    saveAllNotifications(list);
    return true;
}

function markAllReadForRole(role) {
    const list = getAllNotifications();
    list.forEach((n) => {
        if (n.targetRoles.includes(role) && !n.readBy.includes(role)) {
            n.readBy.push(role);
        }
    });
    saveAllNotifications(list);
}

function timeAgo(isoString) {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return "الآن";
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `منذ ${hours} ساعة`;
    const days = Math.floor(hours / 24);
    return `منذ ${days} يوم`;
}

function renderNotificationsPanel(role) {
    const badge = document.getElementById("notificationBadge");
    const countSpan = document.getElementById("notificationCount");
    const list = document.getElementById("notificationList");

    const notifications = getNotificationsForRole(role);
    const unread = notifications.filter((n) => !n.readBy.includes(role)).length;

    if (badge) {
        if (unread > 0) {
            badge.classList.remove("hidden");
            badge.textContent = unread > 9 ? "9+" : String(unread);
        } else {
            badge.classList.add("hidden");
            badge.textContent = "0";
        }
    }

    if (countSpan) countSpan.textContent = String(unread);

    if (!list) return;

    if (notifications.length === 0) {
        list.innerHTML = `
            <div class="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-center dark:border-slate-700">
                <i class="fa-regular fa-bell mb-2 text-xl text-slate-300 dark:text-slate-600"></i>
                <p class="text-sm font-bold text-slate-700 dark:text-slate-200">لا توجد إشعارات</p>
                <p class="mt-1 text-[11px] leading-5 text-slate-400">ستظهر هنا تنبيهات زميلك بالفريق الطبي.</p>
            </div>
        `;
        return;
    }

    list.innerHTML = notifications
        .map((n) => {
            const isUnread = !n.readBy.includes(role);
            const highlight = isUnread
                ? "border-green-100 bg-green-50/60 dark:border-green-900/30 dark:bg-green-950/20"
                : "border-slate-100 dark:border-slate-800";

            return `
                <a href="${n.link}" data-notif-id="${n.id}" class="mb-2 flex gap-3 rounded-xl border ${highlight} p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-green-600 shadow-sm dark:bg-slate-900 dark:text-green-400">
                        <i class="${n.icon}"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="text-xs font-bold text-slate-800 dark:text-slate-100">${n.title}</p>
                        <p class="mt-0.5 line-clamp-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">${n.message}</p>
                        <p class="mt-1 text-[10px] text-slate-400">${timeAgo(n.createdAt)}</p>
                    </div>
                </a>
            `;
        })
        .join("");
}

function initNotificationsUI(role) {
    const btn = document.getElementById("notificationButton");
    const panel = document.getElementById("notificationPanel");
    const markAllBtn = document.getElementById("markAllRead");

    // منع التهيئة المزدوجة (لو انضبطت من مصدرين - notifications.js نفسه و roles.js)
    if (btn && btn.dataset.nabdInitialized === "true") {
        renderNotificationsPanel(role);
        return;
    }
    if (btn) btn.dataset.nabdInitialized = "true";

    renderNotificationsPanel(role);

    if (btn && panel) {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isHidden = panel.classList.contains("hidden");
            if (isHidden) {
                panel.classList.remove("hidden");
                btn.setAttribute("aria-expanded", "true");
            } else {
                panel.classList.add("hidden");
                btn.setAttribute("aria-expanded", "false");
            }
        });

        document.addEventListener("click", (e) => {
            if (!panel.contains(e.target) && !btn.contains(e.target)) {
                panel.classList.add("hidden");
                btn.setAttribute("aria-expanded", "false");
            }
        });
    }

    // كبسة على إشعار واحد => بصير مقروء وبينقص العدد
    const listEl = document.getElementById("notificationList");
    listEl?.addEventListener("click", (e) => {
        const item = e.target.closest("[data-notif-id]");
        if (!item) return;
        markOneReadForRole(item.getAttribute("data-notif-id"), role);
        renderNotificationsPanel(role);
    });

    markAllBtn?.addEventListener("click", () => {
        markAllReadForRole(role);
        renderNotificationsPanel(role);
    });

    // تحديث فوري لو إشعار جديد انضاف بنفس الجلسة (تبويب/صفحة تانية بنفس الجهاز)
    window.addEventListener("storage", (e) => {
        if (e.key === NOTIFICATIONS_KEY) {
            renderNotificationsPanel(role);
        }
    });

    document.addEventListener("nabd:notifications-updated", () => {
        renderNotificationsPanel(role);
    });

    // احتياط: تحديث دوري كل ثانيتين (نفس نمط بولّينغ باقي صفحاتك)
    setInterval(() => renderNotificationsPanel(role), 2000);
}

/**
 * بتجيب المستخدم الحالي مباشرة من localStorage + users.json
 * (نفس منطق roles.js بالظبط، بس بشكل مستقل - عشان نظام الإشعارات
 * ما يعتمد على ملف تاني يشتغل صح 100%. لو roles.js فيه أي مشكلة،
 * الإشعارات بتضل شغالة لحالها)
 */
async function getCurrentUserForNotifications() {
    const role = localStorage.getItem("currentUserRole");
    const userId = localStorage.getItem("currentUserId");
    const isLoggedIn = localStorage.getItem("isLoggedIn");

    if (!isLoggedIn || !role || !userId) return null;

    try {
        const response = await fetch("../src/data/users.json");
        if (!response.ok) throw new Error("فشل تحميل users.json");
        const users = await response.json();
        const user = users.find((u) => String(u.id) === String(userId));
        if (!user) return { id: userId, name: "مستخدم", role };
        return { id: user.id, name: user.name, role: user.role };
    } catch (e) {
        // حتى لو فشل جلب الاسم، منكمل بس بالدور (كافي عشان الجرس يشتغل)
        return { id: userId, name: "مستخدم", role };
    }
}

async function bootNotifications() {
    const user = await getCurrentUserForNotifications();
    if (!user || !user.role) return;

    // نحفظه على النطاق العام عشان باقي الملفات (vital-signs.js, appointments.js...)
    // تقدر تستخدمه لما تبعت إشعار - بدون ما تعتمد على roles.js
    if (!window.currentUser) {
        window.currentUser = user;
    }

    initNotificationsUI(user.role);
}

document.addEventListener("DOMContentLoaded", bootNotifications);

// احتياط إضافي: لو roles.js اشتغل صح وبعت الحدث، منستخدمه كمان (ما بيضر التكرار)
document.addEventListener("userReady", (e) => {
    const user = e.detail;
    if (user && user.role) {
        window.currentUser = user;
        initNotificationsUI(user.role);
    }
});

// نعرضها عالنطاق العام عشان باقي ملفات الـ JS (vital-signs.js, appointments.js...) تقدر تستخدمها
window.NotificationsApp = {
    addNotification,
    getNotificationsForRole,
    getUnreadCountForRole,
    markAllReadForRole,
    markOneReadForRole
};