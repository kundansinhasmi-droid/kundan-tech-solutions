# Kundan Tech Solutions — Digital Store Platform

A production-ready digital storefront and e-commerce catalog platform built for local clothing stores, saree boutiques, readymade garment showrooms, and retail merchants in **Sitamarhi, Bihar, India** and across India.

---

## Core Modules

- **Public Marketplace & Landing Page (`/`)**: Hero showcase, featured local stores, featured catalog products, category directory, merchant benefits, and onboarding inquiry form persisted to Firestore.
- **Public Merchant Storefronts (`/store/:slug`)**: Unique URL per merchant with store branding, business hours, product search, category filter tabs, product detail modal, and slide-over shopping bag.
- **Shopping Cart & Order Requests**: Single-store checkout supporting Cash on Delivery (COD) and Pay-at-Store pickup, with live customer order tracking (`/orders`).
- **Store Owner Dashboard (`/dashboard`)**: Full 8-section workspace (`Overview`, `My Store`, `Products`, `Categories`, `Orders`, `Customers`, `Store Settings`, `Profile`) with signed Cloudinary image uploads and real-time order fulfillment updates.
- **Super Admin Console (`/admin`)**: Platform metrics, recent registrations, store activation/deactivation, user role management, contact inquiries, and controlled demo store seeder.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Lucide Icons
- **Authentication & Database**: Firebase Authentication (Google Sign-In + Email/Password) & Cloud Firestore
- **Media Storage**: Cloudinary (Signed Direct Uploads via `/api/cloudinary-signature`)
- **Security**: Hardened Firestore Security Rules (`firestore.rules`) & server-verified Firebase ID Token + Merchant Ownership authorization before signing uploads
- **Hosting**: Vercel (`vercel.json` SPA rewrites + `/api/cloudinary-signature` serverless function)

---

## Signed Cloudinary Upload Flow

1. Client validates image type (`JPG`, `JPEG`, `PNG`, `WebP`) and size (`<= 5 MB`).
2. Client sends `POST /api/cloudinary-signature` with the user's Firebase ID Token (`Authorization: Bearer <token>`), `folderType` (`products`, `stores`, or `categories`), and `storeId`.
3. Server verifies the Firebase ID token and verifies merchant role/ownership in Firestore before computing a SHA-1 Cloudinary signature using `CLOUDINARY_API_SECRET`.
4. Client uploads directly to Cloudinary HTTPS API and saves the returned `secure_url` in Firestore.

---

## Environment Variables

Copy `.env.example` to `.env` for local development or configure in Google AI Studio Secrets & Vercel Environment Variables:

### Server-Only Variables (NEVER prefix with `VITE_`)

| Variable | Purpose |
| --- | --- |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret (server-only, never exposed to browser) |

### Client Variables (Optional in AI Studio; required on Vercel)

| Variable | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain (`*.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Project ID |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Messaging Sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase Web App ID |
| `VITE_FIREBASE_DATABASE_ID` | Firestore Database ID (`(default)` or named database ID) |

---

## Local Development

```bash
npm install
npm run dev
```

Runs Express (`server.ts`) on port `3000` with Vite middleware and `/api/cloudinary-signature`.

---

## GitHub & Vercel Deployment Guide

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "feat: Kundan Tech Solutions platform with signed Cloudinary uploads"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. **Import into Vercel**:
   - Open [Vercel](https://vercel.com), click **Add New Project**, and import your GitHub repository.
3. **Configure Build Settings**:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Configure Environment Variables**:
   - Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and the `VITE_FIREBASE_*` variables in Vercel Project Settings → Environment Variables.
5. **Authorize Production Domain in Firebase**:
   - In Firebase Console → **Authentication** → **Settings** → **Authorized domains**, add your `*.vercel.app` domain.
6. **Deploy & Verify**:
   - Trigger deployment and test `/api/cloudinary-signature`, storefront routing, and image uploads.
