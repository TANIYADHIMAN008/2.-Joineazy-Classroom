require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { init } = require('./db');
const { auth } = require('./middleware');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json());
app.get('/api/health', (_, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courses', auth, require('./routes/courses'));
app.use('/api', auth, require('./routes/groups'));
app.use('/api', auth, require('./routes/assignments'));
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Something went wrong' }); });

init()
  .then(() => app.listen(process.env.PORT || 4000, () => console.log('API running')))
  .catch((e) => { console.error('DB init failed', e); process.exit(1); });
