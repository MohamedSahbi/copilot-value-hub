// Sets the saved Light or Dark theme before the page draws, so a saved Dark theme never flashes light.
// A file, not inline, because the CSP allows scripts from 'self' only. src/lib/theme.ts does the rest.
(function () {
  try {
    var t = localStorage.getItem("cvh:theme");
    if (t === "light" || t === "dark") {
      document.documentElement.classList.add(t);
      document.documentElement.style.colorScheme = t;
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    }
  } catch (e) { /* the app sets the theme when it starts */ }
})();
