# immidit - On-Demand Nurse Care Platform

## Overview

immidit is a healthcare platform that connects users with certified nurses for home visits. Users can book various nursing services (IV therapy, wound care, injections, health checkups) through a mobile-first web application. The platform includes patient-facing booking flows, a nurse dashboard for job management, and an admin dashboard for oversight.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: React Context API for auth and booking state, TanStack Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom theme variables
- **Build Tool**: Vite with custom plugins for meta images and Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express
- **API Pattern**: RESTful endpoints under `/api/*`
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Schema Location**: `shared/schema.ts` (shared between client and server)

### Authentication System
- **Provider**: Supabase Auth with phone/OTP authentication
- **Flow**: Phone number → OTP verification → Profile completion (name required, age/gender optional)
- **Session**: Persisted in browser with auto-refresh
- **Row Level Security**: Enabled on all Supabase tables

### Data Models
- **profiles**: User accounts with phone, name, age, gender, blood group, role
- **addresses**: User delivery addresses with labels and coordinates
- **nurses**: Healthcare provider profiles with specializations and ratings
- **bookings**: Service appointments linking users, nurses, and addresses
- **availability**: Nurse time slot management

### Key Features
- Multi-step booking flow with date/time selection
- Address management (CRUD operations)
- Prescription upload support
- Real-time nurse matching for instant help
- Admin dashboard with booking and nurse management

## External Dependencies

### Supabase (Backend-as-a-Service)
- Authentication via phone OTP (requires SMS provider like Twilio)
- PostgreSQL database with Row Level Security
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

### PostgreSQL Database
- Connected via `DATABASE_URL` environment variable
- Schema managed through Drizzle ORM migrations
- Tables mirror Supabase structure for dual-access pattern

### Third-Party Libraries
- `@supabase/supabase-js`: Client-side Supabase SDK
- `canvas-confetti`: Booking confirmation animations
- `date-fns`: Date formatting and manipulation
- `react-day-picker`: Calendar component for date selection
- `embla-carousel-react`: Service carousel functionality

## Security & Production Readiness

### Current MVP Limitations (January 2026)
**IMPORTANT:** This MVP is for development/demo purposes. Before production deployment:

1. **Authentication & Authorization**
   - Admin endpoints (`/api/admin/*`) lack authentication middleware
   - Booking status updates (`PATCH /api/bookings/:id`) need ownership verification
   - Add session-based authentication to protect admin routes
   - Implement role-based access control (RBAC) middleware

2. **Schema Alignment**
   - Some Drizzle schema fields don't match Supabase table structure
   - Seed script (server/seed.ts) requires schema updates for proper data creation
   - Verify all column names and types match between Drizzle and Supabase

3. **Data Validation**
   - Add server-side input validation on all endpoints
   - Implement rate limiting for API routes
   - Add CSRF protection for state-changing operations

### Production Deployment Checklist
- [ ] Add authentication middleware to admin routes
- [ ] Implement proper role-based access control
- [ ] Align Drizzle and Supabase schemas completely
- [ ] Add comprehensive error logging and monitoring
- [ ] Set up proper environment variable management
- [ ] Configure CORS policies appropriately
- [ ] Add rate limiting and DDoS protection
- [ ] Implement proper session management
- [ ] Add database connection pooling
- [ ] Set up automated backups