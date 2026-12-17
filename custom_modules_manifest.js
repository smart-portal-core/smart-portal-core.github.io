// FUTURE MODULES MANIFEST (ADD NEW FUTURE MODULE FILENAMES HERE)
(function () {
    const EXTRA_MODULES = [
        // Example: "library_manager.js"
    ];
    const base = (window.__CORE_BASE !== undefined) ? window.__CORE_BASE : '';
    const v = Date.now();
    EXTRA_MODULES.forEach(file => {
        const s = document.createElement('script');
        s.src = base + file + '?v=' + v;
        s.async = false;
        document.body.appendChild(s);
    });
})();