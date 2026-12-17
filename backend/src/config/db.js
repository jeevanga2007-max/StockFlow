import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/**
 * Execute a parameterized SQL query using the connection pool.
 * @param {string} text
 * @param {Array} params
 */
export async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Run a callback inside an explicit PostgreSQL ACID transaction.
 * Automatically commits on success and rolls back on error.
 * @param {(client: pg.PoolClient) => Promise<T>} callback
 * @template T
 * @returns {Promise<T>}
 */
export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function testConnection() {
  const res = await pool.query('SELECT NOW() AS now');
  return res.rows[0];
}
