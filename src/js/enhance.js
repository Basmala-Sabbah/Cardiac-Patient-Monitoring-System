// =====================================================================
// Enhancement layer: scroll reveal + animated counters.
// Purely presentational — it does not touch any existing app logic.
// =====================================================================

//هذا الملف مخصص فقط للانميشين :) 

(function () {"use strict"; // هاي طريقة بنسميها: IIFE = Immediately Invoked Function Expression يعني Function يتم تعريفها وتشغيلها مباشرة.
 //استخدمنا Strict Mode لتقليل الأخطاء وجعل تنفيذ JavaScript أكثر أمانًا وانضباطًا.
  
 //تسمح لنا نفحص Media Query باستخدام JavaScript.
 //إذا المستخدم طلب تقليل الحركة
 const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  function run() {
    // ---------- SCROLL REVEAL ----------
    
    const revealItems = document.querySelectorAll(".reveal");

    //المستخدم لا يريد Animations. //المتصفح لا يدعم IntersectionObserver.
    if (reduceMotion || !("IntersectionObserver" in window)) {
      // هون بدل ما نعمل انميشين بنضيف هاد الكلاس عشان تظهر العناصر مباشرة 
      revealItems.forEach((el) => el.classList.add("is-visible"));
    } else {  
      //IntersectionObserver //هل العنصر دخل داخل منطقة رؤية المستخدم على الشاشة؟ 
      const revealObserver = new IntersectionObserver(
        //entries تحتوي العناصر اللي حصل عليها تغيير في حالة الظهور.
        (entries) => {
          entries.forEach((entry) => {
            //هل العنصر حاليًا داخل منطقة الـ Viewport
            if (entry.isIntersecting) {
              // العنصر نفسه بنضيف عليه هاد الكلاس وهون السي اس بعمل انميشن 
              entry.target.classList.add("is-visible");
              //بعد ما العنصر ظهر مرة، ما إلنا داعي نظل نراقبه لذلك بنوقف المراقبة 
              revealObserver.unobserve(entry.target);
            }
          });
        }, //إعدادات الـ Observer //يعني نعتبر العنصر دخل الـ Viewport لما تقريبًا 15% منه يظهر.
        { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
      );
        // تطبيق الـ Observer على كل العناصر
      revealItems.forEach((el) => revealObserver.observe(el));
    }





    // ---------- ANIMATED COUNTERS ----------
    // بنمسك كل العناصر الي بتمتلك هذا الاتربيوت 
    const counters = document.querySelectorAll("[data-count-to]");
    //هاي وظيفتها تنسيق الأرقام 
    //1200=>1,200 زي هيك 
    const formatNumber = (value) => value.toLocaleString("en-US");

    //هاي الدالة مسؤولة عن عرض الرقم داخل العنصر
    const renderValue = (el, value) => {
      //هون اذا ال HTML موجود فيه بريفيكس  باخذه غير هيك لا شيء
      const prefix = el.dataset.countPrefix || "";
      const suffix = el.dataset.countSuffix || "";
      //هون القيمة كاملة 
      el.textContent = prefix + formatNumber(value) + suffix;
    };

    //هاي الدالة هي المسؤولة عن تحريك الرقم 
    const animateCounter = (el) => {
      // "هون الداتا سيت بترجع القيمة كنص مثلا "1200
      // وبنحولها لرقم 
      const target = Number(el.dataset.countTo) || 0;
      // هاي مدة الانيميشن 
      const duration = Number(el.dataset.countDuration) || 1800;

      // في حال المستخدم ما بده موشن  ما بنعمل انميشين وبنعرض الرقم النهائي مباشرة 
      if (reduceMotion) {renderValue(el, target);
        return;
      }

      //كم مضى من الوقت منذ بداية الـ Animation؟
      const start = performance.now();

      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        // easeOutExpo
        //هاي مسؤولة عن شكل سرعة الحركة
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
       // هون بنحسب الرقم النهائي ضرب نسبة التقدم 
        renderValue(el, Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(step);
      };

      //هي Function من المتصفح تستخدم لتشغيل الكود مع تحديثات الشاشة Animation Frames.
      requestAnimationFrame(step);
    };

    //قبل ما يبدأ الانميشن بخلي كل الارقام تبدا من الصفر 
    counters.forEach((el) => renderValue(el, 0));
      // اذا المتصفح ما بدعمها 
    if (!("IntersectionObserver" in window)) {
      // بنشغل كل الكاونتر مباشرة 
      counters.forEach(animateCounter);
    } else {
      //تشغيل الـ Counter فقط عندما يظهر على الشاشة.
      const counterObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              // هون الرقم ببلش من 0 وبوصل للرقم النهائي 
              animateCounter(entry.target);
              counterObserver.unobserve(entry.target);
            }
          });
        },
        //يعني يبدأ الـ Counter لما تقريبًا 40% من العنصر يدخل منطقة الرؤية
        { threshold: 0.4 }
      );

      counters.forEach((el) => counterObserver.observe(el));
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
