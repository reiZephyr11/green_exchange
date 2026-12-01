const { neon } = require('@neondatabase/serverless');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diset. Salin .env.example menjadi .env lalu isi Neon connection string.');
}

const sql = neon(process.env.DATABASE_URL);

async function initDatabase() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      district TEXT,
      role TEXT NOT NULL CHECK (role IN ('household', 'collector', 'gov')),
      role_label TEXT,
      points INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS users_phone_idx ON users(phone)
  `;
}

async function testConnection() {
  const [row] = await sql`SELECT NOW() AS server_time`;
  return row;
}

async function createUser(user) {
  const [created] = await sql`
    INSERT INTO users (
      id, name, email, phone, district, role, role_label, points, password_hash
    ) VALUES (
      ${user.id},
      ${user.name},
      ${user.email.toLowerCase()},
      ${user.phone || null},
      ${user.district || null},
      ${user.role},
      ${user.roleLabel || null},
      ${user.points || 0},
      ${user.passwordHash || null}
    )
    RETURNING *
  `;

  return created;
}

async function findUserByEmailOrPhone(email, phone) {
  const normalizedEmail = email ? email.toLowerCase() : null;
  const normalizedPhone = phone ? phone.trim() : null;

  const [user] = await sql`
    SELECT *
    FROM users
    WHERE
      (${normalizedEmail}::TEXT IS NOT NULL AND email = ${normalizedEmail})
      OR (${normalizedPhone}::TEXT IS NOT NULL AND phone = ${normalizedPhone})
    LIMIT 1
  `;

  return user || null;
}

async function getUserById(id) {
  const [user] = await sql`
    SELECT * FROM users WHERE id = ${id} LIMIT 1
  `;

  return user || null;
}

module.exports = {
  sql,
  initDatabase,
  testConnection,
  createUser,
  findUserByEmailOrPhone,
  getUserById
};