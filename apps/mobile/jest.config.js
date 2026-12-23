module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.tsx'],
  testTimeout: 20000,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
