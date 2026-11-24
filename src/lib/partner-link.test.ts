import { describe, expect, it } from "vitest";
import { partnerLink } from "./partner-link";

describe("partnerLink", () => {
  it("uses the partner URL from the CMS", () => {
    expect(partnerLink({ name: "Barcelona Tech City", href: "https://www.techbarcelona.com/en/" })).toEqual({
      href: "https://www.techbarcelona.com/en/",
      label: "Visit Barcelona Tech City",
      isFallback: false,
    });
  });

  it("falls back to a Google search for the name when there is no usable URL", () => {
    for (const href of [undefined, "", "   ", "javascript:alert(1)"]) {
      expect(partnerLink({ name: "Nomad in Transylvania", href })).toEqual({
        href: "https://www.google.com/search?q=Nomad+in+Transylvania",
        label: "Search Nomad in Transylvania on Google",
        isFallback: true,
      });
    }
  });
});
