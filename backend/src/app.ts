import express from 'express';
import authRoutes from './routes/authRoutes';
import eventRoutes from './routes/eventRoutes';
import { errorHandler } from './middleware/errorHandler';


const app = express();

// Lets the server read JSON sent in request bodies
app.use(express.json());

// Health check: confirms the server is alive
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);

// Must be registered last so it catches errors from everything above
app.use(errorHandler);

export default app;