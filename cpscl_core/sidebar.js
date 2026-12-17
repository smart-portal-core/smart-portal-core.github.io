/**
 * ==========================================================================
 * CPSCL UNIFIED SIDEBAR CONTROLLER (পুরো প্রজেক্টের একমাত্র JS কন্ট্রোলার)
 * ==========================================================================
 */
(function () {
    "use strict";

    // ১. কেন্দ্রীয় প্যারেন্ট মেনু খোলা-বন্ধ (Toggle) ফাংশনসমূহ
    window.toggleParentMenu = function (target) {
        const parentLi = (typeof target === 'string') ? document.getElementById(target) : target;
        if (!parentLi) return;
        const sub = parentLi.querySelector('.submenu-list');
        if (sub) {
            sub.style.display = '';
            sub.classList.toggle('show');
        }
        parentLi.classList.toggle('open');
    };

    window.toggleTrustModule = function () {
        const wrapper = document.getElementById('trust-cpscl-module-root');
        if (wrapper) wrapper.classList.toggle('expanded');
    };

    window.toggleCPSCLExamModule = function () {
        const wrapper = document.getElementById('trust-cpscl-exam-module-root');
        if (wrapper) wrapper.classList.toggle('expanded');
    };

    function isDropdownToggle(linkEl, parentLi) {
        if (!parentLi) return false;
        if (parentLi.querySelector('ul.submenu-list, ul.trust-submenu-box')) return true;
        const onclickAttr = (linkEl.getAttribute('onclick') || '').toLowerCase();
        if (onclickAttr.includes('toggleparentmenu') || onclickAttr.includes('togglecpscl') || onclickAttr.includes('toggleexammenu') || onclickAttr.includes('toggletrustmodule')) return true;
        if (linkEl.classList.contains('trust-parent-btn')) return true;
        return false;
    }

    function activateSidebarItem(linkEl) {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar || !linkEl) return;

        sidebar.querySelectorAll('.active, .cpscl-active-link').forEach(function (el) {
            el.classList.remove('active');
            el.classList.remove('cpscl-active-link');
        });

        const parentLi = linkEl.closest('li');
        linkEl.classList.add('cpscl-active-link');
        linkEl.classList.add('active');
        if (parentLi) parentLi.classList.add('active');

        const submenuBox = linkEl.closest('ul.submenu-list, ul.trust-submenu-box');
        if (submenuBox) {
            const parentWrapper = submenuBox.closest('li');
            if (parentWrapper) {
                if (parentWrapper.classList.contains('trust-module-wrapper')) {
                    parentWrapper.classList.add('expanded');
                } else {
                    parentWrapper.classList.add('open');
                    submenuBox.classList.add('show');
                }
            }
        }
    }

    // ২. যেকোনো মডিউলের বাটনে ক্লিক করলে অটোমেটিক খাড়া সবুজ দাগ বসানো
    document.addEventListener('click', function (e) {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        const clickedLink = e.target.closest('#sidebar a, #sidebar .trust-parent-btn');
        if (!clickedLink) return;

        const parentLi = clickedLink.closest('li');
        if (isDropdownToggle(clickedLink, parentLi)) return;

        setTimeout(function () { activateSidebarItem(clickedLink); }, 30);
        setTimeout(function () { activateSidebarItem(clickedLink); }, 150);
    }, true);
})();