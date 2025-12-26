# Clothing Static E-commerce Site

A modern, static e-commerce website built with Next.js for selling Indian clothing.

## Features

- 🛍️ Product catalog with 20 collections and 600+ products
- 🔍 Advanced filtering and search
- 🛒 Shopping cart functionality
- 📱 Fully responsive design
- 🎨 Modern UI with Tailwind CSS
- 📄 Static site generation (SSG)

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd clothing-static
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables

Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Edit `.env.local` and add your admin email:
```env
NEXT_PUBLIC_ADMIN_EMAIL=your-email@example.com
ADMIN_EMAIL=your-email@example.com
```

**Note:** `NEXT_PUBLIC_ADMIN_EMAIL` is required for the website enquiry page to work.

### Development

Run the development server:
```bash
npm run dev
```

Open [http://localhost:4100](http://localhost:4100) in your browser.

### Build

Build for production:
```bash
npm run build
```

The static site will be generated in the `out/` directory.

## Admin Console

- Visit `http://localhost:4100/admin` to access the management console.
- Use the seeded super-admin credentials (`admin@example.com` / `DevAdmin#2024!` by default) from `prisma/seed-clothing-production.ts` on first login, then update the password immediately. Set `ADMIN_DEFAULT_PASSWORD` before seeding to override the default.
- The console surfaces platform stats, supplier onboarding queues, and shortcuts for roles, catalog, support, and finance workflows. Non-admin users are automatically redirected back to the login screen.
- The `Organizations` view lists every supplier, supports search/filtering, and lets you approve or reject onboarding dossiers inline via the existing admin APIs.
- Pagination is built into the organizations list (25 rows/page) with filters preserved in the query string.
- Append `?accountType=admin&redirectTo=/admin` to the login URL if you need to deep-link directly to the console.

## Environment Variables

For complete environment variable documentation, see **[ENV_VARIABLES.md](ENV_VARIABLES.md)**.

### Quick Setup

1. Create `.env.local` in the project root
2. Add your EmailJS configuration (see [ENV_VARIABLES.md](ENV_VARIABLES.md))
3. Add your email addresses:
   ```env
   NEXT_PUBLIC_ADMIN_EMAIL=your-admin-email@example.com
   NEXT_PUBLIC_ORG_EMAIL=your-org-email@example.com
   ADMIN_EMAIL=your-admin-email@example.com
   ADMIN_DEFAULT_PASSWORD=DevAdmin#2024!
   ```

**Note:** 
- `NEXT_PUBLIC_ADMIN_EMAIL` - Your email address for website enquiries (client-side accessible)
- `ADMIN_EMAIL` - Your email address (server-side, optional)
- `ADMIN_DEFAULT_PASSWORD` - Optional override for the seeded admin password (`DevAdmin#2024!` is used if unset)

### EmailJS Setup

This application uses EmailJS for sending emails with a simplified **2-template approach**:

1. Create an EmailJS account at https://www.emailjs.com
2. Set up an Email Service (Gmail, Outlook, etc.)
3. Create **2 email templates** (see [EMAILJS_TEMPLATE_COPY_PASTE.md](EMAILJS_TEMPLATE_COPY_PASTE.md)):
   - **Customer Template**: For contact confirmations and order confirmations
   - **Admin Template**: For website enquiry, contact notifications, and order notifications
4. Add your Service ID, Template IDs, and Public Key to `.env.local`

**See [EMAILJS_TEMPLATE_COPY_PASTE.md](EMAILJS_TEMPLATE_COPY_PASTE.md) for the simplified template setup. Templates only need `{{subject}}` and `{{body}}` parameters - the application handles all HTML formatting automatically.**

### Required Environment Variables

- `NEXT_PUBLIC_ADMIN_EMAIL` - Admin email for website enquiries
- `NEXT_PUBLIC_ORG_EMAIL` - Organization email for contact form and order notifications
- `NEXT_PUBLIC_EMAILJS_SERVICE_ID` - EmailJS Service ID
- `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` - EmailJS Public Key
- `NEXT_PUBLIC_EMAILJS_CUSTOMER_TEMPLATE_ID` - Customer template ID (for contact/order confirmations)
- `NEXT_PUBLIC_EMAILJS_ADMIN_TEMPLATE_ID` - Admin template ID (for notifications)

For all environment variables and detailed setup instructions, see **[ENV_VARIABLES.md](ENV_VARIABLES.md)**.

## Architecture

This project is designed as a **generic, modular, reusable, vendor-agnostic, configurable** foundation that can be used in multiple projects with minimal changes.

### Core Module (`src/core/`)

The core module is **completely isolated** and can be copied to any project as-is:

- **Configuration System** - Vendor-agnostic config management
- **Storage Abstraction** - Works with localStorage, sessionStorage, memory, or custom backends
- **Validation System** - Reusable validation rules
- **Error Handling** - Centralized error management
- **Dependency Injection** - Simple DI container
- **Data Source Abstraction** - Supports local files, REST API, or custom sources

**See [ARCHITECTURE.md](ARCHITECTURE.md) for complete architecture documentation.**

**See [USAGE_IN_OTHER_PROJECTS.md](USAGE_IN_OTHER_PROJECTS.md) for how to use this in other projects.**

## Project Structure

```
src/
├── core/            # Generic, reusable foundation (copy to other projects)
│   ├── config/      # Configuration management
│   ├── storage/     # Storage abstraction
│   ├── types/       # Shared type definitions
│   ├── validation/  # Validation system
│   ├── errors/      # Error handling
│   ├── di/          # Dependency injection
│   ├── data/        # Data source abstraction
│   ├── interfaces/  # Service interfaces
│   └── services/    # Base service classes
├── services/        # Business logic services
│   ├── email/       # Email service (isolated)
│   ├── contact-service.ts
│   ├── order-service.ts
│   └── ...
├── app/             # Next.js app router pages
├── components/      # Reusable React components
├── data/            # Static data files (CSV and TypeScript)
│   ├── csv/         # CSV files (legacy, not used)
│   └── *.ts         # TypeScript data files for development
├── lib/             # Utility functions
└── scripts/         # Build scripts
```

## Components

All components in `src/components/` are designed to be **framework-agnostic** and **reusable**. See [src/components/README.md](src/components/README.md) for detailed usage.

## Architecture & Reusability

This project follows a **modular, reusable architecture**:

- ✅ **Core Module** (`src/core/`) - Completely isolated, copy to any project
- ✅ **Service Layer** - Business logic with dependency injection
- ✅ **Abstract Interfaces** - Vendor-agnostic contracts
- ✅ **Configuration System** - Works with any config source
- ✅ **Storage Abstraction** - Works with any storage backend
- ✅ **Data Source Abstraction** - Works with any data source

**Key Features:**
- Zero project dependencies in core module
- Easy to test and mock
- Easy to customize for other projects
- Type-safe with full TypeScript support

**Documentation:**
- [ARCHITECTURE.md](ARCHITECTURE.md) - Complete architecture overview
- [USAGE_IN_OTHER_PROJECTS.md](USAGE_IN_OTHER_PROJECTS.md) - How to use in other projects

## Data Management

### Development Mode
- Data is loaded from TypeScript files in `src/data/*.ts`
- No external dependencies required

### Production Mode
- Data is loaded from TypeScript files in `src/data/*.ts`
- Files are bundled at build time for static export

## License

Private project

