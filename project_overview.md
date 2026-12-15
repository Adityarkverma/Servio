# Servio — Project Overview

Servio is a full-stack AI-powered recipe discovery and smart pantry management web application. It combines a Next.js App Router frontend with an Express.js + Drizzle ORM (Neon PostgreSQL) backend, integrating Google Gemini AI for pantry image scanning and recipe generation, TheMealDB for curated meal browsing, and Unsplash for recipe imagery.

---

## Architecture & Tech Stack

| Layer                  | Technology                                                                                                                                                                                                                 |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**           | Next.js `16.4.5` (App Router, Turbopack), React `19.3.0`, Tailwind CSS v4, `next-themes` (Light/Dark mode), shadcn / `@base-ui/react`, `lucide-react`, `sonner`, `react-dropzone`, `react-spinners`, `@react-pdf/renderer` |
| **Backend**            | Express `5.3.0` (ES Modules), Node.js, `cors`, `cookie-parser`, `dotenv`                                                                                                                                                   |
| **Database & ORM**     | PostgreSQL via `@neondatabase/serverless` & Drizzle ORM `0.45.4` (`drizzle-kit`)                                                                                                                                           |
| **Authentication**     | Custom JWT (`jsonwebtoken`) stored in HTTP-only cookie (`servio_session`), `bcryptjs` for password hashing, `google-auth-library` for Google OAuth 2.0                                                                     |
| **AI & External APIs** | `@google/generative-ai` (Gemini Vision & text generation, e.g. `gemini-3.5-flash-lite`), TheMealDB API (with in-memory TTL cache), Unsplash Search API                                                                     |

---

## Repository Structure

```text
Servio/
├── backend/
│   ├── drizzle.config.js           # Drizzle Kit config (PostgreSQL)
│   ├── package.json                # Backend dependencies & scripts (dev, start, db:push, db:studio)
│   ├── server.js                   # Express app entrypoint, CORS, JSON (10mb limit), route mounting
│   └── src/
│       ├── config/db.js            # Neon + Drizzle database connection
│       ├── controllers/
│       │   ├── auth.controller.js      # Register, login, Google OAuth, profile, password, delete account
│       │   ├── mealdb.controller.js    # TheMealDB proxy with in-memory TTL caching
│       │   ├── pantry.controller.js    # Pantry CRUD + Gemini Vision image scanning
│       │   └── recipe.controller.js    # AI recipe generation, pantry suggestions, saved recipes
│       ├── db/schema.js            # Drizzle PostgreSQL schema & relations
│       ├── middlewares/auth.middleware.js # `requireAuth` JWT cookie verification
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── mealdb.routes.js
│       │   ├── pantry.routes.js
│       │   └── recipe.routes.js
│       └── utils/auth.js           # Auth helpers (JWT, cookies, etc.)
└── frontend/
    ├── next.config.mjs             # Next.js config (TheMealDB & Unsplash remote image patterns, Turbopack CSS)
    ├── package.json                # Frontend dependencies & scripts (dev, build, start, lint)
    ├── proxy.js                    # Route protection middleware checking `servio_session` cookie
    ├── app/
    │   ├── favicon.ico             # App favicon generated from Servio logo
    │   ├── layout.js               # Root layout with ThemeProvider, AuthProvider, Header, and Footer
    │   ├── page.jsx                # Landing / home page
    │   ├── globals.css             # Tailwind v4 global styles & dark theme tokens
    │   ├── (auth)/                 # Sign-in and sign-up catch-all routes
    │   ├── (main)/                 # Authenticated app pages
    │   │   ├── dashboard/page.jsx  # Recipe discovery dashboard
    │   │   ├── pantry/page.jsx     # Pantry inventory & AI image scanner
    │   │   ├── pantry/recipes/page.jsx # Recipes suggested from pantry ingredients
    │   │   ├── recipe/page.jsx     # Individual recipe view (DB or AI-generated) with PDF export
    │   │   └── recipes/            # Browse by category & cuisine
    │   │       ├── category/[category]/
    │   │       ├── cuisine/[cuisine]/
    │   │       └── page.jsx        # Saved recipes collection
    │   └── profile/page.jsx        # User profile, password & account management
    ├── components/
    │   ├── AddToPantryModal.jsx    # Modal for adding pantry items
    │   ├── Header.jsx              # Top navigation header
    │   ├── HowToCookModal.jsx      # AI recipe search modal
    │   ├── ImageUploader.jsx       # Drag-and-drop image uploader (`react-dropzone`)
    │   ├── RecipeCard.jsx          # Recipe preview card
    │   ├── RecipeGrid.jsx          # Grid layout for recipes
    │   ├── RecipePDF.jsx           # Downloadable PDF recipe generator
    │   ├── ThemeProvider.jsx       # `next-themes` provider for Light/Dark mode
    │   ├── auth/                   # `SignIn.jsx`, `SignUp.jsx`, `index.jsx` (`UserButton` with Light/Dark theme switcher above Manage account)
    │   └── ui/                     # Reusable UI primitives (badge, button, card, dialog, sonner, tabs, UserDropdown)
    ├── context/auth-context.jsx    # React AuthProvider syncing with `/api/auth/me`
    ├── hooks/use-fetch.js          # Client data-fetching hook
    ├── lib/                        # API client helpers (`mealdb.js`, `pantry.js`, `recipe.js`, `data.js`, `utils.js`)
    └── public/                     # Static assets (`servio_logo.webp` with transparent background, `pasta-dish.png`)
```

---

## Database Schema (`backend/src/db/schema.js`)

- **`users`**: `id` (UUID), `email` (unique), `passwordHash`, `googleId` (unique), `authProvider` (default `"email"`), `firstName`, `lastName`, `imageUrl`, `subscriptionTier` (`"free"` | `"pro"`), `createdAt`, `updatedAt`.
- **`recipes`**: `id` (UUID), `author` (FK -> `users.id`), `title`, `description`, `cuisine` (enum of 22 cuisines), `category` (enum: `breakfast`, `lunch`, `dinner`, `snack`, `dessert`), `ingredients` (JSONB), `instructions` (JSONB), `imageUrl`, `isPublic`, `prepTime`, `cookTime`, `servings`, `nutrition` (JSONB), `tips` (JSONB), `substitutions` (JSONB), `createdAt`, `updatedAt`.
- **`pantryItems`**: `id` (UUID), `name`, `quantity`, `imageUrl`, `owner` (FK -> `users.id`), `createdAt`, `updatedAt`.
- **`savedRecipes`**: `id` (UUID), `user` (FK -> `users.id`), `recipe` (FK -> `recipes.id`), `savedAt`.

---

## Backend API Endpoints

### Auth (`/api/auth`)

- `POST /register` — Email/password registration
- `POST /login` — Email/password login
- `GET /google` & `GET /google/callback` — Google OAuth 2.0 flow
- `GET /me` — Current authenticated user (`requireAuth`)
- `POST /logout` — Clear session cookie
- `PATCH /profile` — Update user profile (`requireAuth`)
- `PATCH /password` — Change password (`requireAuth`)
- `DELETE /account` — Delete account (`requireAuth`)

### Meals (`/api/meals` — TheMealDB Proxy)

- `GET /recipe-of-the-day` — Random meal cached for 24 hours
- `GET /categories` — Meal categories
- `GET /areas` — Meal cuisines/areas
- `GET /category/:category` — Meals filtered by category
- `GET /area/:area` — Meals filtered by cuisine/area

### Pantry (`/api/pantry` — All routes require `requireAuth`)

- `GET /` — List user's pantry items
- `POST /` — Add a single pantry item
- `POST /bulk` — Bulk save items to pantry
- `POST /scan` — Scan a pantry/fridge photo (base64/data URL) via Gemini Vision to extract ingredients and estimated quantities
- `PATCH /:id` — Update a pantry item
- `DELETE /:id` — Delete a pantry item

### Recipes (`/api/recipes` — All routes require `requireAuth`)

- `GET /saved` — Get user's saved recipe collection
- `POST /get-or-generate` — Look up recipe by normalized title in PostgreSQL, or generate it with Gemini + fetch an Unsplash image and store it
- `POST /pantry-suggestions` — Generate recipe suggestions based on current pantry ingredients
- `POST /:id/save` — Save a recipe to user's collection
- `DELETE /:id/save` — Remove a recipe from user's collection

---

## Running Locally

### 1. Backend

```bash
cd backend
npm install
# Configure backend/.env (PORT, CLIENT_URL, DATABASE_URL, JWT_SECRET, GEMINI_API_KEY, UNSPLASH_ACCESS_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)
npm run db:push   # Push Drizzle schema to PostgreSQL
npm run dev       # Starts Express server with nodemon
```

### 2. Frontend

```bash
cd frontend
npm install
# Configure frontend/.env.local (e.g., NEXT_PUBLIC_API_URL=http://localhost:5000)
npm run dev       # Starts Next.js dev server on http://localhost:3000
```
