import { createApp } from './app.js';
import { config } from './config/env.js';
import { registerListeners } from './events/listeners/index.js';

registerListeners();
createApp().listen(config.port, config.host, () => {
  console.log(`Daily Dive API on http://localhost:${config.port}`);
});
