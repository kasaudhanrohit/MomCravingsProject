# MomCravings — Made with Mom's Love ❤️

Frontend for a homemade food ordering and tiffin subscription business, with a customer website and an admin dashboard.
It's Angular only: all data comes from mock services persisted in `localStorage`, and the code is structured so a Spring Boot REST API can be dropped in later.

```
MomCravingsProject/
├── Makefile                 # build / release / start (mirrors UnifiedDashboard)
└── momcravings_frontend/    # Angular 22 workspace
```

## Requirements

- Node.js 22.12+ (tested with 22.22) and npm 10+
- No backend or database

## Run locally

```bash
cd momcravings_frontend
npm install
npm start            # ng serve → http://localhost:4300
```

Alternatively, run `make start` from `MomCravingsProject/`.

| Command | Purpose |
| --- | --- |
| `npm start` | Dev server with live reload on port 4300 |
| `npm run build` | Production build → `dist/momcravings_frontend/browser` |
| `npm run build:dev` | Unoptimised build with source maps |
| `make all` | Production build with `--base-href=/MomCravings/` and copy to `export/gui/MomCravings` |

## Demo accounts (mock mode)

| Role | Email | Password |
| --- | --- | --- |
| Customer | priya@example.com | Customer@123 |
| Customer | rahul@example.com | Customer@123 |
| Admin | admin@momcravings.in | Admin@123 |

The login page has one-click buttons that fill in these credentials.

## Architecture

```
src/app/
  core/
    api/            # data-access contracts (abstract *Api classes)
      mock/         #   localStorage-backed implementations + mock-backend helpers
      http/         #   HttpClient implementations for Spring Boot (inactive while useMockApi = true)
      provide-data-access.ts   # the single mock ⇄ HTTP switch
    services/       # domain services used by components (AuthService, CartService, SettingsService, …)
    guards/         # UI-level route guards
    interceptors/   # auth token + centralised error handling
    models/         # TypeScript interfaces and request/response DTOs
    constants/      # storage keys, API paths, navigation, status labels
    data/           # seed data for the mock backend
    utils/          # dates, ids, CSV export, error normalisation
  shared/           # reusable components, pipes, directives
  layouts/          # customer layout (header/footer) and admin layout (sidebar/topbar)
  customer/         # customer pages (lazy loaded)
  admin/            # admin pages (lazy loaded under /admin)
```

How data flows: **Component → Domain service (signals, business rules) → `XxxApi` contract → Mock or HTTP implementation**.
Components never call `HttpClient` directly.

### Switching to the real backend

1. Set `useMockApi: false` and `apiBaseUrl` in `src/environments/environment*.ts`.
2. `provideDataAccess()` then binds every `XxxApi` contract to its `Http*` implementation. No component changes are needed.
3. `authTokenInterceptor` adds `Authorization: Bearer <token>` to calls to `apiBaseUrl`. `errorInterceptor` turns failures into `ApiError` (ProblemDetail-compatible) and handles 401 and 5xx responses globally.

> **Security note:** route guards (`authGuard`, `adminGuard`, `guestGuard`) only control which screens the UI shows. They are not a security boundary. The Spring Boot API must enforce authentication and role-based authorisation on every endpoint.

### Food illustrations

Dish images are flat SVG illustrations in `momcravings_frontend/public/images/foods/`: `<slug>.svg` for the main image and `<slug>-2.svg` for a close-up. `FoodItem.imageUrl` and `gallery` are plain URLs, so real photos (or admin uploads in Phase 5) can replace them without code changes. Any image that fails to load falls back to `images/food-placeholder.svg`.

### Demo coupons

| Code | Rule | Notes |
| --- | --- | --- |
| WELCOME50 | Flat ₹50 off, min ₹199 | |
| MOMLOVE10 | 10% off up to ₹60, min ₹149 | |
| THALI20 | 20% off up to ₹80, min ₹299 | |
| FESTIVE100 | Flat ₹100, min ₹499 | Expired, for testing error messages |
| SUMMER15 | 15% off | Inactive, for testing error messages |

### Resetting demo data

All mock data lives under `localStorage` keys prefixed with `mc.`. To reset it, clear site data in the browser. Bumping `SEED_VERSION` in `core/constants/storage-keys.ts` re-seeds every browser automatically.

## Build phases

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Project setup, architecture, theme, shared components, layouts, routing, mock auth + login | ✅ Done |
| 2 | Homepage, menu, lunch/dinner, food details, cart, about, contact | ✅ Done |
| 3 | Checkout, registration, forgot password, profile | ⏳ |
| 4 | My orders, subscription plans, my subscriptions | ⏳ |
| 5 | Admin dashboard and all management modules | ⏳ |
| 6 | Validation, responsiveness and testing pass | ⏳ |
| 7 | Documentation and REST API contract | ⏳ |

Routes for later phases already exist and show a placeholder page, so no link is dead in the meantime.
