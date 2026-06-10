# Infrastructure Summary: RapihDigital

RapihDigital is built on a modern, scalable TypeScript stack designed for high availability and rapid deployment. The architecture emphasizes a hybrid data strategy, custom route protection, and automated CI/CD workflows.

## 1. Core Application Stack
*   **Frontend Framework**: **Next.js 16.2.7** utilizing the App Router architecture for optimized server-side rendering and routing.
*   **Language**: **TypeScript** for end-to-end type safety and maintainability.
*   **UI & Styling**: **Tailwind CSS 4** with **PostCSS** for utility-first styling, complemented by **Lucide-React** for iconography.
*   **State & Theme**: Integrated with `next-themes` for robust dark/light mode support.

## 2. Data Persistence & Backend Logic
The system employs a **Hybrid Persistence Layer** to ensure functionality across different environments:
*   **Primary Database**: **Supabase** (PostgreSQL) interfaced via `@supabase/supabase-js`. This handles real-time data for orders, users, and administrative logs.
*   **Fallback Storage**: A local filesystem-based JSON database (`db.json`) acts as a failover or local development shim when Supabase credentials are not provided (implemented in `src/lib/db.ts`).
*   **Server Actions & API**: Custom API routes and Server Actions manage core business logic, including order processing and admin statistics.

## 3. Security & Middleware
*   **Route Protection**: Implemented via a centralized proxy layer (`src/proxy.ts`) that enforces authentication for sensitive `/admin` routes.
*   **Authentication**: Secure session-based authentication using HTTP-only cookies (`admin-session`) for the administrative portal, managed through server actions.

## 4. Integrations & Services
*   **Payment Gateway**: A modular QRIS simulation engine (`src/lib/payment.ts`) designed for easy transition to production providers like Midtrans or Xendit.
*   **Communication**: Integrated WhatsApp click-to-chat API for lead capture and automated booking confirmations.
*   **Analytics**: Centralized tracking wrapper (`src/lib/analytics.ts`) supporting **Google Analytics 4 (GA4)** and **Meta Pixel**.

## 5. DevOps & Deployment
*   **Hosting**: Optimized for the **Vercel** edge platform.
*   **CI/CD**: Fully automated deployment pipeline via **GitHub Actions**. Pushes to the `main` branch trigger automated builds and production releases using the Vercel CLI.
*   **Environment Management**: Strict environment variable enforcement for sensitive keys (Supabase Service Role, Vercel IDs).

## 6. Project Architecture
```text
src/
├── app/          # Next.js App Router (Pages, API, Actions)
├── components/   # Modular UI components & Admin dashboards
├── lib/          # Centralized business logic (DB, Payments, Analytics)
└── proxy.ts      # Route protection & Middleware logic
```
