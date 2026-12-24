// Phase 5: Bangla/English toggle. Dictionary covers navigation and
// common UI strings; untranslated text stays English.
(function () {
  const BN = {
    "About": "সম্পর্কে", "Events": "ইভেন্ট", "Projects": "প্রজেক্ট",
    "Blog": "ব্লগ", "Notices": "নোটিশ", "Alumni": "প্রাক্তন শিক্ষার্থী",
    "Log in": "লগইন", "Join us": "যোগ দিন", "Join the club": "ক্লাবে যোগ দিন",
    "Become a member": "সদস্য হোন", "Upcoming events": "আসন্ন ইভেন্ট",
    "Learn, build, and grow together": "শিখুন, বানান, একসাথে বড় হোন",
    "Featured project": "নির্বাচিত প্রজেক্ট", "Next event": "পরের ইভেন্ট",
    "All events": "সব ইভেন্ট", "What we do": "আমরা যা করি",
    "Latest from the blog": "ব্লগ থেকে সর্বশেষ", "Want to join the club?": "ক্লাবে যোগ দিতে চান?",
    "Apply now": "এখনই আবেদন করুন", "Dashboard": "ড্যাশবোর্ড",
    "Members": "সদস্য", "Users": "ব্যবহারকারী", "Settings": "সেটিংস",
    "My Profile": "আমার প্রোফাইল", "Notifications": "নোটিফিকেশন",
    "Courses": "কোর্স", "Exams": "পরীক্ষা", "Resources": "রিসোর্স",
    "Certificates": "সার্টিফিকেট", "Leaderboard": "লিডারবোর্ড",
    "Polls": "ভোট", "Gallery": "গ্যালারি", "Calendar": "ক্যালেন্ডার",
    "Feedback": "মতামত", "Support": "সহায়তা", "Logout": "লগআউট",
    "Search": "খুঁজুন", "View": "দেখুন", "Edit": "সম্পাদনা",
    "Delete": "মুছুন", "Save": "সংরক্ষণ", "Cancel": "বাতিল",
    "Approve": "অনুমোদন", "Reject": "প্রত্যাখ্যান", "Register": "নিবন্ধন",
    "Home": "হোম", "Committee": "কমিটি", "Contact": "যোগাযোগ",
    "FAQ": "সাধারণ প্রশ্ন", "Privacy": "গোপনীয়তা", "Terms": "শর্তাবলি",
    "days": "দিন", "hours": "ঘণ্টা", "mins": "মিনিট",
    "Active members across 6 classes": "৬টি ক্লাসে সক্রিয় সদস্য",
    "Alumni connected as mentors": "মেন্টর হিসেবে যুক্ত প্রাক্তন শিক্ষার্থী",
    "Projects completed — robotics, web, AI": "সম্পন্ন প্রজেক্ট — রোবটিক্স, ওয়েব, AI",
    "Events this year, workshops and contests": "এ বছরের ইভেন্ট, ওয়ার্কশপ ও প্রতিযোগিতা",
  };
  const EN = Object.fromEntries(Object.entries(BN).map(([k, v]) => [v, k]));
  let lang = "en";
  try { lang = localStorage.getItem("ict-lang") || "en"; } catch (e) {}
  function loadBengaliFont() {
    if (document.getElementById("bengali-font")) return;
    const link = document.createElement("link");
    link.id = "bengali-font";
    link.rel = "stylesheet";
    const prefix = /\/(admin|member|teacher|moderator|alumni|guest|events|blog|projects|members)\//
      .test(location.pathname) ? "../" : "";
    link.href = prefix + "assets/css/fonts-bengali.css";
    document.head.appendChild(link);
  }
  function translate(toBn) {
    if (toBn) loadBengaliFont();
    const dict = toBn ? BN : EN;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const trimmed = node.nodeValue.trim();
      if (dict[trimmed]) node.nodeValue = node.nodeValue.replace(trimmed, dict[trimmed]);
    });
    document.documentElement.lang = toBn ? "bn" : "en";
    document.querySelectorAll("[data-lang-toggle]").forEach((b) => {
      b.textContent = toBn ? "EN" : "বাংলা";
    });
  }
  window.toggleLanguage = function () {
    lang = lang === "bn" ? "en" : "bn";
    try { localStorage.setItem("ict-lang", lang); } catch (e) {}
    translate(lang === "bn");
  };
  document.addEventListener("DOMContentLoaded", () => {
    if (lang === "bn") translate(true);
    else document.querySelectorAll("[data-lang-toggle]").forEach((b) => { b.textContent = "বাংলা"; });
  });
})();
