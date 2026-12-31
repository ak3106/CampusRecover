import app from './src/app.js';
import { connectDatabase } from './src/config/db.js';
import { assertRuntimeConfig, config } from './src/config/env.js';

assertRuntimeConfig();
await connectDatabase();

const server = app.listen(config.port, () => {
  console.log(`CampusRecover API listening on http://localhost:${config.port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received; shutting down`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
