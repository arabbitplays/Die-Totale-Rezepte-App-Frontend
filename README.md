# Die Totale Rezepte App – Frontend

A minimal React rewrite of the original Angular frontend. It talks to the
ASP.NET Core backend in [`dTRA-Backend`](../dTRA-Backend) and keeps the same
HTTP API contract and visual language (deep purple toolbar, red shopping-list
tiles, searchable recipe sidebar).

## Features

- Shopping list with searchable items and one-tap add/remove
- Recipe browser with collapsible ingredients, preparation, process and notes
- "Add to list" dialog that adds fresh ingredients automatically
- Recipe and item creator (HTTP Basic auth against the backend)
- Light and dark theme that follows the OS preference, with a toggle in the
  header (the choice is remembered per browser)
- Responsive layout with a persistent recipe sidebar on desktop and a drawer on
  mobile

## Requirements

- Node.js 22+
- A running [`dTRA-Backend`](../dTRA-Backend) at `http://localhost:8081`

## Run locally

### With Nix (optional)

The flake provides Node.js 22 and `nixpkgs-fmt`:

```bash
nix develop
npm install
npm run dev
```

### With Node.js directly

Start the backend first (see its README), for example:

```bash
cd ../dTRA-Backend
cp .env.example .env
docker compose up --build
```

Then start the frontend:

```bash
npm install
npm run dev
```

The app is served on <http://localhost:8080>. That origin is already allowed by
the backend CORS configuration (`http://localhost:8080`).

The backend credentials are configured through `DTRA_USER_USERNAME` /
`DTRA_USER_PASSWORD` in the backend environment. Use them on the **Sign In**
page to unlock the recipe creator.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8081` | Browser-facing backend URL |

Copy `.env.example` to `.env` to override the backend URL during development.
For Docker builds, pass the value as a build argument (see below).

## Scripts

```bash
npm run dev      # Vite dev server on port 8080
npm run build    # Type-check and build to dist/
npm run preview  # Preview the production build on port 8080
```

Format the flake with `nix fmt` when using the Nix dev shell.

## Docker

```bash
docker compose up --build
```

This builds the frontend with `VITE_API_BASE_URL` (default
`http://localhost:8081`) and serves it through unprivileged nginx on
<http://localhost:8080>. Override the API URL when needed:

```bash
VITE_API_BASE_URL=https://recipes.example.com docker compose up --build
```

## API contract

The client uses the same endpoints as the Angular application:

| Method | Path | Auth |
| --- | --- | --- |
| `GET` | `/recipe/getAllNames` | – |
| `GET` | `/recipe/{name}` | – |
| `POST` | `/recipe` | Basic, `ADMIN` |
| `GET` | `/item/getAllItems` | – |
| `GET` | `/item/list` | – |
| `PUT` | `/item/addItems` | – |
| `PUT` | `/item/removeItems` | – |
| `POST` | `/item` | Basic, `ADMIN` |
| `POST` | `/login` | Basic |
| `POST` | `/logout` | – |

The Basic token is kept in `sessionStorage` for the current browser session.

## Structure

```
src/
  api/           API client, types and response formatting
  auth/          Basic-auth context and protected-route helper
  components/    Layout, sidebar, dialog, autocomplete, toasts
  pages/         Shopping list, recipe, recipe creator, login
  theme/         Light/dark theme provider and persistence
```
