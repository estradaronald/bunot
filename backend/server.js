require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const authRoutes = require('./routes/authRoutes');
const drawRoutes = require('./routes/draw_routes');

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing. Check your environment variables.');
if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is missing. Check your environment variables.');

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: 'bunutan.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions' }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));
app.use('/api/auth', authRoutes);
app.use('/api/draw', drawRoutes);
app.use(express.static(path.join(__dirname, '../frontend')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../frontend/login.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/html/dashboard.html')));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

// Vercel imports this Express app as a serverless function.
module.exports = app;

// Local development remains: npm run dev
if (require.main === module) {
  const connectDB = require('./config/db');
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => app.listen(PORT, () => console.log(`Bunutan app running at http://localhost:${PORT}`)))
    .catch(error => {
      console.error('Server startup failed:', error.message);
      process.exit(1);
    });
}
