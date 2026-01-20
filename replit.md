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
- **addresses**: User delivery addresses with labels, full address, city, state, pincode, coordinates (latitude/longitude)
- **nurses**: Healthcare provider profiles with specializations, ratings, and approval status (pending/approved/rejected)
- **bookings**: Service appointments linking users, nurses, and addresses
- **availability**: Nurse time slot management
- **serviceable_areas**: Geographic polygons defining service coverage zones (PostGIS with SRID 4326), managed via admin dashboard with OpenStreetMap polygon editor
- **nurse_assignments**: Links nurses to bookings with status tracking (assigned/accepted/in_progress/completed)
- **vital_records**: Patient vital signs recorded during visits (BP, pulse, temperature, SpO2, etc.)
- **care_notes**: Clinical notes added by nurses during visits
- **patient_feedback**: Post-visit ratings and comments from patients

### Key Features
- **Map-Based Address Picker**: Interactive OpenStreetMap integration with search, drag-and-drop markers, reverse geocoding, and GPS location
- **Blinkit-Style Address System**: Persistent address bar, quick switcher modal, and address guard for booking flows
- **Serviceable Areas Management**: Admin-controlled geographic polygons for defining service coverage zones
  - OpenStreetMap-based polygon editor with draw/edit/delete capabilities
  - PostGIS backend with spatial queries for point-in-polygon checks (SRID 4326)
  - Active/inactive toggle for service area management
  - **CRITICAL**: Requires running `supabase_migration_serviceable_areas.sql` in Supabase SQL Editor before use
- Multi-step booking flow with date/time selection
- Address management with manual fallback option
- Prescription upload support
- Real-time nurse matching for instant care
- Admin dashboard with booking, nurse, and service area management
- **Nurse Onboarding System**: Admin-controlled nurse registration workflow
  - Public 4-step application form (`/nurse/apply`): personal details, qualifications, location/experience, document upload
  - `nurse_applications` table stores all submitted applications separately from approved nurses
  - Admin dashboard "Applications" tab: review, approve, or reject with reasons
  - Approval creates nurse profile via `/api/admin/create-nurse-from-application`
  - Dedicated nurse login (`/nurse/login`) with phone OTP 2FA
  - Access control: nurse dashboard only accessible to approved nurses
  - **CRITICAL**: Requires running `supabase_nurse_tables.sql` in Supabase SQL Editor before use
- **Nurse Task Management**: Full job lifecycle with check-in, vitals recording, care notes, and completion
  - Geolocation-based check-in for visit verification
  - Vitals entry form (BP, pulse, temperature, SpO2, blood sugar, weight)
  - Clinical care notes documentation
- **Patient Feedback System**: Post-visit rating and comments that update nurse ratings

## External Dependencies

### Supabase (Backend-as-a-Service)
- Authentication via phone OTP (requires SMS provider like Twilio)
- PostgreSQL database with Row Level Security
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

### PostgreSQL Database
- Connected via `DATABASE_URL` environment variable
- Schema managed through Drizzle ORM migrations
- Tables mirror Supabase structure for dual-access pattern

### OpenStreetMap + Nominatim
- Interactive map-based address selection with drag-and-drop markers using OpenStreetMap tiles
- Nominatim API for geocoding and reverse geocoding (free, no API key required)
- Built-in rate limiting (1 request/second) and caching for Nominatim compliance
- Lazy-loaded to prevent SSR issues with Leaflet dependencies

### Third-Party Libraries
- `@supabase/supabase-js`: Client-side Supabase SDK
- `react-leaflet` & `leaflet`: Map components for address selection with OpenStreetMap
- `canvas-confetti`: Booking confirmation animations
- `date-fns`: Date formatting and manipulation
- `react-day-picker`: Calendar component for date selection
- `embla-carousel-react`: Service carousel functionality
- `browser-image-compression`: Client-side image compression to WebP for document uploads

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

### Setup Requirements
**CRITICAL: Before using serviceable areas feature:**
1. Run `supabase_migration_serviceable_areas.sql` in Supabase SQL Editor
   - This creates the `serviceable_areas` table with PostGIS geometry support
   - Adds spatial indexes for performance
   - Creates RPC functions for polygon operations (create, update, check serviceability)
   - Without this migration, the admin service areas tab will not function

**CRITICAL: Before using nurse onboarding/task management features:**
2. Run `supabase_nurse_tables.sql` in Supabase SQL Editor
   - Creates `nurse_applications`, `nurse_assignments`, `vital_records`, `care_notes`, `patient_feedback` tables
   - Adds status and approval fields to nurses table
   - Enables RLS policies for secure data access
   - Without this migration, nurse application/dashboard features will not function

**CRITICAL: Before using document upload feature:**
3. Run `supabase_storage_setup.sql` in Supabase SQL Editor
   - Creates `nurse-documents` storage bucket (public for MVP, protected by obscure paths)
   - Sets up RLS policies: authenticated users upload to their folder, anyone can read
   - Documents are compressed to WebP format (using browser-image-compression) before upload
   - Without this migration, document uploads in nurse applications will fail
   - **Production note**: For enhanced security, convert to private bucket with signed URLs

### Production Deployment Checklist
- [ ] Run supabase_migration_serviceable_areas.sql in production Supabase database
- [ ] Run supabase_nurse_tables.sql in production Supabase database
- [ ] Run supabase_storage_setup.sql in production Supabase database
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