import { Pool } from 'pg';

export function createDatabasePool(url = process.env.DATABASE_URL): Pool {
  if (!url) throw new Error('DATABASE_URL is required');
  return new Pool({ connectionString: url });
}

export function storePool(connection: string | Pool): Pool {
  return typeof connection === 'string' ? createDatabasePool(connection) : connection;
}
