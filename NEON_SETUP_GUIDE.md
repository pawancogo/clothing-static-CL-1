# Neon.tech Database Setup Guide

Complete step-by-step guide for setting up PostgreSQL with Neon.tech for your e-commerce website.

## 🎯 Why Neon?

- ✅ **3GB free storage** (more than Supabase's 500MB)
- ✅ **Serverless PostgreSQL** - Auto-scales, pay only for what you use
- ✅ **Branching** - Create database branches for testing
- ✅ **Great for Next.js** - Optimized for serverless functions
- ✅ **No credit card required** for free tier

## 📋 Step-by-Step Setup

### Step 1: Create Neon Account & Project

1. Go to **https://neon.tech**
2. Click **"Sign Up"** (you can use GitHub, Google, or email)
3. After signing in, click **"Create a project"**
4. Fill in the project details:
   - **Project name**: `clothing-store` (or your preferred name)
   - **Region**: Choose closest to your users (e.g., `US East (Ohio)`)
   - **PostgreSQL version**: Use the latest (15 or 16)
5. Click **"Create project"**
6. Wait ~30 seconds for database provisioning

### Step 2: Get Connection String

1. Once your project is created, you'll see the **Dashboard**
2. Look for the **"Connection string"** section
3. You'll see a connection string that looks like:
   ```
   postgresql://username:password@ep-xxx-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. Click **"Copy"** to copy the connection string

### Step 3: Configure Environment Variables

#### For Local Development

Add to your `.env.local` file:

```env
DATABASE_URL="postgresql://username:password@ep-xxx-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
```

#### For Production (Vercel)

1. Go to **Vercel Dashboard** → Your Project
2. Navigate to **Settings** → **Environment Variables**
3. Click **Add New**
4. Add:
   - **Name:** `DATABASE_URL`
   - **Value:** Your Neon connection string
   - **Environment:** Select all (Production, Preview, Development)
5. Click **Save**
6. **Redeploy** your application

### Step 4: Run Database Migrations

#### Local Development

```bash
# Generate Prisma Client
npm run db:generate

# Run migrations
npm run db:migrate:deploy
```

#### Production (Vercel)

After deploying, run migrations via API:

```bash
curl -X POST https://your-app.vercel.app/api/scripts/migrate \
  -H "Authorization: Bearer YOUR_SEED_SECRET"
```

### Step 5: Seed Database (Optional)

#### Local Development

```bash
# Seed superadmin
npm run seed:superadmin

# Seed categories
npm run db:seed
```

#### Production (Vercel)

```bash
# Seed superadmin
curl -X POST https://your-app.vercel.app/api/seed/superadmin \
  -H "Authorization: Bearer YOUR_SEED_SECRET"

# Seed categories
curl -X POST https://your-app.vercel.app/api/seed/categories \
  -H "Authorization: Bearer YOUR_SEED_SECRET"
```

## 🔐 Security Best Practices

1. **Never commit connection strings** to git
2. **Use different databases** for development and production
3. **Enable SSL** (Neon requires `sslmode=require` by default)
4. **Rotate passwords** periodically
5. **Use connection pooling** for serverless functions

## 🛠️ Database Management

### Access Neon Dashboard

1. Go to **https://console.neon.tech**
2. Select your project
3. Use the **SQL Editor** to run queries
4. View **Metrics** to monitor usage

### Create Database Branches

Neon allows you to create branches (like Git branches) for testing:

1. In Neon Dashboard, click **"Branches"**
2. Click **"Create Branch"**
3. Use branches for:
   - Testing migrations
   - Staging environment
   - Feature development

### Connection Pooling

For serverless functions (Vercel), use connection pooling:

1. In Neon Dashboard, go to **"Connection Details"**
2. Use the **"Pooled connection"** string instead of direct connection
3. Pooled connections are optimized for serverless

## 📊 Monitoring & Limits

### Free Tier Limits

- **Storage:** 3GB
- **Compute:** 0.5 vCPU
- **Branches:** Unlimited
- **Projects:** Unlimited

### Monitor Usage

1. Go to **Neon Dashboard** → **Metrics**
2. Monitor:
   - Storage usage
   - Compute time
   - Active connections
   - Query performance

## 🔄 Backup & Restore

### Automatic Backups

- Neon automatically backs up your database
- Point-in-time recovery available
- Retention: 7 days (free tier)

### Manual Backup

1. Use `pg_dump` to export:
   ```bash
   pg_dump "your-connection-string" > backup.sql
   ```

2. Restore:
   ```bash
   psql "your-connection-string" < backup.sql
   ```

## 🐛 Troubleshooting

### Connection Issues

1. **Check connection string format:**
   - Must include `?sslmode=require`
   - Verify username and password are correct

2. **Check IP restrictions:**
   - Neon allows connections from anywhere by default
   - If using IP restrictions, add your IP

3. **Check database status:**
   - Ensure database is not paused
   - Free tier databases auto-pause after inactivity

### Migration Issues

1. **Verify Prisma schema:**
   ```bash
   npx prisma validate
   ```

2. **Check migration files:**
   ```bash
   ls prisma/migrations/
   ```

3. **Reset database (development only):**
   ```bash
   npx prisma migrate reset
   ```

### Performance Issues

1. **Use connection pooling** for serverless
2. **Add indexes** for frequently queried columns
3. **Monitor slow queries** in Neon Dashboard
4. **Consider upgrading** if hitting free tier limits

## 📚 Additional Resources

- **Neon Documentation:** https://neon.tech/docs
- **Neon Discord:** https://discord.gg/neondatabase
- **Prisma Documentation:** https://www.prisma.io/docs

## ✅ Quick Checklist

- [ ] Created Neon account
- [ ] Created project
- [ ] Copied connection string
- [ ] Added to `.env.local` (local)
- [ ] Added to Vercel environment variables (production)
- [ ] Ran database migrations
- [ ] Seeded database (optional)
- [ ] Tested connection
- [ ] Set up monitoring

## 🚀 Next Steps

After setting up Neon:

1. ✅ Run migrations
2. ✅ Seed initial data
3. ✅ Test database connection
4. ✅ Set up connection pooling (for production)
5. ✅ Monitor usage and performance

