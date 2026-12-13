import cors from 'cors';
import express from 'express';
import { buildCorsOptions } from './config/cors';
import { config } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import bookingRoutes from './routes/bookingRoutes';
import eventRoutes from './routes/eventRoutes';

const app = express();

// Lets the React frontend (a different origin) call this API.
app.use(cors(buildCorsOptions(config.corsOrigins)));

// Lets the server read JSON sent in request bodies
app.use(express.json());

// Health check: confirms the server is alive
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// These two must be registered last
app.use(notFoundHandler);
app.use(errorHandler);

export default app;