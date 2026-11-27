import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DropLabel } from "./DropLabel";

describe("DropLabel", () => {
  it("renders the visible label and the repeated animation text", () => {
    const html = renderToStaticMarkup(<DropLabel label="View all" />);

    expect(html).toContain('class="nav-drop-clip"');
    expect(html).toContain('class="nav-drop-text"');
    expect(html).toContain('data-text="View all"');
    expect(html).toContain(">View all</span>");
  });

  it("keeps custom children while exposing a plain-text animation label", () => {
    const html = renderToStaticMarkup(<DropLabel label="Book now"><strong>Book now</strong></DropLabel>);

    expect(html).toContain('data-text="Book now"');
    expect(html).toContain("<strong>Book now</strong>");
  });
});
