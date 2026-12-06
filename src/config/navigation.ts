import type { NavigationItem, SiteNavigation } from "@/domain/navigation";

export const routes = {
  home: "/home",
  rooms: "/rooms",
  deals: "/deals",
  memberships: "/memberships",
  lifeAtCircles: "/life-at-circles",
  whatIsCircles: "/what-is-circles",
  team: "/team",
  forInvestors: "/investors",
  partnerships: "/partnerships",
  ambassadors: "/ambassadors",
  events: "/events",
  posts: "/posts",
  postCategory: (category: string) => `/posts?category=${encodeURIComponent(category)}`,
  location: (city: string) => `/locations/${city}`,
  locationRoom: (city: string, room: string) => `/locations/${city}/rooms/${room}`,
  locationSpace: (city: string, space: string) => `/locations/${city}/spaces/${space}`,
  coworking: (city: string) => `/coworking/${city}`,
  cityEvents: (city: string) => `/events?location=${encodeURIComponent(city)}`,
  event: (slug: string) => `/events/${slug}`,
  cityRooms: (city: string) => `/rooms/${city}`,
  stayCampaign: (city: string, period: string) => `/locations/${city}/stays/${period}`,
  program: (slug: string) => `/programs/${slug}`,
  legal: {
    terms: "/legal/terms",
    cookies: "/legal/cookies",
    notice: "/legal/notice",
    privacy: "/legal/privacy",
  },
} as const;

const locations = [
  { status: "link", label: "Barcelona, Spain", href: routes.location("barcelona"), image: "/images/locations/barcelona/house-exterior.png" },
  { status: "comingSoon", label: "Andorra, Andorra", badge: "Coming soon", image: "/images/locations/andorra/landscape.png" },
] satisfies readonly NavigationItem[];

const coliving: NavigationItem = {
  status: "link",
  label: "Coliving",
  href: routes.location("barcelona"),
  menuLabel: "Coliving at",
  children: locations,
};

const coworking: NavigationItem = {
  status: "link",
  label: "Coworking",
  href: routes.coworking("barcelona"),
  menuLabel: "Coworking at",
  children: [
    { status: "link", label: "Barcelona, Spain", href: routes.coworking("barcelona"), image: "/images/locations/barcelona/house-exterior.png" },
    { status: "comingSoon", label: "Andorra, Andorra", badge: "Coming soon", image: "/images/locations/andorra/landscape.png" },
  ],
};

const community: NavigationItem = {
  status: "link",
  label: "Community",
  href: routes.lifeAtCircles,
  children: [
    { status: "link", label: "Life@Circles", href: routes.lifeAtCircles },
    { status: "link", label: "Members Hub", href: routes.memberships },
  ],
};

const happeningNow: NavigationItem = {
  status: "link",
  label: "Happening now",
  href: routes.events,
  children: [
    { status: "link", label: "All events", href: routes.events },
    { status: "link", label: "Barcelona events", href: routes.cityEvents("barcelona") },
    { status: "link", label: "Founders Month", href: routes.program("founders-month") },
  ],
};

const dealsNavigation = { status: "link", label: "Deals", href: routes.deals } as const;

export const bookStayLink = { status: "link", label: "Book a Stay", href: routes.rooms } as const;

/** Sample menu for fixtures, and the fallback when the CMS menu cannot be read. */
export const siteNavigation: SiteNavigation = {
  header: {
    locations,
    primary: [coliving, coworking, happeningNow, dealsNavigation],
    actions: {
      book: bookStayLink,
    },
  },
  footer: {
    main: [coliving, coworking, community, happeningNow, dealsNavigation, bookStayLink],
    extras: [
      { status: "link", label: "About", href: routes.whatIsCircles },
      { status: "link", label: "Team", href: routes.team },
      { status: "link", label: "Partnerships", href: routes.partnerships },
      { status: "link", label: "For investors", href: routes.forInvestors },
      { status: "link", label: "Ambassadors", href: routes.ambassadors },
      { status: "link", label: "News", href: routes.posts },
    ],
    legal: [
      { status: "link", label: "Terms & Conditions", href: routes.legal.terms },
      { status: "link", label: "Cookies Policy", href: routes.legal.cookies },
      { status: "link", label: "Legal Notice", href: routes.legal.notice },
      { status: "link", label: "Privacy Policy", href: routes.legal.privacy },
    ],
  },
};
