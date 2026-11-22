import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest globals are off, so Testing Library cannot register its auto-cleanup: unmount after each test
// to avoid React work firing after jsdom is torn down ("window is not defined").
afterEach(cleanup);
