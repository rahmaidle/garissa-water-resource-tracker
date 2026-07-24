module.exports = {
  testEnvironment: 'node',
  rootDir: '.',
  setupFiles: ['<rootDir>/tests/helpers/setupEnv.js'],
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/config/migrate.js',
    '!src/config/runSeed.js',
  ],
  coverageDirectory: 'coverage',
  clearMocks: true,
  verbose: true,
  testTimeout: 15000,
};
