const express = require('express');
const cors = require('cors');
const multer = require('multer');

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ limits: { fileSize: 32 * 1024 * 1024 } });
const HEYGEN = 'https://api.heygen.com';
const KEY = process.env.HEYGEN_API_KEY;

app.get('/', (req, res) => {
  res.json({
    app: 'KWorld AI Dub',
    status: 'online',
    heygenConnected: Boolean(KEY),
    pricePerMinute: 5000
  });
});

// Pakia video -> HeyGen -> badili kuwa English
app.post('/api/translate', upload.single('video'), async (req, res) => {
  try {
    if (!KEY) return res.status(500).json({ error: 'HEYGEN_API_KEY haijawekwa Render' });
    if (!req.file) return res.status(400).json({ error: 'Hakuna video' });

    const language = req.body.language || 'English';

    // 1. Upload video HeyGen
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname);

    const assetRes = await fetch(HEYGEN + '/v3/assets', {
      method: 'POST',
      headers: { 'X-Api-Key': KEY },
      body: form
    });
    const asset = await assetRes.json();
    if (!assetRes.ok) return res.status(400).json({ error: 'Upload imeshindikana', details: asset });

    const assetId = asset.data.asset_id;

    // 2. Tengeneza translation
    const transRes = await fetch(HEYGEN + '/v3/video-translations', {
      method: 'POST',
      headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video: { type: 'asset_id', asset_id: assetId },
        output_languages: [language],
        mode: 'speed',
        title: 'KWorld - ' + req.file.originalname
      })
    });
    const trans = await transRes.json();
    if (!transRes.ok) return res.status(400).json({ error: 'Translation imeshindikana', details: trans });

    res.json({
      status: 'processing',
      translationId: trans.data.video_translation_ids[0],
      language
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Angalia kama imekamilika
app.get('/api/status/:id', async (req, res) => {
  try {
    const r = await fetch(HEYGEN + '/v3/video-translations/' + req.params.id, {
      headers: { 'X-Api-Key': KEY }
    });
    const data = await r.json();
    const job = data.data || {};
    res.json({
      status: job.status,
      videoUrl: job.video_url || null,
      error: job.failure_message || null
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('KWorld backend running on ' + PORT));
