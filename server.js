const express = require('express');
const cors = require('cors');
const multer = require('multer');

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ limits: { fileSize: 200 * 1024 * 1024 } });
const jobs = {};
const PRICE_PER_MINUTE = 5000;
const TEST_MODE = !process.env.HEYGEN_API_KEY;

app.get('/', (req, res) => {
  res.json({ app: 'KWorld AI Dub', status: 'online', testMode: TEST_MODE });
});

app.post('/api/upload', upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Hakuna video' });

  const minutes = Math.max(1, Math.ceil(Number(req.body.minutes) || 1));
  const jobId = Date.now().toString();

  jobs[jobId] = {
    id: jobId,
    fileName: req.file.originalname,
    minutes,
    price: minutes * PRICE_PER_MINUTE,
    status: 'waiting_payment',
    createdAt: new Date().toISOString()
  };

  res.json(jobs[jobId]);
});

app.post('/api/pay/:id', (req, res) => {
  const job = jobs[req.params.id];
  if (!job) return res.status(404).json({ error: 'Job haipo' });

  // TEST MODE: baadaye hapa tunaunganisha payment gateway
  job.status = 'processing';

  setTimeout(() => {
    job.status = TEST_MODE ? 'test_completed' : 'processing_heygen';
    job.message = TEST_MODE
      ? 'Mfumo unafanya kazi. Weka HEYGEN_API_KEY ili ibadili kweli.'
      : 'Inabadilishwa na HeyGen';
  }, 5000);

  res.json(job);
});

app.get('/api/status/:id', (req, res) => {
  const job = jobs[req.params.id];
  if (!job) return res.status(404).json({ error: 'Job haipo' });
  res.json(job);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('KWorld backend running on ' + PORT));
