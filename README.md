# CareAtHome (HomeCare-Nurse) 🏥

A modern, high-performance healthcare application designed for immediate and scheduled home nursing services. Built with a focus on speed, reliability, and user trust, inspired by premium service platforms like Urban Company and Snabbit.

---

## 🌟 Key Features

### 🚑 Emergency & SOS (Instant Care)
- **2-Tap Booking**: Extremely low friction SOS flow for critical nursing needs.
- **Immediate Care Matching**: Priority assignment of the nearest available nurses.
- **Real-time Tracking**: Live updates on nurse assignment and ETA.

### 📅 Scheduled Services
- **Diverse Care Categories**: Elderly care, post-operative care, IV therapy, wound dressing, and more.
- **Flexible Scheduling**: Instant slot availability for future dates.
- **Address Management**: Reusable address system with Geolocation / Leaflet integration.

### 🛡️ Admin Dashboard (Command Center)
- **Analytics Overview**: Total bookings, revenue, and user growth.
- **Nurse Lifecycle Management**: Onboarding, documentation verification, and status control.
- **Serviceable Areas**: PostGIS-powered geographic boundary management for defining service zones.
- **Booking Oversight**: Monitor and manage all active, completed, and pending bookings.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: Vanilla CSS / Tailwind CSS 4.0
- **State Management**: [TanStack Query (React Query)](https://tanstack.com/query/latest)
- **Routing**: [Wouter](https://github.com/molecula-js/wouter)
- **UI Components**: Radix UI + Framer Motion for premium animations.
- **Maps**: [Leaflet](https://leafletjs.com/) for location services.

### Backend & Database
- **Runtime**: [Node.js](https://nodejs.org/) with [Express](https://expressjs.com/)
- **Language**: TypeScript
- **Database**: [PostgreSQL (via Supabase)](https://supabase.com/)
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/)
- **Authentication**: Phone-based OTP Authentication (Supabase Auth).
- **Storage**: Supabase Storage for medical documents and profile photos.

---

## 📂 Project Structure

```text
├── client/          # Vite + React application (Customer & Admin UI)
│   ├── src/
│   │   ├── components/  # Reusable UI components (Shared between flows)
│   │   ├── pages/       # Page views (Home, Booking, Profile, Admin)
│   │   ├── lib/         # API clients, Context providers (Auth, SOS)
│   │   └── hooks/       # Custom React hooks
├── server/          # Express backend
│   ├── routes.ts    # Main API endpoint definitions
│   ├── storage.ts   # Database abstraction layer (Repository pattern)
│   └── supabaseAdmin.ts # Admin-level Supabase client
├── shared/          # Shared TypeScript types and Zod schemas
│   └── schema.ts    # Drizzle schema & validation definitions
└── supabase/        # Database migrations, seed data, and SQL functions
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [Supabase](https://supabase.com/) Account & Project

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/HomeCare-Nurse.git
   cd HomeCare-Nurse
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Environment Setup**:
   Create a `.env` file in the root directory:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   POSTGRES_URL=your_postgres_connection_string
   ```

4. **Run Database Migrations**:
   The project uses Drizzle and raw SQL for Supabase setup. Execute the scripts in `supabase/` folder (starting with `supabase-setup.sql`) in your Supabase SQL Editor.

5. **Start Development Server**:
   ```bash
   npm run dev
   ```

---

## 🔒 Security & Roles
- **Users**: Access to booking, profile management, and history.
- **Nurses**: Access to assigned jobs, vital recording, and check-in/out logic.
- **Admins**: Complete access to system-wide data and geographic boundaries.
- **RLS**: Row-Level Security is enforced across all tables to ensure data privacy.

---

## 📈 Future Roadmap
- [ ] Native Mobile App (React Native).
- [ ] Real-time Chat integration between Nurse and Patient.
- [ ] Insurance integration for direct billing.
- [ ] AI-powered nurse routing optimization.

---

## 📄 License
This project is licensed under the MIT License.
