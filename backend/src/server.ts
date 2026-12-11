import { createApp } from './app';
import { env } from './config/env';
import { ensureUploadDir } from './services/storage';

ensureUploadDir();
const app = createApp();

app.listen(env.port, () => {
  console.log(`Mazezha API server listening on http://localhost:${env.port}`);
});
