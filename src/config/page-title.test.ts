import { expect, it } from "vitest";
import { pageTitle } from "./page-title";

it("names the brand exactly once", () => {
  expect(pageTitle("King Studio", "Circles House Barcelona")).toBe("King Studio · Circles House Barcelona");
  expect(pageTitle("Kitchen", "Andorra")).toBe("Kitchen · Andorra · Circles House");
  expect(pageTitle("Movie Night")).toBe("Movie Night · Circles House");
});
