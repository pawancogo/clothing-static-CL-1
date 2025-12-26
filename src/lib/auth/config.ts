// NextAuth.js Configuration
// Handles authentication with credentials provider and JWT strategy

import type { NextAuthConfig, Session, User } from 'next-auth';
import type { AdapterUser } from 'next-auth/adapters';
import type { JWT } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '@/lib/db/prisma';
import * as bcrypt from 'bcryptjs';
import { getUserRoles, getOrganizationId } from './permissions';

export const authOptions: NextAuthConfig = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;

        if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
          throw new Error('Email and password are required');
        }

        // Find user
        const dbUser = await prisma.user.findUnique({
          where: { email },
          include: {
            organizationUsers: {
              include: {
                organization: true,
                role: true,
              },
            },
          },
        });

        if (!dbUser) {
          throw new Error('Invalid email or password');
        }

        // Check if user has password (OAuth users might not)
        if (!dbUser.passwordHash) {
          throw new Error('Invalid email or password');
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, dbUser.passwordHash);

        if (!isValidPassword) {
          throw new Error('Invalid email or password');
        }

        // Check if email is verified (optional - you can make this required)
        // if (!dbUser.emailVerified) {
        //   throw new Error('Please verify your email before logging in');
        // }

        // Get user's organizations and roles
        const organizationId = await getOrganizationId(dbUser.id);
        const roles = await getUserRoles(dbUser.id, organizationId);

        // Return user object (will be encoded in JWT)
        return {
          id: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          image: dbUser.image,
          organizationId: organizationId || undefined,
          roles: roles,
          emailVerified: dbUser.emailVerified,
        };
      },
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  pages: {
    signIn: '/auth/login',
    error: '/auth/error',
  },

  callbacks: {
    async jwt({
      token,
      user,
      trigger,
      session,
    }: {
      token: JWT;
      user?: User | AdapterUser;
      trigger?: 'signIn' | 'signUp' | 'update';
      session?: Session;
    }): Promise<JWT> {
      // Initial sign in
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.image = user.image;
        token.organizationId = user.organizationId;
        token.roles = user.roles;
        token.emailVerified = user.emailVerified;
      }

      // Handle session update (for profile updates, etc.)
      if (trigger === 'update' && session) {
        const sessionUser = session.user ?? null;
        if (sessionUser?.name) token.name = sessionUser.name;
        if (sessionUser?.image) token.image = sessionUser.image;
        if (sessionUser?.email) token.email = sessionUser.email;
        
        // Refresh organization and roles if needed
        if (token.id) {
          const organizationId = await getOrganizationId(token.id as string);
          const roles = await getUserRoles(token.id as string, organizationId);
          token.organizationId = organizationId || undefined;
          token.roles = roles;
        }
      }

      return token;
    },

    async session({
      session,
      token,
    }: {
      session: Session;
      token: JWT;
    }): Promise<Session> {
      if (session.user) {
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.image = token.image;
        session.user.organizationId = token.organizationId;
        session.user.roles = token.roles ?? [];
        session.user.emailVerified = token.emailVerified ?? null;
      }

      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,

  debug: process.env.NODE_ENV === 'development',
};

