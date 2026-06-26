import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import session from 'express-session';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

import connectDB from './db/connect.js';
import Article from './models/Article.js';
import Category from './models/Category.js';
import CommunityPost from './models/CommunityPost.js';
import ContactMessage from './models/ContactMessage.js';
import SiteInfo from './models/SiteInfo.js';
import AdminUser from './models/AdminUser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_DIR = path.join(__dirname, 'storage');
const PDFS_DIR = path.join(UPLOADS_DIR, 'pdfs');
const COMMUNITY_DIR = path.join(UPLOADS_DIR, 'community');
const DIST_DIR = path.join(__dirname, 'dist'); // built React app (public homepage only)
const ADMIN_HTML = path.join(__dirname, 'admin.html'); // standalone admin page (not part of the React build)

for (const dir of [UPLOADS_DIR, PDFS_DIR, COMMUNITY_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const DEFAULT_CATEGORIES = [
  { slug: 'exclusive', name_en: 'Exclusive', name_te: 'ఎక్స్‌క్లూసివ్' },
  { slug: 'sports', name_en: 'Sports', name_te: 'క్రీడలు' },
  { slug: 'entertainment', name_en: 'Entertainment', name_te: 'వినోదం' },
  { slug: 'business', name_en: 'Business', name_te: 'వ్యాపారం' },
  { slug: 'events', name_en: 'Events', name_te: 'ఈవెంట్స్' },
  { slug: 'crime', name_en: 'Crime', name_te: 'క్రైమ్' },
  { slug: 'political', name_en: 'Political', name_te: 'రాజకీయం' },
];

async function seedDefaults() {
  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
    console.log('Seeded default categories');
  }
  await SiteInfo.getSingleton();
  await AdminUser.ensureSeedAdmin();
}

/* ─── Multer storage: article PDFs ───────────────────────────────────────── */
const pdfStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PDFS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.pdf';
    cb(null, `${Date.now()}-${randomUUID()}${ext}`);
  },
});

function pdfFileFilter(req, file, cb) {
  const okMime = file.mimetype === 'application/pdf';
  const okExt = path.extname(file.originalname).toLowerCase() === '.pdf';
  if (okMime && okExt) cb(null, true);
  else cb(new Error('Only PDF files are allowed'));
}

const uploadPdf = multer({
  storage: pdfStorage,
  fileFilter: pdfFileFilter,
  limits: { fileSize: 40 * 1024 * 1024 }, // 40MB
});

const uploadArticlePdf = uploadPdf.fields([{ name: 'pdf', maxCount: 1 }]);

/* ─── Multer storage: community submission images ───────────────────────── */
const communityImageStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, COMMUNITY_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    cb(null, `${Date.now()}-${randomUUID()}${ext}`);
  },
});

function imageFileFilter(req, file, cb) {
  if (file.mimetype.startsWith('image/')) cb(null, true);
  else cb(new Error('Only image files are allowed'));
}

const uploadCommunityImages = multer({
  storage: communityImageStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 8 * 1024 * 1024, files: 5 }, // 8MB each, up to 5 files
}).fields([{ name: 'files', maxCount: 5 }]);

/* ─── App setup ───────────────────────────────────────────────────────────── */
const app = express();
app.set('trust proxy', 1); // needed so req.ip is correct behind Render/Heroku/Nginx etc.
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'green-india-news-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 8, // 8h
      secure: process.env.NODE_ENV === 'production', // requires HTTPS in production
      sameSite: 'lax',
    },
  })
);
app.use('/uploads', express.static(UPLOADS_DIR));

function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: 'Not authenticated' });
}

function toBool(v, fallback = false) {
  if (v === undefined) return fallback;
  return v === 'true' || v === true;
}

function clientIp(req) {
  return req.ip || req.connection?.remoteAddress || '';
}

/* ─── Auth ────────────────────────────────────────────────────────────────── */
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const admin = await AdminUser.findOne({ username });
    if (!admin || !(await admin.checkPassword(password))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    req.session.isAdmin = true;
    req.session.username = admin.username;
    res.json({ username: admin.username });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/admin/me', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({ username: req.session.username || 'admin' });
  }
  res.status(401).json({ error: 'Not authenticated' });
});

app.patch('/api/admin/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    const admin = await AdminUser.findOne({ username: req.session.username });
    if (!admin || !(await admin.checkPassword(currentPassword))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    admin.passwordHash = await AdminUser.hashPassword(newPassword);
    await admin.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Could not update password.' });
  }
});

/* ─── Categories ──────────────────────────────────────────────────────────── */
app.get('/api/categories', async (req, res) => {
  const categories = await Category.find().sort({ name_en: 1 });
  res.json(categories.map((c) => c.toJSON()));
});

/* ─── Site info ───────────────────────────────────────────────────────────── */
app.get('/api/site-info', async (req, res) => {
  const info = await SiteInfo.getSingleton();
  res.json(info.toJSON());
});

app.put('/api/site-info', requireAuth, async (req, res) => {
  const info = await SiteInfo.getSingleton();
  Object.assign(info, req.body || {});
  await info.save();
  res.json(info.toJSON());
});

/* ─── Articles (public) ──────────────────────────────────────────────────── */
app.get('/api/news', async (req, res) => {
  const { category, search } = req.query;
  const filter = {};
  if (category) filter.category = category;
  if (search) {
    const q = String(search);
    filter.$or = [
      { title_en: { $regex: q, $options: 'i' } },
      { title_te: { $regex: q, $options: 'i' } },
      { summary_en: { $regex: q, $options: 'i' } },
      { summary_te: { $regex: q, $options: 'i' } },
    ];
  }
  const articles = await Article.find(filter).sort({ publishedAt: -1 });
  res.json(articles.map((a) => a.toJSON()));
});

app.get('/api/news/:id', async (req, res) => {
  try {
    const article = await Article.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!article) return res.status(404).json({ error: 'Not found' });
    res.json(article.toJSON());
  } catch {
    res.status(404).json({ error: 'Not found' });
  }
});

/* ─── Articles (admin) ───────────────────────────────────────────────────── */
// NOTE: route is /api/admin/articles (not /api/admin/news) to match admin.html.
app.get('/api/admin/articles', requireAuth, async (req, res) => {
  const articles = await Article.find().sort({ publishedAt: -1 });
  res.json(articles.map((a) => a.toJSON()));
});

app.get('/api/admin/articles/:id', requireAuth, async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Not found' });
    res.json(article.toJSON());
  } catch {
    res.status(404).json({ error: 'Not found' });
  }
});

app.post('/api/admin/articles', requireAuth, uploadArticlePdf, async (req, res) => {
  try {
    const body = req.body || {};
    const pdfFile = req.files?.pdf?.[0];

    if (!body.title_en || !body.title_en.trim()) {
      return res.status(400).json({ error: 'title_en is required.' });
    }

    const article = await Article.create({
      title_en: body.title_en.trim(),
      title_te: (body.title_te || '').trim(),
      summary_en: (body.summary_en || '').trim(),
      summary_te: (body.summary_te || '').trim(),
      body_en: (body.body_en || '').trim(),
      body_te: (body.body_te || '').trim(),
      category: body.category || '',
      author: (body.author || '').trim(),
      imageUrl: body.imageUrl || '',
      pdfUrl: pdfFile ? `/uploads/pdfs/${pdfFile.filename}` : '',
      featured: toBool(body.featured),
      breaking: toBool(body.breaking),
      publishedAt: new Date(),
      views: 0,
    });

    res.status(201).json(article.toJSON());
  } catch (err) {
    res.status(400).json({ error: err.message || 'Upload failed' });
  }
});

app.put('/api/admin/articles/:id', requireAuth, uploadArticlePdf, async (req, res) => {
  try {
    const body = req.body || {};
    const existing = await Article.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const pdfFile = req.files?.pdf?.[0];

    // New PDF uploaded → replace, deleting the old file from disk.
    if (pdfFile && existing.pdfUrl) {
      const oldPath = path.join(UPLOADS_DIR, existing.pdfUrl.replace(/^\/uploads\//, ''));
      fs.unlink(oldPath, () => {});
    }
    // "Remove PDF" checked with no replacement → clear it, deleting old file.
    if (!pdfFile && toBool(body.removePdf) && existing.pdfUrl) {
      const oldPath = path.join(UPLOADS_DIR, existing.pdfUrl.replace(/^\/uploads\//, ''));
      fs.unlink(oldPath, () => {});
      existing.pdfUrl = '';
    }

    existing.title_en = body.title_en ?? existing.title_en;
    existing.title_te = body.title_te ?? existing.title_te;
    existing.summary_en = body.summary_en ?? existing.summary_en;
    existing.summary_te = body.summary_te ?? existing.summary_te;
    existing.body_en = body.body_en ?? existing.body_en;
    existing.body_te = body.body_te ?? existing.body_te;
    existing.category = body.category ?? existing.category;
    existing.author = body.author ?? existing.author;
    existing.imageUrl = body.imageUrl ?? existing.imageUrl;
    if (pdfFile) existing.pdfUrl = `/uploads/pdfs/${pdfFile.filename}`;
    if (body.featured !== undefined) existing.featured = toBool(body.featured, existing.featured);
    if (body.breaking !== undefined) existing.breaking = toBool(body.breaking, existing.breaking);

    await existing.save();
    res.json(existing.toJSON());
  } catch (err) {
    res.status(400).json({ error: err.message || 'Update failed' });
  }
});

app.delete('/api/admin/articles/:id', requireAuth, async (req, res) => {
  const removed = await Article.findByIdAndDelete(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Not found' });

  if (removed.pdfUrl) {
    const pdfPath = path.join(UPLOADS_DIR, removed.pdfUrl.replace(/^\/uploads\//, ''));
    fs.unlink(pdfPath, () => {});
  }
  res.json({ ok: true });
});

/* ─── Community voices (public) ──────────────────────────────────────────── */
// Public listing only ever shows admin-approved posts.
app.get('/api/community', async (req, res) => {
  const posts = await CommunityPost.find({ approved: true }).sort({ submittedAt: -1 });
  res.json(posts.map((p) => p.toJSON()));
});

app.post('/api/community', uploadCommunityImages, async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title || !body.title.trim()) {
      return res.status(400).json({ error: 'Title is required.' });
    }
    const files = req.files?.files || [];
    const post = await CommunityPost.create({
      title: body.title.trim(),
      name: (body.name || '').trim(),
      email: (body.email || '').trim(),
      category: body.category || '',
      message: (body.message || '').trim(),
      images: files.map((f) => `/uploads/community/${f.filename}`),
      likes: 0,
      likedBy: [],
      comments: [],
      approved: false,
      ip: clientIp(req),
      submittedAt: new Date(),
    });
    res.status(201).json({
      ...post.toJSON(),
      notice: 'Thanks for sharing! Your story will appear once approved by our team.',
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Submission failed' });
  }
});

app.post('/api/community/:id/like', async (req, res) => {
  const post = await CommunityPost.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  const token = req.body?.likerToken;
  if (token && !post.likedBy.includes(token)) {
    post.likedBy.push(token);
    post.likes = post.likedBy.length;
    await post.save();
  }
  res.json(post.toJSON());
});

app.post('/api/community/:id/comment', async (req, res) => {
  const post = await CommunityPost.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  const text = (req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Comment text is required.' });
  post.comments.push({ name: req.body?.name || 'Reader', text, createdAt: new Date() });
  await post.save();
  res.json(post.toJSON());
});

/* ─── Community voices (admin moderation) ────────────────────────────────── */
app.get('/api/admin/community', requireAuth, async (req, res) => {
  const posts = await CommunityPost.find().sort({ submittedAt: -1 });
  res.json(posts.map((p) => p.toJSON()));
});

app.patch('/api/admin/community/:id/approval', requireAuth, async (req, res) => {
  const post = await CommunityPost.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  post.approved = toBool(req.body?.approved, post.approved);
  await post.save();
  res.json(post.toJSON());
});

app.delete('/api/admin/community/:id', requireAuth, async (req, res) => {
  const removed = await CommunityPost.findByIdAndDelete(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Not found' });
  for (const url of removed.images || []) {
    const filePath = path.join(UPLOADS_DIR, url.replace(/^\/uploads\//, ''));
    fs.unlink(filePath, () => {});
  }
  res.json({ ok: true });
});

/* ─── Contact form (public) ──────────────────────────────────────────────── */
app.post('/api/contact', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.email || !body.message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    await ContactMessage.create({
      name: body.name.trim(),
      email: body.email.trim(),
      subject: (body.subject || '').trim(),
      message: body.message.trim(),
      ip: clientIp(req),
      read: false,
      receivedAt: new Date(),
    });
    res.status(201).json({ notice: 'Thanks for reaching out — we will get back to you soon.' });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not send message.' });
  }
});

/* ─── Contact messages (admin) ───────────────────────────────────────────── */
app.get('/api/admin/messages', requireAuth, async (req, res) => {
  const msgs = await ContactMessage.find().sort({ receivedAt: -1 });
  res.json(msgs.map((m) => m.toJSON()));
});

app.patch('/api/admin/messages/:id/read', requireAuth, async (req, res) => {
  const msg = await ContactMessage.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
  if (!msg) return res.status(404).json({ error: 'Not found' });
  res.json(msg.toJSON());
});

app.delete('/api/admin/messages/:id', requireAuth, async (req, res) => {
  const removed = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

/* ─── Admin page: served only at the clean /admin path ──────────────────── */
// admin.html is a standalone static page (its own CSS/JS, not built by Vite).
// Only the extension-less /admin path can reach it.
app.get('/admin', (req, res) => {
  res.sendFile(ADMIN_HTML);
});

// Block direct access to the raw /admin.html filename — send people to /admin instead.
app.get('/admin.html', (req, res) => {
  res.redirect(301, '/admin');
});

/* ─── Serve the built React app (public homepage) ────────────────────────── */
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  // SPA fallback: any non-API, non-upload, non-admin route returns index.html
  // so client-side routes on the public site work on refresh/direct navigation.
  app.get(/^\/(?!api|uploads|admin).*/, (req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send(
      'Build not found. Run "npm run build" then restart, or run "npm run dev" for local development with the Vite dev server on a separate port.'
    );
  });
}

/* ─── Multer / generic error handling ────────────────────────────────────── */
// Must be registered last — Express only routes errors to handlers defined
// after the route that threw them.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err) return res.status(400).json({ error: err.message || 'Request failed' });
  next();
});

const PORT = process.env.PORT || 3000;

connectDB()
  .then(seedDefaults)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Green India News server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
