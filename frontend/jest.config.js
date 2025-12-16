module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        jsx: 'react-jsx',
      },
    }],
  },
  coveragePathIgnorePatterns: [
    '/node_modules/',
    '/hooks/',
    '/lib/api/',
    '/types/',
  ],
  coverageThreshold: {
    global: {
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
