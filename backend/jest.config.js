module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest'
  },
  transformIgnorePatterns: [
    "node_modules/(?!(@aws-sdk|nanoid)/)",
  ],
  coveragePathIgnorePatterns: [
    '/node_modules/',
    '/shared/utils/',
    '/services/admin/lib/'
  ],
  coverageThreshold: {
    global: {
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
