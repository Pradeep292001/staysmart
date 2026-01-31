import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pool: Pool | undefined;
  dbConnected: boolean;
};

// Track database connection status
export let isDatabaseConnected = false;

const prismaClientSingleton = (): PrismaClient => {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.warn('DATABASE_URL not set. Database features will be unavailable.');
    // Return a minimal PrismaClient that will fail gracefully
    return new PrismaClient();
  }

  try {
    // Create PostgreSQL connection pool
    const pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    globalForPrisma.pool = pool;

    // Create Prisma adapter
    const adapter = new PrismaPg(pool);

    const client = new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === 'development'
        ? ['error', 'warn']
        : ['error'],
    });

    return client;
  } catch (error) {
    console.error('Failed to initialize Prisma client:', error);
    // Return a basic client that will fail on queries
    return new PrismaClient();
  }
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Test database connection
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    isDatabaseConnected = true;
    globalForPrisma.dbConnected = true;
    return true;
  } catch (error) {
    console.warn('Database connection test failed:', error instanceof Error ? error.message : 'Unknown error');
    isDatabaseConnected = false;
    globalForPrisma.dbConnected = false;
    return false;
  }
}

// Export types for convenience
export type { Booking, User, Property, Payment } from '@prisma/client';
export { BookingStatus, PaymentStatus } from '@prisma/client';
