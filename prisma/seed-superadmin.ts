/**
 * Superadmin Seed Script
 * 
 * Creates a superadmin user with the following credentials:
 * - Email: pawancogoport@gmail.com
 * - Password: PawanSuperAdmin#2025
 * 
 * This script will:
 * 1. Create platform organization if it doesn't exist
 * 2. Create Superadmin role if it doesn't exist
 * 3. Create or update the superadmin user
 * 
 * Run with: npx tsx prisma/seed-superadmin.ts
 * Or: npm run seed:superadmin
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function seedSuperadmin() {
  try {
    console.log('🌱 Starting superadmin seed...');

    const email = 'pawancogoport@gmail.com';
    const password = 'PawanSuperAdmin#2025';
    const name = 'Pawan Kumar';

    // Step 1: Ensure platform organization exists
    console.log('📋 Step 1: Ensuring platform organization exists...');
    const platformOrg = await prisma.organization.upsert({
      where: { slug: 'platform' },
      update: {
        name: 'Platform',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
      },
      create: {
        name: 'Platform',
        slug: 'platform',
        description: 'Platform organization for system administrators',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
      },
    });
    console.log('✅ Platform organization ready:', platformOrg.name);

    // Step 2: Seed all roles (includes Superadmin)
    console.log('📋 Step 2: Seeding all system roles...');
    const { seedRoles } = await import('./seed-roles');
    await seedRoles();
    
    // Get Superadmin role
    const superadminRole = await prisma.role.findUnique({
      where: { slug: 'Superadmin' },
    });
    
    if (!superadminRole) {
      throw new Error('Superadmin role not found after seeding');
    }
    console.log('✅ Superadmin role ready:', superadminRole.name);

    // Step 3: Check if user already exists
    console.log('📋 Step 3: Checking for existing user...');
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      console.log('⚠️  User already exists with email:', email);
      
      // Check if user is already linked to platform organization with Superadmin role
      const existingOrgUser = await prisma.organizationUser.findFirst({
        where: {
          userId: existingUser.id,
          organization: {
            slug: 'platform',
          },
          role: {
            slug: 'Superadmin',
          },
        },
        include: {
          organization: true,
          role: true,
        },
      });

      if (existingOrgUser) {
        console.log('✅ User is already a superadmin. Skipping seed.');
        console.log('📧 Email:', email);
        console.log('👤 User ID:', existingUser.id);
        return;
      } else {
        console.log('⚠️  User exists but is not a superadmin. Updating...');
        
        // Update password hash
        const passwordHash = await bcrypt.hash(password, 10);
        await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            passwordHash,
            name: name,
            emailVerified: new Date(), // Auto-verify superadmin
          },
        });

        // Link to platform organization with Superadmin role
        await prisma.organizationUser.upsert({
          where: {
            userId_organizationId: {
              userId: existingUser.id,
              organizationId: platformOrg.id,
            },
          },
          create: {
            userId: existingUser.id,
            organizationId: platformOrg.id,
            roleId: superadminRole.id,
            status: 'ACTIVE',
          },
          update: {
            roleId: superadminRole.id,
            status: 'ACTIVE',
          },
        });

        console.log('✅ User updated to superadmin successfully!');
        console.log('📧 Email:', email);
        console.log('🔑 Password:', password);
        console.log('👤 User ID:', existingUser.id);
        console.log('🏢 Organization:', platformOrg.name);
        console.log('👑 Role: Superadmin');
        return;
      }
    }

    // Step 4: Create new superadmin user
    console.log('📋 Step 4: Creating new superadmin user...');
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user and link to platform organization in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email,
          name,
          passwordHash,
          emailVerified: new Date(), // Auto-verify superadmin
        },
      });

      // Link user to platform organization with Superadmin role
      await tx.organizationUser.create({
        data: {
          userId: user.id,
          organizationId: platformOrg.id,
          roleId: superadminRole.id,
          status: 'ACTIVE',
        },
      });

      return user;
    });

    console.log('✅ Superadmin created successfully!');
    console.log('📧 Email:', email);
    console.log('🔑 Password:', password);
    console.log('👤 User ID:', result.id);
    console.log('🏢 Organization:', platformOrg.name);
    console.log('👑 Role: Superadmin');

  } catch (error: any) {
    console.error('❌ Error seeding superadmin:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed
seedSuperadmin()
  .then(() => {
    console.log('✨ Superadmin seed completed!');
    process.exit(0);
  })
  .catch((error) => {
    // In build context, allow graceful failure (data might already exist)
    const isBuildContext = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
    if (isBuildContext) {
      console.warn('⚠️  Superadmin seed failed (continuing build):', error.message);
      process.exit(0); // Exit with 0 to allow build to continue
    } else {
      console.error('💥 Superadmin seed failed:', error);
      process.exit(1);
    }
  });
