import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { registerEventListeners } from './events';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import routes from './routes';

registerEventListeners();

const app = express();

app.set('trust proxy', 1); // required behind Vercel's proxy (correct client IP for rate limiting)
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => res.json({ name: 'Helpdesk API', docs: '/api/health' }));
app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
