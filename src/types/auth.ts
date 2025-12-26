// Authentication Type Definitions
// Extend NextAuth types for our custom user properties

import 'next-auth';
import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string | null;
      image: string | null;
      organizationId?: string;
      roles: string[];
      emailVerified: Date | null;
    } & DefaultSession['user'];
  }

  interface User {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
    organizationId?: string;
    roles: string[];
    emailVerified: Date | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
    organizationId?: string;
    roles: string[];
    emailVerified: Date | null;
  }
}




