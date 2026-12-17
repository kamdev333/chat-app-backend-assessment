import type { Pool } from 'pg';
import type { User } from './user.types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  created_at: Date;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  createdAt: row.created_at,
});

export class UserRepository {
  constructor(private readonly db: Pool) {}

  async create(name: string, email: string): Promise<User> {
    const { rows } = await this.db.query<UserRow>(
      `INSERT INTO users (name, email) VALUES ($1, $2)
       RETURNING id, name, email, created_at`,
      [name, email],
    );
    const row = rows[0];
    if (!row) throw new Error('Failed to insert user');
    return toUser(row);
  }

  async countByIds(ids: string[]): Promise<number> {
    const { rows } = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM users WHERE id = ANY($1::uuid[])`,
      [ids],
    );
    return Number(rows[0]?.count ?? 0);
  }
}
