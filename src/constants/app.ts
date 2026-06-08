export const APP_NAME = 'Offline Nurse Assistant';

export const DB_NAME = 'nurse-assistant.db';

export const SCHEMA_VERSION = 1;

// TODO: replace with your laptop's LAN IP before running the mobile app.
// Find it with `ipconfig` (Windows) / `ifconfig` (mac). Use http (no https) for json-server.
// Start the server with: npx json-server --watch sync-db.json --host 0.0.0.0 --port 3000
export const SYNC_BASE_URL = 'http://192.168.18.123:3000';
export const SYNC_TIMEOUT_MS = 10_000;
