# Personal Subscription Dashboard

A static, frontend-only personal subscription tracker hosted on GitHub Pages at **`subscriptions.hadihaidar.tech`**, backed privately by your own **Google Drive** (`drive.file` scope) with **zero database** and **zero browser `localStorage`, `sessionStorage`, IndexedDB, or cookies**.

## Features

- **Private Google Drive Sync (`drive.file`):** Automatically creates and updates `subscriptions-dashboard-data.json` in your Google Drive. The app can only access files it created itself—never any other files in your Drive.
- **Zero Browser Storage:** Your Google OAuth access token stays strictly in tab memory and clears when you close the tab or sign out. Theme and display-currency settings persist inside your Drive JSON file.
- **Full CRUD & Insights:** Add, edit, pause/resume, delete, search, filter, sort, advance overdue billing cycles (`Temporal.PlainDate`), view monthly/yearly spend totals, upcoming renewals, and category breakdowns, plus JSON backup export/import.
- **Demo Mode:** Visitors without your Google account can preview the dashboard with in-memory sample data without touching your Drive.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` (ensure `http://localhost:5173` and `http://localhost` are listed under **Authorized JavaScript origins** in your Google Cloud OAuth Web Client).

Run unit tests and production build:

```bash
npm test
npm run build
```

## Deploying to GitHub Pages (`subscriptions.hadihaidar.tech`)

1. Push the `main` branch to your GitHub repository (e.g., `hadihaith/subscriptions`).
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds `dist/` (including `public/CNAME` with `subscriptions.hadihaidar.tech`) and deploys automatically on every push to `main`.
4. At your DNS provider for `hadihaidar.tech`, add a **CNAME** record:
   - **Host / Name:** `subscriptions`
   - **Target / Value:** `hadihaith.github.io`
5. Back in **Settings → Pages**, verify `subscriptions.hadihaidar.tech` and enable **Enforce HTTPS**.
