import { guestsDetail, stayDatesLabel, type Stay } from "./booking-search";

const WHATSAPP_PHONE = "34623328787";

export const whatsappMessages = {
  flexibleStay:
    "Hey! I'm interested in a flexible stay, is there something available between these dates: ",
  coworkingPass: "Hey! I have a few questions regarding the co-working pass",
  coworkingTour: "Hey! I want to book a tour for the Co-working space at Circles.",
  referral:
    "Hey I have a friend that wants to come to the house, can I get a referral code for both of us?",
  general: "Hey! I'd like to know more about Circles House.",
  membershipWaitlist: "Hey! I'd like to join the waiting list for the Circles House membership.",
} as const;

export function createWhatsAppUrl(message: string, phone = WHATSAPP_PHONE): string {
  const normalizedPhone = phone.replace(/\D/g, "");
  if (!normalizedPhone) throw new Error("A WhatsApp phone number is required.");

  const url = new URL(`https://wa.me/${normalizedPhone}`);
  url.searchParams.set("text", message);
  return url.toString();
}

/**
 * "Contact" on a room card: a WhatsApp message to the business number naming the room and house
 * and, when the visitor already searched, the dates and party.
 */
export function createRoomEnquiryUrl(
  room: { name: string; locationName?: string; houseLabel?: string },
  stay: Stay = {},
): string {
  const house = room.locationName || room.houseLabel;
  const lines = [`Hey! I'm interested in the ${room.name}${house ? ` at ${house}` : ""}.`];
  const dates = stayDatesLabel(stay, true);
  if (dates) lines.push(`Dates: ${dates}`);
  if (stay.guests) lines.push(`Guests: ${guestsDetail(stay.guests)}`);
  lines.push(dates ? "Is it available for these dates?" : "Could you tell me about availability?");
  return createWhatsAppUrl(lines.join("\n"));
}

/** "Monthly pass" + "+ FIXED DESK" → "Monthly pass + fixed desk"; plain subtitles are left out. */
function coworkingPlanName(plan: { title: string; subtitle?: string }): string {
  const addOn = plan.subtitle?.trim().match(/^\+\s*(.+)$/)?.[1];
  if (!addOn) return plan.title;
  return `${plan.title} + ${addOn === addOn.toUpperCase() ? addOn.toLowerCase() : addOn}`;
}

/**
 * Coworking pricing cards: "Contact" asks about the pass, "Apply now" asks to start it. Both name
 * the pass, its price and the house so the team can answer without a follow-up question.
 */
export function createCoworkingPassUrl(
  plan: { title: string; subtitle?: string; price?: string },
  house: string,
  intent: "contact" | "apply",
): string {
  const pass = `${coworkingPlanName(plan)}${plan.price ? ` (${plan.price})` : ""}`;
  return createWhatsAppUrl(
    intent === "apply"
      ? `Hey! I'd like to get the ${pass} at the ${house} coworking. What are the next steps?`
      : `Hey! I have a few questions about the ${pass} at the ${house} coworking.`,
  );
}

export function createDealWhatsAppUrl(title: string): string {
  return createWhatsAppUrl(`Hey! I'm interested in the offer: ${title}`);
}

export function isWhatsAppUrl(href: string): boolean {
  try {
    const { hostname } = new URL(href);
    return hostname === "wa.me" || hostname === "whatsapp.com" || hostname.endsWith(".whatsapp.com");
  } catch {
    return false;
  }
}

export function getWhatsAppLinkAttributes(
  href: string | undefined,
  target?: string,
  rel?: string,
): { target?: string; rel?: string } {
  if (href && isWhatsAppUrl(href)) {
    return { target: "_blank", rel: "noreferrer" };
  }

  return { target, rel };
}

/** The footer always offers WhatsApp (the business number) after the CMS social links. */
export function withWhatsAppSocial<T extends { network: string; label: string; href: string }>(socials: T[]): T[] {
  if (socials.some((social) => social.network === "whatsapp")) return socials;
  return [...socials, { network: "whatsapp", label: "WhatsApp", href: whatsappLinks.general } as T];
}

export const whatsappLinks = {
  flexibleStay: createWhatsAppUrl(whatsappMessages.flexibleStay),
  coworkingPass: createWhatsAppUrl(whatsappMessages.coworkingPass),
  coworkingTour: createWhatsAppUrl(whatsappMessages.coworkingTour),
  referral: createWhatsAppUrl(whatsappMessages.referral),
  general: createWhatsAppUrl(whatsappMessages.general),
  membershipWaitlist: createWhatsAppUrl(whatsappMessages.membershipWaitlist),
  community: "https://chat.whatsapp.com/IC3c9ZibNzz4hEcZOXHzYc?mode=ems_copy_c",
} as const;
