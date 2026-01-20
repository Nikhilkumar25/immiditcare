# Data Exchange System (CareAtHome) 🔄

This document details the architecture, data flow, and communication protocols between the CareAtHome React frontend, the Express backend, and the Supabase database.

---

## 🏗️ System Architecture Overview

The system operates as a hybrid monolith where the frontend interacts with both the Express backend and Supabase directly, depending on the operation's sensitivity and role requirements.

```mermaid
graph TD
    Client[React Frontend]
    Express[Express Backend]
    Supabase[(Supabase/PostgreSQL)]
    
    Client -- "Direct Data (RLS Protected)" --> Supabase
    Client -- "Admin/Auth Operations" --> Express
    Express -- "Admin Bypass (Service Role)" --> Supabase
```

---

## 📡 Data Flow Patterns

### 1. Direct Client-Supabase (Standard UI)
Used for operations where Supabase Row-Level Security (RLS) can natively handle authorization.
- **Library**: `@supabase/supabase-js`
- **Utility**: `client/src/lib/supabase-api.ts`
- **Examples**: Fetching public nurse profiles, viewing own bookings, updating own profile.

### 2. Client-Express-Supabase (Server-Side Logic)
Used for operations requiring sensitive business logic, admin permissions, or complex data transformations.
- **Utility**: `fetch()` calls in `supabase-api.ts` to `/api/*`
- **Backend Utility**: `server/supabaseAdmin.ts` (uses `SUPABASE_SERVICE_ROLE_KEY`)
- **Examples**: Address creation (validation), admin dashboard stats, nurse application approval.

---

## 🔐 Authentication & Profile Flow

1. **Sign In**: Handled via Supabase Phone Auth (OTP).
2. **Session Persistence**: React Context updates `user` and `session` state.
3. **Profile Retrieval**: 
   - Frontend calls `/api/profile/:id` (Express).
   - Express checks if profile exists in Supabase.
   - If missing, it's auto-created with `role = 'user'`.
   - Result is returned to the frontend to populate `AuthContext`.

---

## 📊 Data Models & Shared Schema

We use **Drizzle ORM** with **Zod** to maintain type safety across the entire stack.
- **File**: `shared/schema.ts`
- **Purpose**: Defines the source of truth for all table structures and validation logic.
- **Synchronization**: `insertSchema` ensures that data sent from the client matches the backend expectation before reaching the DB.

### Key Models
- `profiles`: User identity and roles.
- `addresses`: User-saved service locations (includes serviceability check).
- `nurses`: Professional profiles, verification documents, and ratings.
- `bookings`: Central transaction record for services.
- `serviceable_areas`: Geofenced regions for operation (PostGIS).

---

## 🔄 Data Transformation

The frontend and backend handle casing differences to maintain consistency with industry standards:
- **Frontend/TypeScript**: `camelCase` (e.g., `fullName`, `createdAt`)
- **Backend/PostgreSQL**: `snake_case` (e.g., `full_name`, `created_at`)
- **Utility**: `toSnakeCase` and `toCamelCase` helpers in `client/src/lib/supabase-api.ts` handle this mapping during network exchanges.

---

## 🛠️ API Reference Summary

### User APIs
| Endpoint | Method | Action |
| :--- | :--- | :--- |
| `/api/profile/:id` | GET/PUT | Fetch or Update user profile |
| `/api/addresses/:userId` | GET/POST | Manage user service locations |
| `/api/bookings/:userId` | GET/POST | Create or View user bookings |

### Nurse & Care APIs
| Endpoint | Method | Action |
| :--- | :--- | :--- |
| `/api/nurse/profile/:pid` | GET | Fetch nurse details by Profile ID |
| `/api/nurse/:id/assignments`| GET | List assigned jobs for a nurse |
| `/api/vitals` | POST | Record patient vitals during a session |

### Admin APIs
| Endpoint | Method | Action |
| :--- | :--- | :--- |
| `/api/admin/users` | GET | Fetch all registered users |
| `/api/admin/nurses` | GET | Monitor and verify nurse profiles |
| `/api/admin/serviceable-areas`| GET/POST | Manage geofence boundaries |

---

## 🗺️ Specialized Flows

### Address Serviceability Check
1. Frontend captures Lat/Lng (via Leaflet).
2. Sends to `/api/check-serviceability` (POST).
3. Express calls Supabase RPC `check_point_serviceability`.
4. Returns `{ isServiceable: boolean, area: Object }`.

### SOS / Immediate Care
- **Context**: `SOSProvider` manages polling or real-time status.
- **Dispatch**: High-Priority matching logic on the backend to assign the "Best Fit" nurse.
