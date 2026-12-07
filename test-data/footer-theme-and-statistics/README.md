# Footer, theme switch and usage statistics (step 5a)

**What it checks:** the footer links and running version, the Light / Dark / System switch, tabs that load on first open, and GoatCounter on the public build only (ADR-0024). No files to load: everything here uses the built-in sample (click **Try the demo** on the landing page first) and an invented invite.

## 1. Footer and theme (`npm run dev`)

1. Open the app. At the bottom you should see **Source on GitHub**, **mohamedsahbi.com** and **Version 0.1.0**. Each opens in a new tab; the version opens its release page on GitHub.
2. In the header, open **Theme** and pick **Light**, then **Dark**. The whole page, the radar chart and the toasts follow. Reload: your choice is kept.
3. Pick **System** and switch your computer between light and dark: the page follows.
4. Settings › **Forget me on this device**: the theme goes back to System.

## 2. Tabs load on first open

1. Open DevTools › Network, filter on JS, and reload.
2. Only `index-…js` and `react-…js` load first. Open **Investment**, **Self-assessment**, **Files & data**: each loads its own small file the first time. `schemas-…js` (the file readers) loads only on a tab that reads files, or when you attach a file. `radar-chart-…js` arrives just after the board's text.

## 3. Statistics on the public build

1. Build as the public site with an invented site code and serve it:
   ```bash
   VITE_GOATCOUNTER_CODE=my-test-site npm run build && npm run preview
   ```
2. Open this invented invite: `http://localhost:4173/#/?circle=Rainbow%20Otters&team=Team%20Kestrel&view=team`
3. In DevTools › Network, filter on `goatcounter`. You should see requests to `https://my-test-site.goatcounter.com/count` (they fail, the site code is made up; that's fine) with only:
   - `p=/self-assessment` and `e=false` (a page view), then one per tab you open (`/team-board`, `/investment` …)
   - `p=invite-opened` and `e=true` (a named event)
   - **Never** `Rainbow`, `Otters`, `Kestrel`, `circle=` or anything from the address after `#`.
4. The footer now also says what is counted.
5. Build without the code (`npm run build`): no `goatcounter` request at all, no counting sentence in the footer, and the page's CSP allows no outside host.
