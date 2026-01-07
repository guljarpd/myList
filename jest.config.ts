import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.ts'],
  setupFilesAfterEnv: [],
  verbose: false,
  moduleFileExtensions: ['ts', 'js', 'json'],
  collectCoverage: false
};

export default config;

