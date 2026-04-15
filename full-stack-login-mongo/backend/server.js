const express = require('express');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const morgan = require('morgan');

dotenv.config();

const authRouter = require('./src/routes/auth');

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  // Fail fast if environment is not configured.
  console.error('Missing MONGODB_URI in environment');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(morgan('combined'));

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  })
);

const corsOrigin = (process.env.CORS_ORIGIN || '').trim();
if (corsOrigin) {
  app.use(cors({ origin: corsOrigin }));
}

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);

app.use((req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' });
});

async function main() {
  mongoose.set('strictQuery', true);

  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000
  });

  app.listen(PORT, () => {
    console.log(`API listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
