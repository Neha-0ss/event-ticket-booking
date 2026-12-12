import express from 'express';

const app = express();

// Lets the server read JSON sent in request bodies
app.use(express.json());

// Health check: confirms the server is alive
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default app;