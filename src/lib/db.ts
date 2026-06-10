import { Pool } from 'pg';

// Create a connection pool to manage connections to the Supabase PostgreSQL database
let pool: Pool;

function getPool(): Pool {
  if (!pool) {
    // Expected to be a direct connection string from Supabase
    // Format: postgresql://[user]:[YOUR-PASSWORD]@[host]:[port]/[db]?schema=public
    let connectionString = process.env.SUPABASE_URL || '';

    // Replace the password placeholder with the actual password if both env variables are provided
    if (process.env.SUPABASE_PASSWORD && connectionString.includes('[YOUR-PASSWORD]')) {
      connectionString = connectionString.replace('[YOUR-PASSWORD]', process.env.SUPABASE_PASSWORD);
    } else if (process.env.SUPABASE_PASSWORD && connectionString.includes('[YOUR_PASSWORD]')) {
      connectionString = connectionString.replace('[YOUR_PASSWORD]', process.env.SUPABASE_PASSWORD);
    } else if (process.env.SUPABASE_PASSWORD && !connectionString.includes(process.env.SUPABASE_PASSWORD)) {
       // Just fallback in case the URL doesn't have the exact placeholder, try to parse it
       try {
           const url = new URL(connectionString);
           if (!url.password) {
               url.password = process.env.SUPABASE_PASSWORD;
               connectionString = url.toString();
           }
       } catch {
           // Not a valid URL, ignore
       }
    }

    pool = new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false, // Required for most cloud providers including Supabase
      },
    });

    // Handle pool errors so they don't crash the Node.js application
    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client', err);
      process.exit(-1);
    });
  }
  return pool;
}

/**
 * Execute a query against the Supabase database.
 *
 * @param text The SQL query string
 * @param params Array of parameters for the parameterized query
 * @returns The query result
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  const dbPool = getPool();
  const res = await dbPool.query(text, params);
  const duration = Date.now() - start;

  if (process.env.NODE_ENV === 'development') {
    console.log('Executed query', { text, duration, rows: res.rowCount });
  }

  return res;
};

/**
 * Get a client directly from the pool. Use this when you need a transaction.
 * Make sure to call client.release() when done!
 */
export const getClient = async () => {
  const dbPool = getPool();
  const client = await dbPool.connect();
  return client;
};
