# CampusRecover frontend

CampusRecover is a responsive React/Vite frontend for Renaissance University’s lost-and-found workflow. The interface uses a warm cream, oxblood and vermilion system inspired by the university’s public brand language, with official logo/campus assets centralized in `src/config/assets.js`.

## Run it

```powershell
cd client
npm install
npm run dev
```

The client starts in a self-contained demo workspace so the flows can be presented without MongoDB or Cloudinary. Demo session state is held in `sessionStorage`; no password or auth token is stored there.

The login screen includes one-click presentation accounts. The same credentials work against the seeded backend when demo mode is disabled: `RU2025000001`, `faculty.demo@renaissance.ac.in`, and `admin.demo@renaissance.ac.in`, all with password `CampusRecover!2026`.

## Connect the Express API

Create `client/.env`:

```env
VITE_DEMO_MODE=false
VITE_API_BASE_URL=http://localhost:5000/api
```

The real API mode uses Axios with `withCredentials: true` and the backend contracts already present in `server/src/routes`. API calls stay in `src/services`; temporary demo behavior is isolated in `src/services/demoApi.js`.

## Main routes

- Auth: `/login`, `/register`
- Community: `/dashboard`, `/items`, `/items/:id`, `/report/lost`, `/report/found`, `/my-reports`, `/my-claims`, `/notifications`, `/profile`
- Administration: `/admin/dashboard`, `/admin/items`, `/admin/claims`, `/admin/users`, `/admin/locations`, `/admin/handovers`, `/admin/analytics`, `/admin/audit-logs`

## Checks

```powershell
npm run lint
npm run build
```

