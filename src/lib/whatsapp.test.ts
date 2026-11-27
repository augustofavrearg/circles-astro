import { describe, expect, it } from "vitest";
import {
  createCoworkingPassUrl,
  createDealWhatsAppUrl,
  createRoomEnquiryUrl,
  createWhatsAppUrl,
  getWhatsAppLinkAttributes,
  isWhatsAppUrl,
  whatsappLinks,
  whatsappMessages,
} from "./whatsapp";

describe("WhatsApp links", () => {
  it("normalizes the phone number and preserves the complete message", () => {
    const url = new URL(createWhatsAppUrl("Hello & welcome", "+34 623 328 787"));

    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/34623328787");
    expect(url.searchParams.get("text")).toBe("Hello & welcome");
  });

  it("uses the audited production phone and messages for every direct conversation", () => {
    for (const [flow, message] of Object.entries(whatsappMessages)) {
      const url = new URL(whatsappLinks[flow as keyof typeof whatsappMessages]);
      expect(url.pathname).toBe("/34623328787");
      expect(url.searchParams.get("text")).toBe(message);
    }
  });

  it("rejects an empty phone number", () => {
    expect(() => createWhatsAppUrl("Hello", "---")).toThrow("A WhatsApp phone number is required.");
  });

  it("includes the complete offer title in deal conversations", () => {
    const title = "Book 3 weeks, get 1 extra week for free";
    const url = new URL(createDealWhatsAppUrl(title));

    expect(url.searchParams.get("text")).toBe(`Hey! I'm interested in the offer: ${title}`);
  });

  it("recognizes direct chats and community invitations", () => {
    expect(isWhatsAppUrl(whatsappLinks.general)).toBe(true);
    expect(isWhatsAppUrl(whatsappLinks.community)).toBe(true);
    expect(isWhatsAppUrl("https://api.whatsapp.com/send?phone=34623328787")).toBe(true);
    expect(isWhatsAppUrl("/rooms")).toBe(false);
    expect(isWhatsAppUrl("https://notwhatsapp.com")).toBe(false);
  });

  it("always opens WhatsApp destinations in a new tab", () => {
    expect(getWhatsAppLinkAttributes(whatsappLinks.general)).toEqual({
      target: "_blank",
      rel: "noreferrer",
    });
    expect(getWhatsAppLinkAttributes(whatsappLinks.community, "_self")).toEqual({
      target: "_blank",
      rel: "noreferrer",
    });
    expect(getWhatsAppLinkAttributes("/rooms", "_self", "nofollow")).toEqual({
      target: "_self",
      rel: "nofollow",
    });
  });
});

describe("room enquiry", () => {
  const room = { name: "King Studio + Terrace", locationName: "Circles House Barcelona" };
  const text = (url: string) => new URL(url).searchParams.get("text");

  it("names the room, dates and party when the visitor searched", () => {
    expect(text(createRoomEnquiryUrl(room, { checkIn: "2026-12-03", checkOut: "2026-12-09", guests: { adults: 2, children: 0 } }))).toBe(
      "Hey! I'm interested in the King Studio + Terrace at Circles House Barcelona.\nDates: 3 Dec 2026 – 9 Dec 2026\nGuests: 2 adults\nIs it available for these dates?",
    );
  });

  it("asks about availability without a search", () => {
    expect(text(createRoomEnquiryUrl(room))).toBe(
      "Hey! I'm interested in the King Studio + Terrace at Circles House Barcelona.\nCould you tell me about availability?",
    );
  });
});

describe("coworking pass", () => {
  const text = (url: string) => new URL(url).searchParams.get("text");
  const monthly = { title: "Monthly pass", subtitle: "30 days access", price: "150€ +VAT" };

  it("asks about the pass, its price and the house", () => {
    expect(text(createCoworkingPassUrl(monthly, "Circles House Barcelona", "contact"))).toBe(
      "Hey! I have a few questions about the Monthly pass (150€ +VAT) at the Circles House Barcelona coworking.",
    );
  });

  it("asks to start the pass", () => {
    expect(text(createCoworkingPassUrl(monthly, "Circles House Barcelona", "apply"))).toBe(
      "Hey! I'd like to get the Monthly pass (150€ +VAT) at the Circles House Barcelona coworking. What are the next steps?",
    );
  });

  it("names an add-on subtitle such as the fixed desk", () => {
    expect(text(createCoworkingPassUrl({ title: "Monthly pass", subtitle: "+ FIXED DESK", price: "180€ +VAT" }, "Circles House Barcelona", "apply"))).toBe(
      "Hey! I'd like to get the Monthly pass + fixed desk (180€ +VAT) at the Circles House Barcelona coworking. What are the next steps?",
    );
  });
});
