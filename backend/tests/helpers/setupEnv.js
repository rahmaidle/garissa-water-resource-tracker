// Ensures src/config/env.js has safe, deterministic values during tests,
// even if no .env file exists in this environment. dotenv.config() (called
// inside src/config/env.js) will NOT override variables already set here.
process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-jwt-refresh-secret';
process.env.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
process.env.RATE_LIMIT_WINDOW_MS = process.env.RATE_LIMIT_WINDOW_MS || '900000';
process.env.RATE_LIMIT_MAX = process.env.RATE_LIMIT_MAX || '1000';
// DB values are only used by tests that intentionally connect to a real
// database (tests/integration). Unit tests always mock src/config/db.
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_PORT = process.env.DB_PORT || '5432';
process.env.DB_NAME = process.env.DB_NAME || 'gwrt_test_db';
process.env.DB_USER = process.env.DB_USER || 'gwrt_user';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'change_me';
