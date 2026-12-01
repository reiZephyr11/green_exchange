require('dotenv').config();

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const {
  initDatabase,
  createUser,
  findUserByEmailOrPhone,
  getUserById
} = require('./database');

const app = express();
const port = Number(process.env.PORT) || 3000;
const sessionSecret = process.env.SESSION_SECRET;
const sessionCookie = 'gx_session';
const sessionMaxAge = 7 * 24 * 60 * 60 * 1000;

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET wajib diset dengan nilai acak minimal 32 karakter.');
}

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '10kb' }));

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' }
});

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    district: user.district || '',
    role: user.role,
    roleLabel: user.role_label || user.roleLabel,
    points: user.points
  };
}

function setSessionCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, sessionSecret, { expiresIn: '7d' });
  res.cookie(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: sessionMaxAge
  });
}

function readSessionUserId(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookie}=`));
  const token = cookie ? cookie.slice(sessionCookie.length + 1) : '';
  if (!token) return null;

  try {
    const payload = jwt.verify(token, sessionSecret);
    return typeof payload === 'object' && typeof payload.sub === 'string'
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

app.post('/api/auth/signup', authRateLimit, async (req, res) => {
  const { name, email, phone, district, role, password } = req.body || {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
  const normalizedDistrict = typeof district === 'string' ? district.trim() : '';
  const validRoles = ['household', 'collector', 'gov'];

  if (
    normalizedName.length < 2 ||
    normalizedName.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    normalizedEmail.length > 254 ||
    normalizedDistrict.length < 2 ||
    normalizedDistrict.length > 120 ||
    !validRoles.includes(role) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72 ||
    !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password) ||
    (normalizedPhone && !/^[0-9+\-\s]{9,16}$/.test(normalizedPhone))
  ) {
    return res.status(400).json({ error: 'Periksa kembali data pendaftaran dan aturan password.' });
  }

  try {
    const roleLabels = {
      household: 'Household',
      collector: 'Waste Bank / Collector',
      gov: 'Municipality / Partner'
    };
    const user = await createUser({
      id: `usr-${randomUUID()}`,
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      district: normalizedDistrict,
      role,
      roleLabel: roleLabels[role],
      points: role === 'household' ? 500 : 0,
      passwordHash: await bcrypt.hash(password, 12)
    });

    setSessionCookie(res, user.id);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Email tersebut sudah terdaftar.' });
    }
    console.error('Signup failed:', error);
    return res.status(500).json({ error: 'Pendaftaran gagal karena masalah server.' });
  }
});

app.post('/api/auth/signin', authRateLimit, async (req, res) => {
  const { mode, identifier, password } = req.body || {};
  const normalizedIdentifier = typeof identifier === 'string' ? identifier.trim() : '';

  if (
    !['email', 'phone'].includes(mode) ||
    !normalizedIdentifier ||
    typeof password !== 'string'
  ) {
    return res.status(400).json({ error: 'Email/nomor telepon dan password wajib diisi.' });
  }

  try {
    const user = await findUserByEmailOrPhone(
      mode === 'email' ? normalizedIdentifier : null,
      mode === 'phone' ? normalizedIdentifier : null
    );

    if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Email/nomor telepon atau password salah.' });
    }

    setSessionCookie(res, user.id);
    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Signin failed:', error);
    return res.status(500).json({ error: 'Login gagal karena masalah server.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const userId = readSessionUserId(req);
  if (!userId) return res.status(401).json({ error: 'Sesi tidak valid atau sudah berakhir.' });

  try {
    const user = await getUserById(userId);
    if (!user) return res.status(401).json({ error: 'Akun tidak ditemukan.' });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Session lookup failed:', error);
    return res.status(500).json({ error: 'Tidak dapat memeriksa sesi saat ini.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
  return res.json({ ok: true });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(express.static(__dirname));

initDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`GreenExchange running at http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Could not initialize the database:', error);
    process.exitCode = 1;
  });
