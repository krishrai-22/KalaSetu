# KalaSetu — AI-Powered Indian Artisan & Handloom Marketplace

**KalaSetu** is a zero-commission, direct-to-collector digital marketplace and virtual studio manager built to empower Indian artisans, handloom weavers, and regional craftspeople. Makers can photograph or upload raw crafts, use multimodal AI to auto-generate collector-ready listings and studio-lit product angles in seconds, accept custom commissions, and sell directly to buyers.

---

## Key Features

- **Zero-Commission Storefront:** Dedicated **Buyer Marketplace** (discovery, search, wishlist, cart, checkout, order tracking, and direct custom request chat) and **Seller Studio** (KPI dashboard, listings, stock tracking, orders, payouts, and profile management).
- **Live Camera Capture & Uncropped Gallery:** Capture artwork photos directly in the browser via `getUserMedia` or upload up to 8 images per listing, rendered in their original aspect ratio (`object-contain`).
- **Photo-Aware Auto-Cataloger (Cloudflare Vision AI):** Inspects the uploaded craft photograph and fills product title, product type, art style (20+ regional styles plus custom *Other*), INR price, stock quantity, and buyer-focused description.
- **Multilingual Voice & Studio AI Chat:** Speak or type instructions across **8 Indian languages** (Hindi, English, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada) to edit listing details or modify photo lighting/backgrounds via chat.
- **Image-to-Image Studio Enhancement:** Uses constrained `img2img` generation (`FLUX.2 Klein 9B`) to generate clean-background, studio-lit angles while preserving craft motifs.
- **Buyer Image Transparency:** Automatically labels raw uploads as **`Original`** and generated views as **`AI Enhanced`** on marketplace cards and artwork detail galleries.
- **Persistent Cloud Media & Data:** Stores relational records and uploaded/AI-generated image binaries in **Supabase PostgreSQL** (`uploaded_media` table) so all listings and media persist across Render free-tier sleep and redeploys.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React (`^19.0.0`), React Router (`^7.0.0`), Vite (`^6.0.0`), Tailwind CSS (`^3.4.17`), Material Symbols, MediaDevices Camera API |
| **Backend** | Node.js (`22.x`), Express.js (`^4.21.0`), Multer (`^1.4.5-lts.1`), CORS (`^2.8.5`) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Role-Based Access Control (Buyer / Seller) |
| **Database** | **Production:** Supabase PostgreSQL (`pg ^8.23.1`, 11 tables with RLS enabled) · **Local Fallback:** SQLite (`better-sqlite3`, WAL mode in `db/kalasetu.db`) |
| **Cloudflare Workers AI** | `@cf/mistralai/mistral-small-3.1-24b-instruct` (Vision), `@cf/meta/llama-4-scout-17b-16e-instruct` (Fallback Vision), `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (Text/Search), `@cf/openai/whisper-large-v3-turbo` (ASR), `@cf/black-forest-labs/flux-2-klein-9b` (Img2Img) |
| **Hosting** | Render (Web Service) + Supabase (Managed PostgreSQL) |

---

## Architecture Overview

```text
React + Vite SPA (client/src/ → built to client/dist/)
        │ REST / JSON + Multipart
        ▼
Express Server (:3000) — CORS, 15 MB JSON Parser, JWT Auth, Multer (/uploads/)
        │
        ├── /api/auth, /api/artworks, /api/cart, /api/wishlist
        ├── /api/orders, /api/requests, /api/seller
        └── /api/ai  ──► Cloudflare Workers AI (Vision, Llama 3.3, Whisper, FLUX.2)
        │
        ▼
Unified Async DB Adapter (db/database.js)
        ├── Production (DATABASE_URL set) ──► Supabase PostgreSQL (11 tables + bytea uploaded_media)
        └── Local (DATABASE_URL unset)    ──► SQLite WAL (db/kalasetu.db)
```

---

## Quick Start (Local Development)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/krishrai-22/KalaSetu.git
cd KalaSetu
npm install
npm run build
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials:
```env
PORT=3000
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
# Optional locally: leave blank to use local SQLite (db/kalasetu.db),
# or set DATABASE_URL to connect to Supabase PostgreSQL
DATABASE_URL=
```

### 3. Seed Sample Data (Optional, SQLite)
A pre-populated SQLite database (`db/kalasetu.db`) is included. To reset and re-seed sample buyers, artisans, artworks, and orders:
```bash
npm run seed
```

### 4. Start the Server
```bash
npm start
```
Open **`http://localhost:3000`** in your browser. For frontend hot-reload during development, run `npm run dev --prefix client` in a second terminal.

---

## Deploying Online (Render + Supabase)

1. **Supabase Database:**
   - Create a Supabase project and run the schema/seed SQL (11 tables with Row Level Security enabled).
   - Copy the **Session pooler** connection string (`postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`) — IPv4-compatible for Render.
2. **Render Web Service:**
   - Connect `krishrai-22/KalaSetu` on [Render](https://dashboard.render.com) using `render.yaml`:
     - **Build Command:** `npm install --omit=optional && npm run build`
     - **Start Command:** `npm start`
     - **Health Check:** `/api/health`
   - Add the following **Environment Variables** in Render:
     - `DATABASE_URL` — your Supabase Session Pooler URI
     - `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID
     - `CLOUDFLARE_API_TOKEN` — Cloudflare API token
     - `JWT_SECRET` — strong random secret

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Seller (Artisan)** | `meera@kalasetu.in` | `password123` |
| **Buyer (Collector)** | `aarav@example.com` | `password123` |

---

## Project Structure

- `server.js` — Express server entry point, CORS, 15 MB JSON parser, Multer uploads, `/uploads/:filename` DB media fallback, and React SPA serving
- `client/` — React 19 + Vite + Tailwind CSS frontend (`src/pages/`, `src/components/`, `src/context/`, `src/api.js`)
- `middleware/auth.js` — JWT verification (`authMiddleware`, `optionalAuth`)
- `db/` — Unified async PostgreSQL & SQLite adapter (`database.js`), seed script (`seed.js`), and local SQLite file (`kalasetu.db`)
- `routes/` — Modular async API routers (`auth.js`, `artworks.js`, `cart.js`, `wishlist.js`, `orders.js`, `requests.js`, `seller.js`, `ai.js`)
- `public/images/` — Curated artisan & craft image assets
- `render.yaml` — Render Blueprint configuration
- `KalaSetu_BTech_Project_Report.docx` — B.Tech project documentation
