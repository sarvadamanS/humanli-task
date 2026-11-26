// Local development entry. On Vercel, api/index.ts is used instead.
import app from './app';
import { env } from './config/env';

app.listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}`));
