# RoomieFind 🏠 (MERN Full-Stack)

RoomieFind is a full-stack **MERN** (**M**ongoDB, **E**xpress.js, **R**eact, **N**ode.js) web application for finding compatible flatmates and verified rooms.

---

## 🧱 Tech Stack

- **MongoDB + Mongoose**: Document schemas for `User`, `Listing`, `SavedListing`, `Booking`, and `Message`, with automatic demo seeding.
- **Express.js + Node.js**: Modular REST API with JWT authentication (`jsonwebtoken`), `bcryptjs` password hashing, and production SPA serving.
- **React 19 + React Router + Vite**: Modular component UI with `AuthContext`, `ThemeContext`, `ToastContext`, dark/light mode, and Vite API proxy.

---

## 📁 Project Structure

```text
Roome_Find/
├── package.json              # Root npm workspaces & dev/build/start scripts
├── .env.example              # Environment configuration template
├── server/                   # Express + Mongoose backend
│   ├── config/db.js          # MongoDB connection & auto-seeding
│   ├── middleware/auth.js    # JWT auth & asyncHandler middleware
│   ├── models/               # User, Listing, SavedListing, Booking, Message
│   ├── routes/               # /api/auth, /api/listings, /api/saved, /api/bookings, /api/messages
│   ├── seed/                 # Demo users, NYC listings, and welcome messages
│   └── server.js             # Express app & production static server
└── client/                   # Vite + React frontend
    ├── vite.config.js        # Dev proxy (/api -> http://localhost:3000)
    └── src/
        ├── api/client.js     # Authenticated fetch wrapper
        ├── context/          # AuthContext, ThemeContext, ToastContext
        ├── pages/            # HomePage, LoginPage
        └── components/       # Header, HeroSearch, ExploreSection, RoomDetail, ListRoomWizard, Modals
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** >= 20
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/roomiefind`) or a MongoDB Atlas URI in `server/.env`

### 1. Install Dependencies
From the root directory:
```bash
npm install
```

### 2. Configure Environment
Update `server/.env` (or copy `.env.example` to `server/.env`):
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/roomiefind
JWT_SECRET=change-this-to-a-long-random-secret
```

### 3. Run in Development (Backend + React Vite)
```bash
npm run dev
```
- React Frontend: [http://localhost:5173](http://localhost:5173)
- Express API: [http://localhost:3000](http://localhost:3000)

### 4. Production Build & Start
```bash
npm run build
npm start
```
Then visit [http://localhost:3000](http://localhost:3000).

### 5. Re-seed Database (Optional)
```bash
npm run seed
```
To clear and re-seed demo data:
```bash
npm run seed:reset
```

---

## 🔑 Demo Accounts

| Email | Password | Role |
| :--- | :--- | :--- |
| `admin@roomiefind.com` | `password123` | **Admin** (`/admin`) |
| `john.doe@email.com` | `password123` | Demo User (`/dashboard`) |
| `amarnathpandey093@gmail.com` | `password123` | Demo User (`/dashboard`) |
| `sarah@roomiefind.com` | `password123` | Verified Host |
| `alex@roomiefind.com` | `password123` | Verified Host |
| `elena@roomiefind.com` | `password123` | Verified Host |

---

## 🛠️ API Reference

- `GET /api/health` — Backend and MongoDB connection status
- `POST /api/auth/register` — Create a new user account
- `POST /api/auth/login` — Sign in and receive JWT token
- `POST /api/auth/forgot-password` — Generate password reset code
- `POST /api/auth/reset-password` — Reset password using code
- `GET /api/auth/me` — Fetch authenticated user profile & stats
- `PATCH /api/auth/me` — Update authenticated user profile name
- `PATCH /api/auth/password` — Change authenticated user password
- `GET /api/listings` — Search and filter listings (`search`, `minPrice`, `maxPrice`, `roomType`, `petFriendly`, `furnished`, `privateBath`, `verifiedLandlord`, `utilitiesIncluded`, `vibe`, `moveIn`)
- `GET /api/listings/mine` — Fetch listings posted by current user
- `GET /api/listings/:id` — Fetch single room details
- `POST /api/listings` — Publish a new room listing
- `PATCH /api/listings/:id` — Update a user's own listing
- `DELETE /api/listings/:id` — Delete a user's own listing
- `GET /api/saved` — Fetch saved listings
- `POST /api/saved/:listingId` — Toggle bookmark on a listing
- `DELETE /api/saved/:listingId` — Remove bookmark
- `GET /api/bookings` — Fetch scheduled tours
- `GET /api/bookings/host` — Fetch incoming tour requests on user's listings
- `POST /api/bookings` — Schedule a tour
- `PATCH /api/bookings/:id/status` — Update tour status
- `DELETE /api/bookings/:id` — Cancel a tour
- `GET /api/messages/inbox` — Fetch host message threads across user's listings
- `GET /api/messages/:listingId` — Fetch chat thread with host
- `POST /api/messages/:listingId` — Send message to host
- `POST /api/messages/:listingId/reply` — Host replies to a tenant thread
- `GET /api/reviews/:listingId` — Fetch room reviews & average rating
- `GET /api/reviews/mine` — Fetch reviews written by current user
- `POST /api/reviews/:listingId` — Post a star rating & review
- `DELETE /api/reviews/:reviewId` — Delete a review
- `POST /api/uploads` — Upload room photos (supports JPG, PNG, WEBP, GIF, AVIF, HEIC, SVG, BMP, TIFF, etc.)
- `GET /api/admin/stats` — Admin platform KPIs & recent activity (`admin` role)
- `GET /api/admin/users` / `PATCH /api/admin/users/:id/role` / `DELETE /api/admin/users/:id` — Admin user management
- `GET /api/admin/listings` / `PATCH /api/admin/listings/:id/verify` / `DELETE /api/admin/listings/:id` — Admin listing moderation
- `GET /api/admin/bookings` / `PATCH /api/admin/bookings/:id/status` / `DELETE /api/admin/bookings/:id` — Admin booking management
