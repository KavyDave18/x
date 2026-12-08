# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301: Advanced Web Development Frameworks (Set A)  
**Tech Stack:** React (Vite) + Express.js + MongoDB (Mongoose) · `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`

---

## Project Structure

```text
├── backend/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── utils/cache.js
│   ├── app.js
│   ├── seed.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/client.js
    │   ├── components/
    │   │   ├── NavBar.jsx
    │   │   ├── ParcelCard.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/AuthContext.jsx
    │   ├── pages/
    │   │   ├── AgentPanel.jsx
    │   │   ├── BookParcelPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   └── MyParcelsPage.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    └── package.json
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
1. Start a local MongoDB instance (`mongod`) or create a MongoDB Atlas cluster.
2. Copy `backend/.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_secure_jwt_secret
   ```
3. Seed initial hubs (including 1 non-operational hub) and the default delivery agent (`agent@swiftparcel.in` / `agent123`):
   ```bash
   cd backend
   npm install
   npm run seed
   ```

### 2. Backend Run Instructions
```bash
cd backend
npm start
# or: node server.js
```
The Express API runs on `http://localhost:5000` with endpoints mounted under `/api/v1/`.

### 3. Frontend Run Instructions
1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start the Vite development server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. To create a production build:
   ```bash
   cd frontend
   npm run build
   ```

---

## Task 2: Lazy Loading Bundle-Size Measurement

`AgentPanel` is loaded via `React.lazy(() => import('./pages/AgentPanel'))` inside a `<Suspense>` boundary. Running `npm run build` before and after code-splitting produced the following main JS bundle sizes:

| Build Configuration | Main JS Bundle File | Main JS Bundle Size | Gzip Size | Separate `AgentPanel` Chunk |
| --- | --- | --- | --- | --- |
| Before `React.lazy` (eager import) | `dist/assets/index-ag_L_kgi.js` | **179.55 kB** | 57.63 kB | None (bundled into main) |
| After `React.lazy` + `Suspense` | `dist/assets/index-C5QbpwJA.js` | **177.45 kB** | 57.55 kB | `dist/assets/AgentPanel-DlZm4KbX.js` (**3.49 kB**, 1.24 kB gzip) |

---

## Task 3: Richardson Maturity Model Level

The SwiftParcel API reaches **Level 2** of the Richardson Maturity Model because it models distinct domain resources with clean URI paths (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) alongside semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return structured JSON data without HATEOAS hypermedia control links for discovering subsequent state transitions.

---

## Task 5(b): `GET /api/v1/hubs` Cache Response-Time Evidence

Measured across 3 cache-miss cycles (initial load and after `PATCH /api/v1/hubs/:id` cache invalidations) and 3 subsequent cache-hit requests against the Express server (`X-Cache: MISS` vs `X-Cache: HIT`):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | 2.79 | 0.70 |
| 2 | 1.90 | 1.36 |
| 3 | 3.66 | 0.56 |
| **Average** | **2.78 ms** | **0.87 ms** |

*(Server-side `requestLogger` durations were 2.15 ms / 1.18 ms / 3.19 ms for MISS [avg 2.17 ms] vs 0.33 ms / 0.24 ms / 0.22 ms for HIT [avg 0.26 ms].)*

**Interpretation:** Cache hits are over 3× faster end-to-end (and ~8× faster inside Express) because `node-cache` serves the serialized hub array directly from process RAM instead of performing network I/O and BSON-to-JS deserialization against MongoDB on every request.

---

## Task 5(d): Multi-Instance Scaling Analysis

When running 3 backend instances behind a load balancer, an in-memory `node-cache` breaks cache coherence because each instance holds an isolated cache—toggling a hub via `PATCH /api/v1/hubs/:id` on instance 1 only invalidates instance 1's cache while instances 2 and 3 keep serving stale hub data until their 60s TTL expires. Likewise, an in-process `EventEmitter` ties background notification work to a single Node process: if that instance crashes or restarts before the 2-second task finishes, the event is lost and cannot be picked up or retried by healthy instances. To preserve stateless service design—where any instance can serve any request identically without local memory dependencies—replace `node-cache` with a shared external cache such as **Redis** (centralizing both reads and `DEL` invalidation), and replace the in-process `EventEmitter` with a durable distributed message queue or broker such as **RabbitMQ**, **BullMQ (Redis)**, or **Apache Kafka** consumed by independent worker processes.
