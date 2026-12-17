import path from 'node:path';
import { SERVER_ROOT } from './env.js';

function positiveInt(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const PORT = positiveInt(process.env.PORT, 3000);
export const CLIENT_ORIGIN = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').trim();
export const JWT_SECRET = process.env.JWT_SECRET || '';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
export const DB_FILE = path.resolve(SERVER_ROOT, process.env.DB_FILE || './data/studytrack.db');

export function assertServerConfig() {
  if (JWT_SECRET.length < 32) {
    console.error(
      'JWT_SECRET is missing or shorter than 32 characters. ' +
        'Copy server/.env.example to server/.env and set a long random value.'
    );
    process.exit(1);
  }
}
