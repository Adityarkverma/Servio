# Servio — AI Recipe Discovery & Smart Pantry Platform

Servio is a full-stack AI-powered recipe discovery and smart pantry management web application. Users can scan their fridge or pantry using Google Gemini Vision, get personalized recipe suggestions based on available ingredients, explore world cuisines and categories aggregated from multiple recipe APIs, generate step-by-step recipes on demand, export recipes as PDFs, and switch seamlessly between Light and Dark themes.

---

## Key Features

- **AI Pantry Scanner:** Snap or upload a photo of your fridge/pantry and automatically extract ingredients with estimated quantities using Google Gemini Vision.
- **What Can I Cook? (Smart Suggestions):** Generate recipe recommendations tailored to your current pantry inventory, complete with match percentage and missing ingredients.
- **On-Demand AI Recipe Generation:** Search or select any dish to retrieve it from PostgreSQL or generate full step-by-step instructions, nutrition breakdown, cooking tips, and ingredient substitutions via Gemini + Unsplash.
- **Multi-Source Cuisine & Category Explorer:** Browse global cuisines and meal categories powered by TheMealDB, DummyJSON Recipes, Forkify v2, and your PostgreSQL recipe database.
- **Digital Cookbook & PDF Export:** Save favorite recipes to your personal collection and export formatted recipe cards as downloadable PDFs.
- **Authentication & Account Management:** Email/password and Google OAuth 2.0 authentication with HTTP-only JWT cookies, profile photo upload/URL editor, password management, and password-verified account deletion.
- **Light & Dark Mode:** Built-in theme switcher in the user menu with persistent Light/Dark mode support across all pages.

---

## Tech Stack

| Layer                  | Technologies                                                                                                                                                               |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**           | Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, `next-themes`, shadcn / `@base-ui/react`, `lucide-react`, `react-dropzone`, `@react-pdf/renderer`, `sonner` |
| **Backend**            | Express 5 (ES Modules), Node.js, `cors`, `cookie-parser`, `dotenv`                                                                                                         |
| **Database & ORM**     | Neon Serverless PostgreSQL, Drizzle ORM (`drizzle-kit`)                                                                                                                    |
| **Authentication**     | JWT (`jsonwebtoken`) in HTTP-only cookies, `bcryptjs`, Google OAuth 2.0 (`google-auth-library`)                                                                            |
| **AI & External APIs** | Google Gemini AI (`@google/generative-ai`), TheMealDB, DummyJSON Recipes, Forkify v2, Unsplash API                                                                         |

---

## Project Structure

```text
Servio/
├── backend/
│   ├── .env.example
│   ├── drizzle.config.js
│   ├── package.json
│   ├── server.js
│   └── src/
│       ├── config/db.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── mealdb.controller.js
│       │   ├── pantry.controller.js
│       │   └── recipe.controller.js
│       ├── db/schema.js
│       ├── middlewares/auth.middleware.js
│       ├── routes/
│       └── utils/auth.js
├── frontend/
│   ├── .env.example
│   ├── next.config.mjs
│   ├── package.json
│   ├── proxy.js
│   ├── app/
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.js
│   │   ├── page.jsx
│   │   ├── (auth)/
│   │   ├── (main)/
│   │   │   ├── dashboard/page.jsx
│   │   │   ├── pantry/page.jsx
│   │   │   ├── pantry/recipes/page.jsx
│   │   │   ├── recipe/page.jsx
│   │   │   └── recipes/
│   │   └── profile/page.jsx
│   ├── components/
│   ├── context/auth-context.jsx
│   ├── hooks/use-fetch.js
│   ├── lib/
│   └── public/
├── .gitignore
├── project_overview.md
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (e.g., [Neon](https://neon.tech))
- API keys for Google Gemini (`GEMINI_API_KEY`), Unsplash (`UNSPLASH_ACCESS_KEY`), and Google OAuth 2.0 (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Fill in your credentials in backend/.env
npm run db:push
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local

npm run dev
```
