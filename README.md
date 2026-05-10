# Bagsakan Hub - Vendor Management System

A comprehensive vendor management system built with React, TypeScript, Supabase, and PostgreSQL.

## Features

- **User Registration & Approval Flow**: Vendors register → Admin approval → Account activation
- **Role-Based Access Control**: Admin, Staff, Vendor, Student roles with granular permissions
- **File Upload System**: Upload and manage valid IDs with secure storage
- **Payment Management**: Track stall payments with receipt uploads
- **Real-time Notifications**: Instant notifications for approvals, payments, and system alerts
- **Stall Management**: Assign and manage vendor stalls
- **Announcement System**: Broadcast important messages to users

## Tech Stack

- **Frontend**: React + TypeScript + Vite + Tailwind CSS + Shadcn/ui
- **Backend**: Supabase (Auth, Database, Storage, Realtime)
- **Database**: PostgreSQL with Row Level Security (RLS)
- **Deployment**: Vercel (Frontend) + Supabase (Backend)

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd bagsakan-hub
npm install
```

### 2. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Update `.env` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
VITE_SUPABASE_PROJECT_ID=your-project-id
```

### 3. Database Setup

#### Option A: Using Supabase CLI (Recommended for development)

```bash
# Install Supabase CLI
npm install -g supabase  # or download from GitHub releases

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-id

# Start local Supabase (includes PostgreSQL)
supabase start

# Apply migrations
supabase db reset
```

#### Option B: Manual Setup via Supabase Dashboard

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor
3. Copy and run each migration file from `supabase/migrations/` in order
4. Create storage buckets: `valid-ids` and `receipts`

### 4. Development

```bash
npm run dev
```

Visit `http://localhost:5173` (or your configured port)

### 5. Production Deployment

#### Frontend (Vercel)

1. Connect your GitHub repo to Vercel
2. Add environment variables in Vercel dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy automatically on push

#### Backend (Supabase)

Your backend is already deployed with Supabase. Just ensure:

- Migrations are applied
- Storage buckets exist
- RLS policies are active

## Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/              # Page components
├── services/           # API service functions
│   ├── authService.ts      # Authentication
│   ├── userService.ts      # User management
│   ├── adminService.ts     # Admin functions
│   ├── paymentService.ts   # Payment handling
│   ├── fileService.ts      # File uploads
│   └── notificationService.ts # Notifications
├── integrations/       # External integrations
│   └── supabase/       # Supabase client & types
├── contexts/           # React contexts
├── hooks/              # Custom hooks
└── lib/                # Utilities

supabase/
├── config.toml         # Supabase configuration
├── migrations/         # Database schema & functions
└── seed.sql           # Sample data (optional)
```

## Database Schema

### Core Tables

- **profiles**: Extended user information (approved users only)
- **user_roles**: User role assignments
- **permissions**: RBAC permission matrix
- **vendor_requests**: Pending account approvals
- **stalls**: Stall information and assignments
- **payments**: Payment records with receipts
- **announcements**: System announcements
- **notifications**: User notifications
- **user_valid_ids**: Uploaded valid ID files

### Key Features

#### Account Approval Flow

1. User registers → creates `vendor_requests` record
2. Admin reviews in dashboard
3. Admin approves → creates `profiles` + `user_roles`
4. User can now login

#### File Upload Security

- Images only (max 5MB)
- Max 2 IDs per user
- Secure storage with RLS
- Automatic cleanup on account changes

#### Payment Processing

- Multiple payment methods (GCash, Maya, Bank Transfer)
- Receipt upload and storage
- Admin approval workflow
- Transaction history

## API Usage Examples

### Authentication

```typescript
import { authService } from "@/services";

// Register (creates pending request)
await authService.register({
  email: "vendor@example.com",
  password: "password123",
  fullName: "John Doe",
  businessName: "Doe Enterprises",
});

// Login (only approved users)
await authService.login("vendor@example.com", "password123");
```

### File Upload

```typescript
import { fileService } from "@/services";

// Upload valid ID
await fileService.uploadValidId(imageFile);

// Get user's IDs
const ids = await fileService.getValidIds();
```

### Payments

```typescript
import { paymentService } from "@/services";

// Create payment
await paymentService.createPayment({
  stallId: "stall-uuid",
  amount: 1500.0,
  periodMonth: 4,
  periodYear: 2024,
  paymentMethod: "gcash",
  referenceNumber: "GC123456789",
});

// Upload receipt
await paymentService.uploadReceipt(paymentId, receiptFile);
```

### Admin Functions

```typescript
import { adminService } from "@/services";

// Approve vendor request
await adminService.approveRequest(requestId);

// Approve payment
await adminService.approvePayment(paymentId);
```

## Security Features

- **Row Level Security (RLS)**: All tables protected
- **JWT Authentication**: Secure token-based auth
- **Role-Based Access**: Granular permissions
- **Input Validation**: Server-side validation
- **File Upload Security**: Type and size restrictions
- **SQL Injection Prevention**: Parameterized queries

## Development Tools

### Local Development

```bash
# Start local Supabase stack
supabase start

# View local Supabase dashboard
# Visit: http://127.0.0.1:54323

# Reset database with fresh migrations
supabase db reset

# Stop local stack
supabase stop
```

### Docker (Alternative local setup)

```bash
# Start PostgreSQL + PgAdmin
docker-compose up -d

# Access PgAdmin at http://localhost:8081
# Email: admin@bagsakan.com
# Password: admin123
```

## Deployment Checklist

- [ ] Supabase project created
- [ ] Environment variables configured
- [ ] Migrations applied
- [ ] Storage buckets created (`valid-ids`, `receipts`)
- [ ] RLS policies active
- [ ] Vercel project connected
- [ ] Production environment variables set
- [ ] Domain configured (optional)

## Troubleshooting

### Common Issues

**"Account not yet approved"**

- Admin needs to approve your vendor request
- Check notifications for status updates

**"Permission denied"**

- Ensure your user has the correct role
- Check RLS policies in Supabase dashboard

**File upload fails**

- Check file type (images only)
- Ensure file size < 5MB
- Verify storage bucket exists

**Database connection issues**

- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Check if using local vs production Supabase

## Setting Up Admin & Staff Accounts

### Default Accounts

The system includes these pre-configured accounts:

**Admin Account:**

- Email: `admin@stallhub.com`
- Password: `Admin_Stall2026`
- Role: Administrator (full access)

**Staff Accounts:**

- Email: `1staff@stallhub.com` / Password: `1Staff_Stall2026`
- Email: `2staff@stallhub.com` / Password: `2Staff_Stall2026`
- Email: `3staff@stallhub.com` / Password: `3Staff_Stall2026`
- Role: Staff (limited admin access)

### Setup Instructions

1. **Create Users in Supabase:**
   - Go to your Supabase project dashboard
   - Navigate to **Authentication** → **Users**
   - Click **"Add User"** for each account
   - Enter email and password as listed above
   - **Important:** Uncheck "Auto-confirm user" if you want manual approval

2. **Get User IDs:**
   - After creating users, click on each user to see their details
   - Copy the **UUID** (id) for each user

3. **Run Seed Script:**
   - Go to **SQL Editor** in Supabase dashboard
   - Copy the contents of `supabase/seed_accounts.sql`
   - Replace the placeholder UUIDs with actual user IDs:
     ```sql
     admin_id UUID := 'actual-admin-uuid-here';
     staff1_id UUID := 'actual-staff1-uuid-here';
     -- etc.
     ```
   - Run the script

4. **Verify Setup:**
   - Users can now login with their credentials
   - Admin has full access to approve vendors and manage everything
   - Staff can view and update stalls and payments

### Alternative: Using Supabase CLI

If you have Supabase CLI installed:

```bash
supabase db reset  # This will run all migrations including seeds
```

But manual setup via dashboard is recommended for production.

- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
