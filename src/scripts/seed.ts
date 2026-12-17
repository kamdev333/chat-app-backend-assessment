import { pool } from '../config/postgres';

const users = [
  { name: 'Alice', email: 'alice@example.com' },
  { name: 'Bob', email: 'bob@example.com' },
  { name: 'Charlie', email: 'charlie@example.com' },
];

async function main(): Promise<void> {
  for (const user of users) {
    await pool.query(
      `INSERT INTO users (name, email) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING`,
      [user.name, user.email],
    );
  }
  const { rows } = await pool.query(`SELECT id, name, email FROM users ORDER BY created_at`);
  console.table(rows);
}

main()
  .catch((err: unknown) => {
    console.error('Seeding failed', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
