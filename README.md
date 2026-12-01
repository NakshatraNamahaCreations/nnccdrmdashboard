# NNC Sales — Admin Panel (Billing & CRM)

Professional GST billing & CRM dashboard built with **React + Vite + Tailwind CSS**.
Talks to the [NNC Sales API](https://github.com/NakshatraNamahaCreations/salesnnccrm) (Express + MongoDB).

## Features
- Dashboard with live KPIs + charts (Recharts)
- Sales: Invoices (line items, discount, print), Quotations, Proforma, Delivery Challan, Credit Notes, Payment In
- Purchases: Bills, Purchase Orders, Debit Notes, Payment Out, Expenses
- Catalog: Parties (customers/suppliers), Items & Stock, Bank & Cash
- Reports (GST, P&L, stock) with CSV export
- E-Way Bills
- Full CRUD on every module, saved to MongoDB via the API
- Light / dark theme, switchable accent color, global search, notifications

## Tech
React 18 · Vite 5 · Tailwind CSS 3 · React Router 6 · Recharts · lucide-react

## Getting started
```bash
npm install
npm run dev        # http://localhost:5173
```

## Configuration
The API base URL comes from `VITE_API_URL` (see `.env.example`).
Defaults to the deployed API if unset:
```
VITE_API_URL=https://salesnnccrm.vercel.app/api
```
For a local backend: `VITE_API_URL=http://localhost:4000/api`

## Build
```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build
```

## Deploy (Vercel / Netlify)
- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- Set env var `VITE_API_URL` to your API URL.

> The backend API is a separate repo: **NakshatraNamahaCreations/salesnnccrm**.
