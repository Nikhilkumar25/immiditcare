# Supabase Setup Guide

## Overview
The immidit app now uses Supabase for authentication and database, with Row Level Security (RLS) to protect user data.

## Setup Steps

### 1. Run the SQL Setup Script

Copy the contents of `supabase-setup.sql` and run it in your Supabase SQL Editor:
1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Create a new query
4. Paste the entire contents of `supabase-setup.sql`
5. Run the query

This will:
- Create tables: `profiles`, `addresses`, `nurses`, `bookings`
- Enable Row Level Security on all tables
- Set up RLS policies so users can only access their own data
- Insert sample nurse data

### 2. Enable Phone Authentication

1. Go to Authentication → Providers in your Supabase dashboard
2. Enable "Phone" auth provider
3. Configure an SMS provider (Twilio recommended):
   - Add your Twilio Account SID
   - Add your Twilio Auth Token
   - Add your Twilio Phone Number

### 3. Environment Variables

The app already has these configured:
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anon/public key

## How It Works

### Authentication Flow
1. User enters phone number on login screen
2. Supabase sends OTP via SMS
3. User verifies OTP
4. Session is persisted in browser (auto-refresh on page reload)
5. Profile is auto-created in `profiles` table on first login

### Data Security (RLS)
- **Profiles**: Users can only view/update their own profile
- **Addresses**: Users can only view/create/update their own addresses
- **Nurses**: Anyone can view available nurses (public read)
- **Bookings**: Users can only view/create/update their own bookings

### Booking Flow
1. User selects service, date/time, address
2. Available nurse is auto-assigned from `nurses` table
3. Booking is created directly in Supabase `bookings` table
4. User can view their bookings on "My Bookings" page
5. Payment happens after service completion (pay-later model preserved)

## Testing

1. **Login**: Use a real phone number that can receive SMS
2. **Book Service**: 
   - Select any service from home page
   - Choose date/time
   - Confirm address
   - Review and confirm booking
3. **View Bookings**: Go to "My Bookings" to see your confirmed booking

## Database Schema

### profiles
- `id` (UUID) - References auth.users.id
- `phone` (TEXT)
- `name` (TEXT)
- `email` (TEXT)
- `role` (TEXT) - Default: 'user'

### bookings
- `id` (UUID)
- `user_id` (UUID) - References profiles.id
- `nurse_id` (UUID) - References nurses.id
- `service_name` (TEXT)
- `scheduled_date` (TIMESTAMPTZ)
- `scheduled_time` (TEXT)
- `total_price` (INTEGER)
- `status` (TEXT) - 'pending', 'confirmed', 'in-progress', 'completed', 'cancelled'
- And more fields...

### nurses
- `id` (UUID)
- `name` (TEXT)
- `phone` (TEXT)
- `experience` (TEXT)
- `specializations` (TEXT[])
- `rating` (TEXT)
- `verified` (BOOLEAN)
- `available` (BOOLEAN)

## Admin Account Setup

After running the SQL script and creating your first account:

1. Sign up with your phone number through the app
2. Complete the profile (name, age, gender optional)
3. Go to Supabase SQL Editor and run:
   ```sql
   UPDATE profiles 
   SET role = 'admin' 
   WHERE phone = '+919999999999';  -- Replace with your phone number
   ```
4. Refresh the app - you now have access to `/admin` dashboard

## Troubleshooting

**Login not working?**
- Check that Phone auth is enabled in Supabase
- Verify SMS provider is configured correctly
- Check browser console for errors

**Can't create bookings?**
- Verify RLS policies are set up correctly
- Check that sample nurses exist in the database
- Ensure user is logged in (check auth context)

**Bookings not showing?**
- Verify the booking was created (check Supabase Table Editor)
- Ensure RLS policy allows user to read their own bookings
- Check browser console for errors

**Address CRUD not working?**
- Verify RLS policies allow users to manage their own addresses
- Check that user is logged in
- Ensure addresses table was created properly