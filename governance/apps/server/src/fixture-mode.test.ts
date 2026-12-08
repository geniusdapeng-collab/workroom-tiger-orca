import { describe, expect, it } from "vitest";
import { fixtureMode } from "./fixture-mode.js";

describe("isolated test fixtures", () => {
  it("leaves an unconfigured workspace on the normal login path", () => {
    expect(fixtureMode({})).toBe(false);
    expect(fixtureMode({ NODE_ENV: "development" })).toBe(false);
  });

  it("allows fixtures only in an explicit local test context", () => {
    expect(fixtureMode({ NODE_ENV: "test" })).toBe(true);
    expect(fixtureMode({ NODE_ENV: "development", WORKLOOM_TEST_FIXTURES: "1" })).toBe(true);
    expect(fixtureMode({ WORKLOOM_TEST_FIXTURES: "1", SERVER_HOST: "0.0.0.0" })).toBe(false);
    expect(fixtureMode({ NODE_ENV: "production", WORKLOOM_TEST_FIXTURES: "1" })).toBe(false);
  });
});
