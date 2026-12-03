import { describe, expect, it } from "vitest";
import { resolveLegacyRedirect } from "./legacy-redirects";

const resolve = (path: string) => resolveLegacyRedirect(new URL(path, "https://www.circles.house"));
const to = (path: string) => resolve(path)?.location;

describe("legacy redirects", () => {
  it("moves blog posts permanently, whatever their slug", () => {
    expect(resolve("/post/coliving-barcelona-entrepreneurs")).toEqual({
      location: "/posts/coliving-barcelona-entrepreneurs",
      status: 301,
    });
    expect(to("/post/a-letter-from-circles-ceo-enric-solé")).toBe("/posts/a-letter-from-circles-ceo-enric-sol%C3%A9");
    expect(to("/post/100%")).toBe("/posts/100%25");
  });

  it("moves the blog index, categories and tags", () => {
    expect(to("/blog")).toBe("/posts");
    expect(to("/blog/page/3")).toBe("/posts");
    expect(to("/blog/tags/barcelona")).toBe("/posts");
    expect(to("/blog/categories/coliving")).toBe("/posts?category=coliving");
    expect(to("/blog/categories/coliving/page/2")).toBe("/posts?category=coliving");
    expect(to("/blog/categories/home-officde")).toBe("/posts?category=home-office");
  });

  it("moves pages ignoring case and trailing slash, and keeps the query", () => {
    expect(to("/Privacy-Policy/")).toBe("/legal/privacy");
    expect(to("/service-page/coworking-day-pass")).toBe("/coworking/barcelona");
    expect(to("/booking?utm_source=instagram")).toBe("/locations/barcelona?utm_source=instagram");
    expect(to("/blog/categories/travel?utm_source=x")).toBe("/posts?category=travel&utm_source=x");
  });

  it("only redirects Andorra temporarily", () => {
    expect(resolve("/and")).toEqual({ location: "/home", status: 302 });
  });

  it("ignores current routes, unknown pages and unsafe paths", () => {
    for (const path of ["/", "/home", "/team", "/posts", "/posts/example", "/blog-feed.xml", "/crm", "/constructor", "/post", "/post/a/b", "/post//example.com"]) {
      expect(resolve(path), path).toBeUndefined();
    }
  });
});
