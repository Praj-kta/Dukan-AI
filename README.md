# DukanAI — All-in-One Shop Automation App
> "तुमचं दुकान, आता स्मार्ट." | "Your shop, now smarter."

DukanAI is a modern, production-grade retail shop automation platform engineered for small and medium Indian retailers (Kirana stores, general stores, stationery shops, hardware, clothing, bakeries, and small wholesalers). It replaces disjointed billing machines and paper ledgers with an integrated system for **Billing + Inventory + Purchase + Customers + Marathi & Hindi Udhaari Khata + Suppliers + Expenses + Profit Analysis + WhatsApp Sharing + Voice Assistant + Gemini Multimodal Invoice OCR**.

---

## 🌟 Key Features

1. **Fast POS Billing System**:
   - Keyboard shortcuts: `F1` (New Bill), `F2` (Search), `F3` (Customer), `F4` (Payment), `F5` (Save & Print), `Esc` (Clear).
   - Camera Barcode Scanner & USB Barcode reader support.
   - Dynamic UPI payment QR generation with exact bill amounts pre-loaded.
   - Cash change calculator (Cash received → change to return).
   - Printable 80mm thermal receipt & direct WhatsApp share link.
   - Offline-first billing queue with automatic cloud sync when internet returns (`🟢 Online`, `🔴 Offline`, `🔄 Syncing`).

2. **Marathi & Hindi Udhaari (Credit) Ledger**:
   - Dedicated retail khata view: ग्राहक, एकूण उधारी, जमा रक्कम, बाकी रक्कम.
   - 1-click WhatsApp payment reminders with polite regional templates:
     > *"नमस्कार रमेशजी, आपल्या खात्यावर ₹2,800 बाकी आहे. कृपया सोयीप्रमाणे पेमेंट करावे. धन्यवाद! 🙏"*
   - Complete ledger history and printable statement.

3. **Gemini Multimodal Invoice OCR**:
   - Photo capture or PDF upload of paper supplier bills.
   - Gemini 3.8 Flash extracts distributor name, invoice number, date, item rates, quantities, and GST.
   - Editable preview table before saving. Automatically replenishes inventory stock upon confirmation!

4. **AI Shop Assistant & Voice Automation**:
   - `DukanAI Assistant`: Queries live shop context without hallucinating numbers.
   - `बोलून काम करा (Voice Assistant)`: Supports Marathi (`mr-IN`), Hindi (`hi-IN`), and English (`en-IN`).
   - Strict safety rule: Financial and stock modifications require explicit confirmation before execution (e.g., *"Ramesh च्या खात्यात ₹500 जमा म्हणून नोंदवू का?"*).

5. **Inventory & Automatic Reorder**:
   - Shared stock ledger tracks available and sold quantities, validates sales against stock, and records idempotent sale and stock-in movements for offline sync.
   - Stock totals and product status update immediately across billing, purchases, online orders, and inventory views.
   - 50 pre-seeded authentic Indian retail FMCG items.
   - Automated reorder formula: `Suggested Order = (Avg Daily Sales × Supplier Lead Time) - Current Stock`.
   - Low stock and near-expiry alerts (30-day window).
   - Bulk Excel / CSV import with column validation and export.

6. **Real Gross & Net Profit Calculation**:
   - Gross Profit = Revenue - Cost of Goods Sold (COGS).
   - Net Profit = Gross Profit - Operating Expenses (Rent, Electricity, Salary, Transport, Packaging).
   - Date range filters: Today, Yesterday, 7 Days, 30 Days, All Time.

7. **Multi-Shop & Role-Based Access Control (RBAC)**:
   - Isolated databases for multiple shop branches.
   - User roles: `OWNER`, `MANAGER`, `CASHIER`, `INVENTORY_MANAGER`.

8. **Digital Catalog & Online Orders**:
   - Shareable customer store front (`/shop/shree-ganesh-supermart`).
   - Customers can add items to cart and submit pickup/delivery orders.
   - Shopkeeper can accept, reject, and convert orders to POS bills in 1 click.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons, Motion.
- **Backend**: Express on Node.js / `server.ts` with Vite dev middleware mode.
- **AI & OCR Engine**: `@google/genai` TypeScript SDK using `gemini-3.8-flash`.
- **Speech Engine**: Web Speech API (`mr-IN`, `hi-IN`, `en-IN`).
- **Offline Storage**: IndexedDB / LocalStorage with idempotency keys.

---

## 🚀 Getting Started

### 1. Installation

```bash
# Clone the repository and install dependencies
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Ensure your `GEMINI_API_KEY` is set. In AI Studio, this is injected automatically.

### 3. Running in Development

```bash
npm run dev
```

Visit `http://localhost:3000` in your browser.

### 4. Production Build & Start

```bash
npm run build
npm start
```

---

## 🔒 Security & Privacy

- All Gemini API calls are made strictly from the server-side proxy routes (`/api/*`). The API key is never exposed to browser bundles.
- Tamper-evident Audit Log records all bill creations, payments, stock changes, and cancellations.
- Data export & backup: 1-click full JSON export and restore from Settings.
