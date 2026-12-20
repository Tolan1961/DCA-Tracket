# DCA Tracker

A dollar cost averaging dashboard. It shows demo data until you load your own history from Ledger Live.

## Run it

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

## Connect your Ledger (read-only)

1. Open Ledger Live and go to **Settings → Accounts → Export operation history**.
2. Pick your accounts and save the CSV file.
3. In the dashboard, click **Import Ledger Live CSV** and choose that file.

The file is read in your browser and never uploaded. Only dates, coins, amounts and dollar values are kept (your xpub and transaction IDs are dropped). Each incoming transaction counts as a purchase at that day's price, and today's value comes from the export. Outgoing transactions are counted and reported but not treated as purchases.

You never need your device, seed phrase or private keys for this. Never type your recovery phrase into any website or app.

Want to try it first? Use `samples/ledger-live-sample.csv`.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
