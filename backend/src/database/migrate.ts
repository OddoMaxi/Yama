import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { pool, connectDatabase } from '../config/database';
import { logger } from '../shared/utils/logger';

async function migrate(): Promise<void> {
  await connectDatabase();
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id         SERIAL PRIMARY KEY,
        filename   VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const applied = await client.query<{ filename: string }>('SELECT filename FROM migrations');
    const appliedSet = new Set(applied.rows.map((r) => r.filename));

    const migrationsDir = join(__dirname, 'migrations');
    const files = readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (appliedSet.has(file)) {
        logger.info({ file }, 'Migration already applied, skipping');
        continue;
      }

      logger.info({ file }, 'Applying migration');
      const sql = readFileSync(join(migrationsDir, file), 'utf8');

      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');

      logger.info({ file }, 'Migration applied');
    }

    logger.info('All migrations complete');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => null);
    logger.error({ err }, 'Migration failed');
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
