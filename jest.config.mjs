import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

/**
 * Functional tests only: server actions, universalApi, hooks and the lib helpers.
 * Components and pages are not tested here. Tests run in node by default; a
 * test that needs browser APIs (sessionStorage) opts in with a
 * "@jest-environment jsdom" docblock at the top of its file.
 *
 * @type {import('jest').Config}
 */
const config = {
  coverageProvider: "v8",
  testEnvironment: "node",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testMatch: ["**/__tests__/**/*.test.ts"],
  testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/", "<rootDir>/.claude/"],

  collectCoverageFrom: ["src/actions/**/*.ts", "src/hooks/**/*.ts", "src/lib/**/*.ts", "!src/**/__tests__/**"],
  coverageReporters: ["text-summary", "lcov", "json-summary"],
  // A ratchet, not a target: raise these as areas get covered, never lower them.
  coverageThreshold: {
    global: { statements: 90, branches: 80, functions: 90, lines: 90 },
    "./src/hooks/": { statements: 90, branches: 80, functions: 90, lines: 90 },
    "./src/actions/": { statements: 90, branches: 80, functions: 90, lines: 90 },
    "./src/lib/api/": { statements: 90, branches: 80, functions: 90, lines: 90 },
    "./src/lib/utils/": { statements: 90, branches: 80, functions: 90, lines: 90 },
  },

  reporters: process.env.CI ? ["default", "github-actions"] : ["default"],
};

export default createJestConfig(config);
