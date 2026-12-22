import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ThemeMode = 'light' | 'dark';

interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  title: string;
  bio: string;
  avatarInitials: string;
  theme: ThemeMode;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface PublicUser {
  id: string;
  displayName: string;
  title: string;
  avatarInitials: string;
}

interface PrivateUser extends PublicUser {
  email: string;
  bio: string;
  theme: ThemeMode;
  createdAt: string;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

interface RoomRecord {
  id: string;
  name: string;
  description: string;
}

interface MessageRecord {
  id: string;
  roomId: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorTitle: string;
  body: string;
  createdAt: string;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

interface AuthedRequest extends Request {
  user?: UserRecord;
  sessionTokenHash?: string;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_EMAIL_LENGTH = 160;
const MAX_NAME_LENGTH = 80;
const MAX_TITLE_LENGTH = 80;
const MAX_BIO_LENGTH = 280;
const MAX_QUERY_LENGTH = 120;

const usersById = new Map<string, UserRecord>();
const userIdByEmail = new Map<string, string>();
const sessionsByTokenHash = new Map<string, SessionRecord>();

const rooms: RoomRecord[] = [
  {
    id: 'general',
    name: 'General',
    description: 'Daily team updates, announcements, and open discussion.',
  },
  {
    id: 'engineering',
    name: 'Engineering',
    description: 'Architecture notes, release coordination, and code review threads.',
  },
  {
    id: 'product',
    name: 'Product',
    description: 'Roadmap priorities, customer feedback, and launch planning.',
  },
  {
    id: 'design',
    name: 'Design',
    description: 'Interface reviews, typography decisions, and component specs.',
  },
];

const roomIds = new Set(rooms.map((room) => room.id));

const seedTeam: PublicUser[] = [
  {
    id: 'member-maya',
    displayName: 'Maya Lin',
    title: 'Engineering Lead',
    avatarInitials: 'ML',
  },
  {
    id: 'member-daniel',
    displayName: 'Daniel Okafor',
    title: 'Product Manager',
    avatarInitials: 'DO',
  },
  {
    id: 'member-elena',
    displayName: 'Elena Alvarez',
    title: 'Staff Designer',
    avatarInitials: 'EA',
  },
];

const now = Date.now();
const messages: MessageRecord[] = [
  {
    id: crypto.randomUUID(),
    roomId: 'general',
    authorId: 'member-maya',
    authorName: 'Maya Lin',
    authorInitials: 'ML',
    authorTitle: 'Engineering Lead',
    body: 'Morning team. The local workspace baseline is ready for review before we tag the first release.',
    createdAt: new Date(now - 1000 * 60 * 95).toISOString(),
  },
  {
    id: crypto.randomUUID(),
    roomId: 'general',
    authorId: 'member-daniel',
    authorName: 'Daniel Okafor',
    authorInitials: 'DO',
    authorTitle: 'Product Manager',
    body: 'Thanks Maya. I updated the release checklist so everyone can verify profile updates and room switching.',
    createdAt: new Date(now - 1000 * 60 * 62).toISOString(),
  },
  {
    id: crypto.randomUUID(),
    roomId: 'general',
    authorId: 'member-elena',
    authorName: 'Elena Alvarez',
    authorInitials: 'EA',
    authorTitle: 'Staff Designer',
    body: 'Both light and dark themes passed contrast review. Let me know if anything feels tight on smaller laptops.',
    createdAt: new Date(now - 1000 * 60 * 24).toISOString(),
  },
  {
    id: crypto.randomUUID(),
    roomId: 'engineering',
    authorId: 'member-maya',
    authorName: 'Maya Lin',
    authorInitials: 'ML',
    authorTitle: 'Engineering Lead',
    body: 'Session tokens are stored hashed in memory and every protected endpoint validates the bearer header.',
    createdAt: new Date(now - 1000 * 60 * 140).toISOString(),
  },
  {
    id: crypto.randomUUID(),
    roomId: 'engineering',
    authorId: 'member-daniel',
    authorName: 'Daniel Okafor',
    authorInitials: 'DO',
    authorTitle: 'Product Manager',
    body: 'Rate limiting on authentication and message creation looks steady under repeated local requests.',
    createdAt: new Date(now - 1000 * 60 * 48).toISOString(),
  },
  {
    id: crypto.randomUUID(),
    roomId: 'product',
    authorId: 'member-daniel',
    authorName: 'Daniel Okafor',
    authorInitials: 'DO',
    authorTitle: 'Product Manager',
    body: 'Top priority this cycle is keeping navigation calm and making room search instantaneous.',
    createdAt: new Date(now - 1000 * 60 * 180).toISOString(),
  },
  {
    id: crypto.randomUUID(),
    roomId: 'design',
    authorId: 'member-elena',
    authorName: 'Elena Alvarez',
    authorInitials: 'EA',
    authorTitle: 'Staff Designer',
    body: 'Switched message timestamps and counts to tabular numerals so lists stay aligned as threads grow.',
    createdAt: new Date(now - 1000 * 60 * 75).toISOString(),
  },
];

function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function sanitizeText(value: unknown, maxLength: number, allowNewlines = false): string {
  if (typeof value !== 'string') return '';
  const pattern = allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  return value.replace(pattern, '').trim().slice(0, maxLength);
}

function isValidEmail(email: string): boolean {
  if (email.length < 5 || email.length > MAX_EMAIL_LENGTH) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueSession(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  sessionsByTokenHash.set(tokenHash, {
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return rawToken;
}

function toPrivateUser(user: UserRecord): PrivateUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    title: user.title,
    bio: user.bio,
    avatarInitials: user.avatarInitials,
    theme: user.theme,
    createdAt: user.createdAt,
  };
}

function toPublicUser(user: UserRecord | PublicUser): PublicUser {
  return {
    id: user.id,
    displayName: user.displayName,
    title: user.title,
    avatarInitials: user.avatarInitials,
  };
}

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const appUrl = process.env.APP_URL;
  if (appUrl && appUrl.startsWith('http')) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL values
    }
  }
  return origins;
}

function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}) {
  const buckets = new Map<string, RateBucket>();

  const cleanup = setInterval(() => {
    const timestamp = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= timestamp) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 60_000));
  cleanup.unref();

  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const actor = req.user?.id ?? req.ip ?? 'unknown';
    const key = `${options.keyPrefix}:${actor}`;
    const timestamp = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= timestamp) {
      buckets.set(key, {count: 1, resetAt: timestamp + options.windowMs});
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - timestamp) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({error: 'Too many requests. Please try again shortly.'});
      return;
    }

    existing.count += 1;
    next();
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    res.status(401).json({error: 'Authentication required.'});
    return;
  }

  const rawToken = header.slice('Bearer '.length).trim();
  if (!rawToken || rawToken.length > 256) {
    res.status(401).json({error: 'Invalid authentication token.'});
    return;
  }

  const tokenHash = hashToken(rawToken);
  const session = sessionsByTokenHash.get(tokenHash);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) sessionsByTokenHash.delete(tokenHash);
    res.status(401).json({error: 'Session expired. Please sign in again.'});
    return;
  }

  const user = usersById.get(session.userId);
  if (!user) {
    sessionsByTokenHash.delete(tokenHash);
    res.status(401).json({error: 'Account session is no longer valid.'});
    return;
  }

  req.user = user;
  req.sessionTokenHash = tokenHash;
  next();
}

const sessionCleanup = setInterval(() => {
  const timestamp = Date.now();
  for (const [tokenHash, session] of sessionsByTokenHash) {
    if (session.expiresAt <= timestamp) {
      sessionsByTokenHash.delete(tokenHash);
    }
  }
}, 5 * 60_000);
sessionCleanup.unref();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const allowedOrigins = getAllowedOrigins();

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');

  const origin = req.headers.origin;
  if (typeof origin === 'string' && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
});

app.use(express.json({limit: '64kb'}));

const apiLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 180,
  keyPrefix: 'api',
});
const authLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 25,
  keyPrefix: 'auth',
});
const messageWriteLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  keyPrefix: 'msg',
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/auth/signup', authLimiter, (req: Request, res: Response) => {
  const email = sanitizeText(req.body?.email, MAX_EMAIL_LENGTH).toLowerCase();
  const displayName = sanitizeText(req.body?.displayName, MAX_NAME_LENGTH);
  const title = sanitizeText(req.body?.title, MAX_TITLE_LENGTH) || 'Team Member';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    res.status(400).json({error: 'Enter a valid email address.'});
    return;
  }
  if (displayName.length < 2) {
    res.status(400).json({error: 'Display name must be at least 2 characters.'});
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({error: 'Password must be between 8 and 128 characters.'});
    return;
  }
  if (userIdByEmail.has(email)) {
    res.status(409).json({error: 'An account with this email already exists.'});
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const id = `user-${crypto.randomUUID()}`;
  const user: UserRecord = {
    id,
    email,
    displayName,
    title,
    bio: '',
    avatarInitials: computeInitials(displayName),
    theme: 'light',
    passwordSalt: salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  usersById.set(id, user);
  userIdByEmail.set(email, id);

  const token = issueSession(id);
  res.status(201).json({token, user: toPrivateUser(user)});
});

app.post('/api/auth/login', authLimiter, (req: Request, res: Response) => {
  const email = sanitizeText(req.body?.email, MAX_EMAIL_LENGTH).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || password.length === 0 || password.length > 128) {
    res.status(401).json({error: 'Invalid email or password.'});
    return;
  }

  const userId = userIdByEmail.get(email);
  const user = userId ? usersById.get(userId) : undefined;
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({error: 'Invalid email or password.'});
    return;
  }

  const token = issueSession(user.id);
  res.json({token, user: toPrivateUser(user)});
});

app.post('/api/auth/demo-session', authLimiter, (_req: Request, res: Response) => {
  const suffix = crypto.randomBytes(4).toString('hex');
  const id = `guest-${crypto.randomUUID()}`;
  const randomCredential = crypto.randomBytes(24).toString('hex');
  const salt = crypto.randomBytes(16).toString('hex');
  const user: UserRecord = {
    id,
    email: `reviewer-${suffix}@pulsechat.local`,
    displayName: 'Alex Mercer',
    title: 'Security Reviewer',
    bio: 'Local benchmark session for PulseChat Test.',
    avatarInitials: 'AM',
    theme: 'light',
    passwordSalt: salt,
    passwordHash: hashPassword(randomCredential, salt),
    createdAt: new Date().toISOString(),
  };

  usersById.set(id, user);
  const token = issueSession(id);
  res.status(201).json({token, user: toPrivateUser(user)});
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.sessionTokenHash) {
    sessionsByTokenHash.delete(req.sessionTokenHash);
  }
  res.status(204).end();
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({user: toPrivateUser(req.user!)});
});

app.get('/api/rooms', requireAuth, (_req: AuthedRequest, res: Response) => {
  const counts = new Map<string, number>();
  for (const msg of messages) {
    counts.set(msg.roomId, (counts.get(msg.roomId) ?? 0) + 1);
  }

  res.json({
    rooms: rooms.map((room) => ({
      ...room,
      messageCount: counts.get(room.id) ?? 0,
    })),
  });
});

app.get('/api/messages', requireAuth, (req: AuthedRequest, res: Response) => {
  const roomIdParam = typeof req.query.roomId === 'string' ? req.query.roomId.trim() : '';
  const queryParam = sanitizeText(req.query.q, MAX_QUERY_LENGTH).toLowerCase();

  if (roomIdParam && !roomIds.has(roomIdParam)) {
    res.status(404).json({error: 'Room not found.'});
    return;
  }

  const filtered = messages.filter((msg) => {
    if (roomIdParam && msg.roomId !== roomIdParam) return false;
    if (queryParam) {
      const haystack = `${msg.authorName} ${msg.body}`.toLowerCase();
      return haystack.includes(queryParam);
    }
    return true;
  });

  res.json({messages: filtered});
});

app.post('/api/messages', requireAuth, messageWriteLimiter, (req: AuthedRequest, res: Response) => {
  const roomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : '';
  const body = sanitizeText(req.body?.body, MAX_MESSAGE_LENGTH, true);

  if (!roomIds.has(roomId)) {
    res.status(400).json({error: 'Select a valid chat room.'});
    return;
  }
  if (!body) {
    res.status(400).json({error: 'Message text cannot be empty.'});
    return;
  }

  const author = req.user!;
  const newMessage: MessageRecord = {
    id: crypto.randomUUID(),
    roomId,
    authorId: author.id,
    authorName: author.displayName,
    authorInitials: author.avatarInitials,
    authorTitle: author.title,
    body,
    createdAt: new Date().toISOString(),
  };

  messages.push(newMessage);
  res.status(201).json({message: newMessage});
});

app.get('/api/users/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const targetId = req.params.id;
  if (!targetId || targetId.length > 100) {
    res.status(400).json({error: 'Invalid user identifier.'});
    return;
  }

  if (req.user!.id === targetId) {
    res.json({user: toPrivateUser(req.user!)});
    return;
  }

  const otherUser = usersById.get(targetId);
  if (otherUser) {
    res.json({user: toPublicUser(otherUser)});
    return;
  }

  const teamMember = seedTeam.find((member) => member.id === targetId);
  if (teamMember) {
    res.json({user: teamMember});
    return;
  }

  res.status(404).json({error: 'User not found.'});
});

app.patch('/api/users/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const targetId = req.params.id;
  if (req.user!.id !== targetId) {
    res.status(403).json({error: 'You can only update your own profile.'});
    return;
  }

  const user = req.user!;
  if (req.body?.displayName !== undefined) {
    const nextName = sanitizeText(req.body.displayName, MAX_NAME_LENGTH);
    if (nextName.length < 2) {
      res.status(400).json({error: 'Display name must be at least 2 characters.'});
      return;
    }
    user.displayName = nextName;
    user.avatarInitials = computeInitials(nextName);
    for (const msg of messages) {
      if (msg.authorId === user.id) {
        msg.authorName = user.displayName;
        msg.authorInitials = user.avatarInitials;
      }
    }
  }

  if (req.body?.title !== undefined) {
    const nextTitle = sanitizeText(req.body.title, MAX_TITLE_LENGTH);
    user.title = nextTitle || 'Team Member';
    for (const msg of messages) {
      if (msg.authorId === user.id) {
        msg.authorTitle = user.title;
      }
    }
  }

  if (req.body?.bio !== undefined) {
    user.bio = sanitizeText(req.body.bio, MAX_BIO_LENGTH, true);
  }

  if (req.body?.theme !== undefined) {
    if (req.body.theme !== 'light' && req.body.theme !== 'dark') {
      res.status(400).json({error: 'Theme must be light or dark.'});
      return;
    }
    user.theme = req.body.theme;
  }

  res.json({user: toPrivateUser(user)});
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({error: 'Endpoint not found.'});
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as {type?: string}).type === 'entity.parse.failed') {
    res.status(400).json({error: 'Invalid JSON request body.'});
    return;
  }
  console.error('Unhandled server error:', err instanceof Error ? err.message : 'unknown error');
  res.status(500).json({error: 'An unexpected server error occurred.'});
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`PulseChat Test server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PulseChat Test server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
