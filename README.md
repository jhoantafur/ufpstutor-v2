# UFPS Tutor Frontend

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

````bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```bash

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Backend API Routing

The frontend communicates with the FastAPI backend (default at `http://localhost:8000`) using a configurable base URL and a reverse proxy via Next.js rewrites.

### Environment Variables

Create / update `.env` in the project root:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
# Optional: used only by the Next.js server for rewrite target (falls back to public var)
API_INTERNAL_BASE_URL=http://localhost:8000
````

`NEXT_PUBLIC_API_BASE_URL` is exposed to the browser for absolute fetches. `API_INTERNAL_BASE_URL` lets the server point to a different internal address (e.g. `http://backend:8000` in Docker) while still exposing a stable relative path to the client.

### Rewrites

All client calls can use relative paths beginning with `/api/...`. The Next.js config (`next.config.ts`) rewrites them to the configured backend host.

Example:

```ts
fetch("/api/users"); // -> http://localhost:8000/users
```

### API Client Helper

Use the helper at `src/lib/api-client.ts` for consistent calls:

```ts
import { apiFetch } from "@/src/lib/api-client";

const users = await apiFetch("/users");
```

It supports JSON by default and query parameter construction.

### HTTP Layer (No Axios)

The project intentionally avoids Axios. All requests use native `fetch` wrapped by `apiFetch` plus React Query (`@tanstack/react-query`) for caching, mutations, retries and status management.

Benefits:

- Smaller dependency surface
- Streaming & native AbortController by default
- Unified error formatting (`getApiErrorMessage` helper)

If you need advanced features (upload progress, etc.) consider extending `apiFetch` instead of re‑adding Axios.

By default (in the browser) `apiFetch` rewrites relative paths through `/api` to avoid CORS. On the server (SSR/Route Handlers) it will call the backend directly unless you pass `useProxy: true`.

Force absolute backend call:

```ts
await apiFetch("/tutorias", { useProxy: false });
```

Force proxy even on server:

```ts
await apiFetch("/tutorias", { useProxy: true });
```

### Deployment Notes

Set the environment variables in your hosting provider. For production you might have:

```bash
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
API_INTERNAL_BASE_URL=https://api.example.com
```

If you terminate TLS at a load balancer but access the backend over an internal network, point `API_INTERNAL_BASE_URL` to the internal address.

## Asignaturas & Profesor Assignment

The admin interface now supports assigning and unassigning profesores to asignaturas.

### Backend Endpoints

Implemented in FastAPI (`app/controllers/asignaturas.py`, `app/controllers/users.py`):

- `GET /asignaturas/` – list asignaturas
- `POST /asignaturas/` – create asignatura `{ nombre_asignatura }`
- `PUT /asignaturas/{id}` – update asignatura `{ nombre_asignatura }`
- `DELETE /asignaturas/{id}` – delete asignatura
- `GET /asignaturas/{id}/profesores` – list profesores assigned to asignatura
- `POST /asignaturas/{id}/profesores` – assign profesor `{ id_profesor }` (idempotent)
- `DELETE /asignaturas/{id}/profesores/{id_profesor}` – unassign profesor
- `GET /users/profesores` – list all users whose role name is `PROFESOR`

### Schemas Added

- `ProfesorAsignado` – lightweight user projection for assignment list
- `AsignarProfesorRequest` – request body for assignment

### Frontend Behavior

File: `src/app/admin/asignaturas/page.tsx`

- Uses `@tanstack/react-query` for caching asignaturas and profesores (`asignaturas`, `profesores` query keys)
- On load, fetches asignaturas and then parallel fetches assigned profesores per asignatura
- "Asignar profesores" opens a sheet with checkboxes for all profesores
- Saving computes a diff: new assignments (POST) and removals (DELETE) executed in parallel
- Local state is updated after persistence; React Query cache for asignaturas invalidated on create/edit/delete

### Extending Realtime

If you later add pagination or search:

1. Add query params to backend endpoints (e.g. `?q=` or `?limit=`)
2. Extend `apiFetch` call building a query string
3. Include params in React Query `queryKey` (e.g. `['asignaturas', { q, page }]`) to scope cache entries properly

### Error Handling

All mutations log normalized errors via `getApiErrorMessage`. To surface UI toasts integrate a toast component and show messages inside `onError` handlers of mutations.

### Future Ideas

- Optimistic updates for assignment diff (currently waits for network)
- Role filter dropdown (e.g. multi-role assignment if needed later)
- Batch endpoint for assignment to reduce round trips

## Realtime Notifications (WebSocket)

The notifications system connects to the backend via WebSocket at `/ws/notifications` using a base URL that can differ from the REST base.

### Environment Variable

```
NEXT_PUBLIC_WS_BASE_URL=https://ufpstutorbe.onrender.com
# Optional overrides (fallback discovery will try common paths if unset)
# NEXT_PUBLIC_WS_NOTIFICATIONS_PATH=/ws/notifications
# NEXT_PUBLIC_WS_TOKEN_PARAM=token
```

If not set, it falls back to `NEXT_PUBLIC_API_BASE_URL`. The provider builds a `ws://` or `wss://` URL automatically.

### Location

Implementation: `src/components/notifications-provider.tsx`

### Auth

Token is appended as a query param `?token=...` (improvement idea: upgrade to an `Authorization` subprotocol or JWT inside a short-lived signed URL).

### Reconnect Strategy

Exponential backoff capped at 15s; idempotent listener that restores after transient network failures.

### Extending

Add ping/pong or heartbeat if server introduces idle timeouts; consider moving to a dedicated `/ws` module with a small wrapper for reuse if more channels are added.

## Profesor: Gestión de Disponibilidad (Horarios)

Los profesores ya NO pueden crear/editar/eliminar asignaturas. Solo pueden:

- Ver la lista de asignaturas que el administrador les asignó (`/teacher/asignatura`)
- Ir a la pantalla de horarios (`/teacher/disponibilidad?asignatura=<id>`) para crear/eliminar franjas de disponibilidad por asignatura

### Frontend

- `src/app/teacher/asignatura/page.tsx` ahora es solo lectura y muestra un botón "Gestionar horario" que dirige a la nueva página.
- Nueva página: `src/app/teacher/disponibilidad/page.tsx` con React Query para listar, crear y eliminar disponibilidad.
- Hooks reutilizables en `src/hooks/useDisponibilidad.ts` (`useDisponibilidad`, `useCreateDisponibilidad`, `useDeleteDisponibilidad`).

### Backend Endpoints Utilizados

- `GET /asignaturas/profesor/{id_profesor}` – lista asignaturas asignadas al profesor
- `GET /disponibilidad/asignatura/{id_asignatura}/profesor/{id_profesor}` – lista franjas
- `POST /disponibilidad/` – crea franja `{ id_profesor, id_asignatura, dia_semana, hora_inicio, hora_fin }`
- `DELETE /disponibilidad/{id}` – elimina franja

### Decisiones

- Se reemplazó Axios por el cliente estándar `apiFetch` para consistencia.
- Cache keys: `['profesor','asignaturas', userId]` y `['disponibilidad', id_profesor, id_asignatura]` para evitar colisiones y permitir invalidaciones precisas.
- Edición de franjas IMPLEMENTADA (PUT) con validaciones de solapamiento y formato.

### Edición y Validación (Implementado)

- Backend: endpoint `PUT /disponibilidad/{id}` agregado.
- Hook adicional: `useUpdateDisponibilidad` en `src/hooks/useDisponibilidad.ts`.
- Lógica pura de validación y normalización en `src/lib/availability-utils.ts`:
  - `normalizeTime` fuerza formato `HH:MM:SS`.
  - `normalizeDay` valida día (`LUNES`..`DOMINGO`).
  - `detectOverlap` / `willCauseOverlap` previenen solapamientos (intervalos semi‑abiertos `[inicio, fin)`).
- UI: al editar una fila se precargan valores y se muestran en el formulario; guardar decide entre crear o actualizar según exista `editing`.
- Reglas de validación antes de mutar:
  - Hora inicio < hora fin
  - No solapa con otra franja existente (excluyendo la que se edita)
  - Día válido

### Pruebas

- Se añadió Vitest (`vitest.config.ts`) con pruebas unitarias en `src/lib/availability-utils.test.ts`.
- PostCSS/Tailwind se desactiva automáticamente en entorno de test para aislar lógica.

### Posibles Mejoras Futuras

- Pickers de hora (componente UI) en vez de inputs de texto.
- Toasts de feedback en errores de mutación.
- Validación de solapamiento también en el backend para defensa adicional.
- Soporte de duplicar franja a otro día rápidamente.
