# KalaSetu — AI-Powered Indian Artisan & Handloom Marketplace

**KalaSetu** is a zero-commission, direct-to-collector digital marketplace and virtual studio manager built to empower Indian artisans, handloom weavers, and regional craftspeople. Makers can photograph or upload raw crafts, use multimodal AI to auto-generate collector-ready listings and studio-lit product angles in seconds, accept custom commissions, and sell directly to buyers.

---

## Key Features

- **Zero-Commission Storefront:** Dedicated **Buyer Marketplace** (discovery, search, wishlist, cart, checkout, order tracking, and direct custom request chat) and **Seller Studio** (KPI dashboard, listings, stock tracking, orders, payouts, and profile management).
- **Live Camera Capture & Uncropped Gallery:** Capture artwork photos directly in the browser via `getUserMedia` or upload up to 8 images per listing, rendered in their original aspect ratio (`object-contain`).
- **Photo-Aware Auto-Cataloger (Cloudflare Vision AI):** Inspects the uploaded craft photograph and fills product title, product type, art style (20+ regional styles plus custom *Other*), INR price, stock quantity, and buyer-focused description in ~5 seconds.
- **Multilingual Voice & Studio AI Chat:** Speak or type instructions across **8 Indian languages** (Hindi, English, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada) to edit listing details or modify photo lighting/backgrounds via chat.
- **Image-to-Image Studio Enhancement:** Uses constrained `img2img` generation (`FLUX.2 Klein 9B`) to generate clean-background, studio-lit angles while preserving craft motifs.
- **Buyer Image Transparency:** Automatically labels raw uploads as **`Original`** and generated views as **`AI Enhanced`** on marketplace cards and artwork detail galleries.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, Vanilla ES6 JavaScript, Tailwind CSS (CDN), Material Symbols, MediaDevices Camera API |
| **Backend** | Node.js, Express.js (`^4.21.0`), Multer (`^1.4.5-lts.1`), CORS (`^2.8.5`) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Role-Based Access Control (Buyer / Seller) |
| **Database** | SQLite (`better-sqlite3`, WAL mode, 10 relational tables in `db/kalasetu.db`) |
| **Cloudflare Workers AI** | `@cf/mistralai/mistral-small-3.1-24b-instruct` (Vision), `@cf/meta/llama-4-scout-17b-16e-instruct` (Fallback Vision), `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (Text/Search), `@cf/openai/whisper-large-v3-turbo` (ASR), `@cf/black-forest-labs/flux-2-klein-9b` (Img2Img) |

---

## Architecture Overview

```text
Buyer & Seller Portals (21 HTML Views + public/js/api.js)
        │ REST / JSON + Multipart
        ▼
Express Server (:3000) — CORS, 15 MB JSON Parser, JWT Auth, Multer (/uploads/)
        │
        ├── /api/auth, /api/artworks, /api/cart, /api/wishlist
        ├── /api/orders, /api/requests, /api/seller
        └── /api/ai  ──► Cloudflare Workers AI (Vision, Llama 3.3, Whisper, FLUX.2)
        │
        ▼
SQLite WAL Database (db/kalasetu.db) + Disk Media Store (/uploads/, /public/images/)
```

---

## Quick Start

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/krishrai-22/KalaSetu.git
cd KalaSetu
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Cloudflare Workers AI credentials:
```env
PORT=3000
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
```

### 3. Seed Sample Data (Optional)
A pre-populated SQLite database (`db/kalasetu.db`) is included. To reset and re-seed sample buyers, artisans, artworks, and orders:
```bash
npm run seed
```

### 4. Start the Server
```bash
npm start
```
Open **`http://localhost:3000`** in your browser.

---

## Deploying Online (Railway / Render)

Because KalaSetu uses SQLite (`better-sqlite3`) and local media uploads, all persistent state (`kalasetu.db` and `uploads/`) automatically honors `DATA_DIR` (or Railway's `RAILWAY_VOLUME_MOUNT_PATH`):

- **On Railway:** Connect `krishrai-22/KalaSetu`, add your `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `JWT_SECRET` environment variables, and attach a **Volume mounted at `/data`** (set `DATA_DIR=/data`). On first boot, the server copies the pre-seeded database and uploads into `/data` automatically, persists uploaded/AI photos in SQLite (`uploaded_media`), and checkpoints WAL journals cleanly on shutdown.
- **On Render:** Uses `render.yaml` (`npm install` → `npm start`, health check `/api/health`). Attach a persistent disk at `/data` for permanent cross-redeploy storage.

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Seller (Artisan)** | `meera@kalasetu.in` | `password123` |
| **Buyer (Collector)** | `aarav@example.com` | `password123` |

---

## Project Structure

- `server.js` — Express server entry point, CORS, body parser, Multer uploads, static routing
- `middleware/auth.js` — JWT verification (`authMiddleware`, `optionalAuth`)
- `db/` — SQLite schema initialization (`database.js`), seed script (`seed.js`), and database file (`kalasetu.db`)
- `routes/` — Modular API routers (`auth.js`, `artworks.js`, `cart.js`, `wishlist.js`, `orders.js`, `requests.js`, `seller.js`, `ai.js`)
- `public/` — 21 HTML5 Buyer & Seller pages, shared `js/api.js`, and curated image assets (`images/`)
- `uploads/` — Uploaded raw artwork photos and AI-enhanced studio photos
- `KalaSetu_BTech_Project_Report.docx` — B.Tech project documentation
