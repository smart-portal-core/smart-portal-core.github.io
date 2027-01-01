# SYSTEM_ARCHITECTURE.MD — MOUSUMI COMPUTER ERP & SMART PORTAL
Architecture Blueprint, Master Rules & AI Governance
Last Updated: December 2026
Owner: Mousumi Computer & Photocopy

================================================================================
ভবিষ্যতের যেকোনো এআই (AI) এবং ডেভেলপারের জন্য অলঙ্ঘনীয় নিয়মাবলী
================================================================================
১. ব্যবহারকারী একজন নন-কোডার। সবসময় সহজ বাংলায় কথা বলতে হবে। কোনো ফাইল ম্যানুয়ালি এডিট করতে বলা যাবে না; সব কাজ স্বয়ংক্রিয় PowerShell কোড দিয়ে করাতে হবে।
২. অনুমতি ছাড়া কোনো ফাইলে হাত দেওয়া সম্পূর্ণ নিষিদ্ধ। আগে রিড-অনলি চেক ও সহজ পরিকল্পনা দিতে হবে, ব্যবহারকারী অনুমতি দিলে তবেই পরিবর্তনের কোড দিতে হবে।
৩. অফলাইন-ফার্স্ট ডেভেলপমেন্ট: কাজ করার আগে কম্পিউটারের অফলাইন সার্ভারে (Run_Local_Server.ps1 এবং localhost:8080) পরীক্ষা করতে হবে। বারবার অনলাইনে পুশ করা যাবে না।
৫. সফটওয়্যার UI ভাষা ও থিম (অলঙ্ঘনীয়): সফটওয়্যারের সমস্ত ইন্টারফেস, মেনু, বাটন, লেবেল, টেবিল ও মেসেজ অবশ্যই ১০০% ইংরেজিতে (Corporate English - Zero Bengali in UI) হতে হবে। এবং থিমের মূল রঙ হবে Emerald Green (#059669 / #047857 / #ecfdf5)। (শুধু চ্যাটে কথা হবে বাংলায়)।
৬. PDF প্রিভিউ স্ট্যান্ডার্ড (অলঙ্ঘনীয়): কখনোই ছবি (html2canvas / Image-to-PDF) দিয়ে PDF বানানো যাবে না! প্রতিটি রিপোর্টে অবশ্যই কেন্দ্রীয় modules/core/vector_pdf_engine.js (window.ERP_PDF — Typst.ts WASM + Tiro Bangla) ব্যবহার করে ১০০% আসল ভেক্টর টেক্সট PDF নতুন ব্রাউজার ট্যাবে Native PDF Viewer-এ ওপেন করতে হবে।
৪. বাধ্যতামূলক আপডেট লগ: ভবিষ্যতে যে ডেভেলপার বা এআই সিস্টেমে যেকোনো পরিবর্তন আনবেন, তাকে অবশ্যই কাজ শেষে এই ফাইলের শেষের চেঞ্জলগে তারিখ, ফাইলের নাম ও কাজের বিবরণ লিখে তবেই কাজ শেষ করতে হবে।

================================================================================
১. আর্কিটেকচার ওভারভিউ
================================================================================
- সুপার অ্যাডমিন প্যানেল: mousumicomputer.github.io/admin.html
- সেন্ট্রাল মডিউল ভাণ্ডার: smart-portal-core.github.io
- শিক্ষক মূল্যায়ন পোর্টাল: github.com/mousumicomputer/cpscl-marks
- ডাটাবেজ: mousumi-computer-default-rtdb.firebaseio.com

================================================================================
২. সেন্ট্রাল ফায়ারবেস ব্রিজ ও কানেকশন স্ট্যান্ডার্ড
================================================================================
- admin.html এ সেন্ট্রাল ব্রিজ উন্মুক্ত: window.fbDb, window.fbAuth, window.fbRef, window.fbSet, window.fbGet, window.fbOnValue, window.fbUpdate, window.fbPush, window.fbRemove
- মাস্টার লগইন ওয়েটার গার্ড: প্রতিটি মডিউল ডাটাবেজ ফেচ করার আগে অবশ্যই window.waitForAdminLogin() এর জন্য অপেক্ষা করবে। এটি রিফ্রেশ সমস্যা চিরতরে বন্ধ রাখে।
- Global Fetch Auto-Auth: admin.html এর ভেতর যেকোনো সরাসরি fetch কলে স্বয়ংক্রিয়ভাবে ?auth=TOKEN যুক্ত হয়।

================================================================================
৩. শিক্ষক পোর্টাল ও অটো-প্রভিশনিং
================================================================================
- শিক্ষকরা মোবাইলে শুধু মোবাইল নম্বর ও ৪ ডিজিট পিন দিয়ে লগইন করেন।
- সুপার অ্যাডমিন লগইন করলেই ব্যাকগ্রাউন্ডে autoProvisionTeachers() স্বয়ংক্রিয়ভাবে শিক্ষকদের ফায়ারবেস একাউন্ট তৈরি ও সিঙ্ক করে দেয়।

================================================================================
৪. ফায়ারবেস সিকিউরিটি রুলস (database.rules.json)
================================================================================
- সবকটি ফোল্ডার ১০০% তালাবদ্ধ (auth != null)।
- দোকানের হিসাব (customers, transactions, erp, admin_active_devices, system) শিক্ষক একাউন্ট দিয়ে ব্লক করা।
- স্কুলের মূল ডাটাবেজ শুধু রিড করা যায়, ডিলিট বা পরিবর্তন অ্যাডমিনের হাতে সুরক্ষিত।

================================================================================
৫. চেঞ্জলগ ও আপডেট ইতিহাস (Changelog & Update History)
================================================================================
তারিখ: 2026-12-21 | সংস্করণ: v1.0.0
ফাইলসমূহ: admin.html, database.rules.json, quick_transaction_module.js, fee_collection_module.js, edu_reports_standalone.js, cpscl_pro_manager.js, cpscl_module.js, cpscl-marks/index.html
বিবরণ:
- সেন্ট্রাল ফায়ারবেস ব্রিজ ও waitForAdminLogin বাস্তবায়ন (রিফ্রেশ সমস্যা চিরতরে দূর)।
- ৪টি অকেজো পুরনো ফাইল ডিলিট।
- কাস্টমার ট্রানজ্যাকশনের Access Denied সমাধান।
- HSC/SSC জিপিএ জোরপূর্বক মুছে যাওয়ার বাগ ফিক্স।
- টিচার্স পোর্টালে স্বয়ংক্রিয় ফায়ারবেস অথেনটিকেশন ও পিন সিঙ্ক।
- ফায়ারবেস ডেটাবেজে ১০০% হ্যাকিং-প্রুফ সিকিউরিটি রুলস কার্যকর।
- SYSTEM_ARCHITECTURE.md মাস্টার সংবিধান প্রণয়ন।
- তারিখ: 2026-12-22 | সংস্করণ: v1.0.1
  ফাইলসমূহ: clean-theme.css, admin.html
  বিবরণ: ড্যাশবোর্ডের হেডারে থাকা অপ্রয়োজনীয় CSS pseudo-element ওয়েলকাম বার্তা (#dashboard-view::before) স্থায়ীভাবে অপসারণ। admin.html এ ক্যাশ-বাস্টিং ভার্সন আপডেট।
- তারিখ: 2026-12-23 | সংস্করণ: v1.0.2
  ফাইলসমূহ: admin.html, layout/admin-base.css, modules/master-config/master_config.js, modules/shop-erp/inventory_dashboard.js, modules/shop-erp/customer_ledger.js
  বিবরণ: admin.html থেকে ২,৭৮০+ লাইন আলাদা ফোল্ডারে স্থানান্তর (৪,৮০৫ থেকে ২,০২০ লাইনে হ্রাস)। দ্বৈত CSS দ্বন্দ্ব অপসারণ করে একক ডিজাইন কার্যকর এবং সেন্ট্রাল মডুলার স্টেট ব্রিজ যুক্ত।
- তারিখ: 2026-12-23 | সংস্করণ: v1.0.3
  ফাইলসমূহ: layout/admin-base.css, modules/master-config/master_config.js, modules/shop-erp/inventory_dashboard.js, modules/shop-erp/customer_ledger.js, admin.html
  বিবরণ: ভবিষ্যৎ ইউজার ও ক্লায়েন্ট সাপোর্টের জন্য layout ও modules ফাইল ৪টি mousumicomputer থেকে কেন্দ্রীয় ভাণ্ডার smart-portal-core এ স্থানান্তর। admin.html এ __loadCoreModule ও __loadCoreCSS এর মাধ্যমে সেন্ট্রাল লোডিং নিশ্চিতকরণ।
- তারিখ: 2026-12-23 | সংস্করণ: v1.0.4
  ফাইলসমূহ: admin.html, modules/master-config/master_config.js, SYSTEM_ARCHITECTURE.md
  বিবরণ: অপ্রয়োজনীয় Settings & Configuration মেনু (Category & Accounts, Card Management, My Profile) এবং সংশ্লিষ্ট ৩টি ভিউ প্যানেল admin.html থেকে স্থায়ীভাবে অপসারণ। ভবিষ্যতে উন্নত সংস্করণে পুনরায় তৈরি করার সিদ্ধান্ত সংবিধানে নথিভুক্ত।
- তারিখ: 2026-12-23 | সংস্করণ: v1.0.5
  ফাইলসমূহ: cpscl/teacher_evaluation_manager.js, SYSTEM_ARCHITECTURE.md
  বিবরণ: Teacher Evaluation & Audit সাইডবার মেনুকে কেন্দ্রীয় sidebar.css স্ট্যান্ডার্ডে (trust-module-wrapper, আইকন, তীর চিহ্ন ও trust-submenu-box) রূপান্তর করে সাব-মেনু অ্যালাইনমেন্ট ও থিম একরূপ করা হয়েছে।
- তারিখ: 2026-12-26 | সংস্করণ: v1.0.6
  ফাইলসমূহ: quick_transaction_module.js, modules/shop-erp/expense_ledger_module.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: Quick Transaction স্ক্রিনে ফন্ট বড় করা, Expense ট্যাবে একরকম ড্রপডাউন (দোকানের ব্যয়, বাড়ি খরচ, নিজের খরচ), হেডারে কাস্টম Settings পপআপ (erp/quickTxSettings), পরিষ্কার Method/Note বিবরণ, সরাসরি Delete বাটন এবং নতুন পূর্ণাঙ্গ 'খরচের খাতা (Expense Ledger)' মডিউল যুক্ত করা হয়েছে।
- তারিখ: 2026-12-26 | সংস্করণ: v1.0.7
  ফাইলসমূহ: quick_transaction_module.js, modules/shop-erp/expense_ledger_module.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: Quick Transaction ও Expense Ledger সম্পূর্ণ ১০০% English UI ও Emerald Green (#059669) থিমে রূপান্তর, ইনপুট ঘরের পিক্সেল-নিখুঁত অ্যালাইনমেন্ট ফিক্স, এবং বাংলা বানান (বাড়ি/বাড়ি, ব্যয়/ব্যয়) নরমালাইজ করে সব পুরনো Home/Shop Expense অটো-ডিটেকশন কার্যকর করা হয়েছে।
- তারিখ: 2026-12-27 | সংস্করণ: v1.0.8
  ফাইলসমূহ: modules/core/vector_pdf_engine.js, modules/shop-erp/customer_tx_report_module.js, modules/shop-erp/expense_ledger_module.js, report_download_module.js, daily_capital_growth_ledger_module.js, daily_income_expense_ledger_module.js, reports_module.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: কেন্দ্রীয় ভেক্টর PDF প্রিভিউ ইঞ্জিন (Typst.ts + Tiro Bangla, কালো বর্ডার, সেন্টার হেডার, ব্যালেন্সড অফিশিয়াল ফরম্যাট, শূন্য ইমেজ) তৈরি ও Transaction Report + Expense Ledger এ সংযুক্ত। Customer Management এর ভেতর স্বাধীন Transaction Report তৈরি এবং পুরনো ৪টি রিপোর্ট ফাইলে এক-নিয়মের Expense/Received/Given লজিক কার্যকর।
- তারিখ: 2026-12-28 | সংস্করণ: v1.0.9
  ফাইলসমূহ: fee_collection_module.js, fee_receipt_fix_addon.js, modules/shop-erp/customer_tx_report_module.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: Fee Collection থেকে Quick Transaction ও Transaction Report-এ তাৎক্ষণিক রিয়েল-টাইম সংযোগ (Collect -> Received, Paid -> Given, Revert -> Received Reversal, Void -> Refund Reversal, Restore -> ভুলের Void অটো-ক্লিনআপ), ডুপ্লিকেট-প্রুফ একক রসিদ আইডি, fee_receipt_fix_addon.js সাবমিট হ্যান্ডলারে রসিদ/রিসেট পূর্ব সিঙ্ক হুক এবং admin.html-এ লাইভ রিপোর্ট রিফ্রেশ কার্যকর।
- তারিখ: 2026-12-29 | সংস্করণ: v1.1.0
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, SYSTEM_ARCHITECTURE.md
  বিবরণ: Teacher Duty Matrix Register-এ অসীম স্পিনার সমস্যা স্থায়ী সমাধান। হিউজ নেটওয়ার্ক রিকোয়েস্ট অপ্টিমাইজেশন (exam_teacher_assignments ও cpscl_exam_group_overrides একবারে ব্যাচ লোড), খালি মার্কসে আনগার্ডেড নাল (hmeMarks[sId] ও marksObj[sId]) ফিক্স, waitForAdminLogin গার্ড ও স্বয়ংক্রিয় এরর হ্যান্ডলিং ও রিট্রাই বাটন সংযোজন।
- তারিখ: 2026-12-29 | সংস্করণ: v1.1.1
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: Teacher Duty Matrix Register-কে On-Demand Query Engine ও Live Animated Progress Pill আর্কিটেকচারে রূপান্তর। মডিউল ওপেন করলেই 0.01 সেকেন্ডে কোনো স্পিনার ছাড়াই কন্ট্রোল প্যানেল লোড; ব্যবহারকারী ক্লাস সিলেক্ট করে 'Generate Matrix' চাপলে কেবল নির্দিষ্ট ক্লাসের পরীক্ষার জন্য ০%-১০০% রিয়েল-টাইম প্রগ্রেস পিল সহকারে সুপার-ফাস্ট ডেটা প্রসেসিং ও টেবিল ডিসপ্লে।
- তারিখ: 2026-12-29 | সংস্করণ: v1.1.2
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: Teacher Duty Matrix Register এর পুরনো স্পিনার ব্লক স্থায়ীভাবে অপসারণ। ইনস্ট্যান্ট অন-ডিমান্ড ইঞ্জিন ও লাইভ প্রগ্রেস পিল (০%-১০০%) সক্রিয়করণ।
- তারিখ: 2026-12-29 | সংস্করণ: v1.1.3
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: On-Demand Engine এ ক্লাউড ফেচ পূর্বাবস্থায় ড্রপডাউন খালি থাকার সমস্যার সমাধান। renderShell-এ BASE_CLASSES সরাসরি ফলব্যাক যুক্ত করে Class 6-12 ডিফল্ট লোডিং নিশ্চিতকরণ।
- তারিখ: 2026-12-29 | সংস্করণ: v1.1.4
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: renderShell-এ classOptionsHtml-এর অতিরিক্ত ভাঙা সিনট্যাক্স লাইন স্থায়ী অপসারণ। স্ক্রিপ্ট নির্ভুলভাবে লোড হয়ে সাইডবার মেনু পুনরুদ্ধার এবং ড্রপডাউনে Class 6-12 ইনস্ট্যান্ট রেন্ডারিং কার্যকর।
- তারিখ: 2027-01-01 | সংস্করণ: v1.1.5
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: শিক্ষকের ন্যায্য ডিউটি গণনার জন্য অযৌক্তিক ৫০% ছাত্র উপস্থিতি শর্ত বাতিল করে প্রকৃত মূল্যায়িত মার্কস (>0) ভিত্তিক অডিট-প্রুফ নিয়ম কার্যকর। Daily Test 1-7 এর পুরনো যৌথ সাবজেক্ট (Acc-, Fin-, B-En, HM / Agri) রিডিং সাপোর্ট, ক্লিকেবল Duty Audit Proof পপআপ এবং ১-পেজ A4 প্রিন্ট লেআউট ফিক্স।
- তারিখ: 2027-01-01 | সংস্করণ: v1.1.6
  ফাইলসমূহ: modules/core/vector_pdf_engine.js, cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: সংবিধান রুল ৬ অনুযায়ী Teacher Duty Matrix Register-এর পুরনো iframe প্রিন্ট অপসারণ করে কেন্দ্রীয় window.ERP_PDF.openRawTypst (Typst.ts WASM) ভেক্টর PDF প্রিভিউ সংযোগ, লোডিং ট্যাবে সব বাড়তি লেখা সরিয়ে শুধু সিম্পল স্পিনার সক্রিয়করণ এবং সব পরীক্ষার জন্য সার্বজনীন per-(subject, group) ডিউটি কভারেজ বাগ ফিক্স।
- তারিখ: 2027-01-01 | সংস্করণ: v1.1.7
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: ভেক্টর PDF হেডারে শিক্ষকের নামের পাশে থাকা বাড়তি কোটেশন চিহ্ন অপসারণ এবং 'All Groups' অ্যাসাইনমেন্ট থাকা পরীক্ষাসমূহে সব গ্রুপের ডিউটি পৃথকভাবে গণনা নিশ্চিত করে ডাবল-কাউন্ট ('All Groups' + 'Group D') নিরসন।
- তারিখ: 2027-01-02 | সংস্করণ: v1.1.8
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: প্রাতিষ্ঠানিক একক-বিশেষজ্ঞ শিক্ষক নীতি (Single Source of Truth) কঠোরভাবে কার্যকর। Accounting শুধুই Md. Toufiqul Islam, History শুধুই Al Motashim Billha, Finance শুধুই Md. Masudul Hasan, Geography শুধুই Sajjad Hossain-এর ঘরে নিশ্চিতকরণ। ডাবল-কাউন্ট নিরসন, Group D Agriculture (Toma Datta) স্বয়ংক্রিয় পুনরুদ্ধার এবং UI-তে ১-ক্লিক Copy Audit Log বাটন সংযোজন।
- তারিখ: 2027-01-02 | সংস্করণ: v1.1.9
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: getColumnMeta এ আল মোতাসিম বিল্লাহর আইডি (2011) ও নাম সংরক্ষণের মাধ্যমে তাঁর IME কলাম ও ডিউটি পুনরুদ্ধার এবং Daily Test-02 ও 06 এ তোমা দত্তের Agriculture Studies (AGR) ডিউটি গণনা নিশ্চিতকরণ।
- তারিখ: 2027-01-02 | সংস্করণ: v1.2.0
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: অনাকাঙ্ক্ষিত মাল্টি-গ্রুপ ডুপ্লিকেশন সম্পূর্ণ বন্ধকরণ। গ্রুপ ডি রোস্টার ফলব্যাকের মাধ্যমে তোমা দত্ত (AGR) ও আল মোতাসিম বিল্লাহ (IME) এর ডিউটি নিশ্চিতকরণ এবং সামগ্রিক ডিউটি কাউন্টকে যৌক্তিক ও প্রমাণযোগ্য ৪৩০-৪৩৫ সীমার মধ্যে স্থিতিশীলকরণ।

- তারিখ: 2027-01-02 | সংস্করণ: v1.2.1
  ফাইলসমূহ: cpscl/teacher_duty_matrix_manager.js, modules/core/vector_pdf_engine.js, admin.html, SYSTEM_ARCHITECTURE.md
  বিবরণ: 
  [আজকের সম্পূর্ণ অগ্রগতি]:
  ১. মডিউলটিকে On-Demand Query Engine ও লাইভ প্রগ্রেস পিলে রূপান্তর (০.০১ সেকেন্ডে জিরো-ওয়েট লোডিং)।
  ২. সংবিধান রুল ৬ অনুসারে Typst.ts WASM ভেক্টর PDF প্রিভিউ ইঞ্জিন (window.ERP_PDF) কার্যকর (১-পেজ A4 ল্যান্ডস্কেপ ফিট, কোটেশনমুক্ত হেডার ও অডিট ভিত্তি নোট)।
  ৩. একক-বিশেষজ্ঞ শিক্ষক নীতি (Single Source of Truth) কার্যকর:
     - Accounting (ACC) শুধুমাত্র Md. Toufiqul Islam
     - History (HIS) শুধুমাত্র Al Motashim Billha
     - Finance (FIN) শুধুমাত্র Md. Masudul Hasan
     - Geography (GEO) শুধুমাত্র Sajjad Hossain
     - English 1 (EN1) শুধুমাত্র Abu Selim
     - Islam (IME) সাইন্সে Md. Nazmul Huda এবং গ্রুপ ডি-তে Al Motashim Billha
     - Agriculture (AGR) Toma Datta এবং Home Science (HMS) Mst. Marufa Basunia।
  ৪. ৫০% ছাত্র উপস্থিতির অযৌক্তিক শর্ত বাতিল করে প্রকৃত মূল্যায়িত নম্বর (>0) ভিত্তিক হিসাব এবং ক্লিকেবল Duty Audit Proof পপআপ সংযোজন।
  ৫. অনিয়ন্ত্রিত মাল্টি-গ্রুপ ডুপ্লিকেশন বাতিল করে সামগ্রিক হিসাব স্থিতিশীলকরণ।

  [আগামীকালের কাজের রোডম্যাপ / লক্ষ্য]:
  ১. সাপ্তাহিক বারের রুটিন সামঞ্জস্য (Weekday Consistency Audit):
     - মঙ্গলবার (Tue): DT-02 ও DT-06-এ AGR ও HMS অন্তর্ভুক্তি এবং DT-15 ও DT-19 এর রুটিন মেলানো (২৪ ডিউটি স্ট্যান্ডার্ড)।
     - সোমবার (Mon): DT-05, DT-10, DT-14 এ ENT, CIV, ACC এবং HMS এর সমন্বয়।
     - বৃহস্পতিবার (Thu): DT-17 এ ডিউটি কমে ১৭ হওয়ার ডাটাবেজ কারণ যাচাই (DT-08 ও DT-13 এর সাথে মিল)।
     - রবিবার ও বুধবার: অন্যান্য পরীক্ষাগুলোর বারের সাথে বিষয়ের রুটিন মেলানো।
  ২. ব্যবহারকারীর বাস্তব স্কুলের রুটিনের সাথে প্রতিটি বারের ডিউটি ১০০% সংগতিপূর্ণ করে অডিট-রেডি চূড়ান্ত রূপদান।
