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
  month: (slug: string) => `/months/${slug}`,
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
  label: "Events",
  href: routes.events,
  children: [
    { status: "link", label: "All events", href: routes.events },
    { status: "link", label: "Barcelona events", href: routes.cityEvents("barcelona") },
    { status: "link", label: "Founders Month", href: routes.program("founders-month") },
  ],
};

const about: NavigationItem = {
  status: "link",
  label: "About",
  href: routes.whatIsCircles,
  children: [
    { status: "link", label: "What is Circles", href: routes.whatIsCircles },
    { status: "link", label: "Team", href: routes.team },
    { status: "link", label: "For Investors", href: routes.forInvestors },
    { status: "link", label: "Partnerships", href: routes.partnerships },
    { status: "link", label: "Ambassadors", href: routes.ambassadors },
  ],
};

const dealsNavigation = { status: "link", label: "Deals", href: routes.deals } as const;

/** Posts stay reachable from the footer ("News") but are not part of the header navbar. */
export function withoutPostsNavigation(items: readonly NavigationItem[]): readonly NavigationItem[] {
  return items.filter((item) => !(item.status === "link" && item.href === routes.posts));
}

/**
 * Header adjustments while the site is pre-launch: memberships are still in development (no header
 * link), "Events" reads "Happening now", and houses not open yet are listed in its menu as
 * Coming soon (e.g. "Andorra").
 */
export function withLaunchNavigation(items: readonly NavigationItem[], comingSoonPlaces: readonly string[] = []): readonly NavigationItem[] {
  return items
    .filter((item) => !(item.status === "link" && item.href === routes.memberships))
    .map((item) => {
      if (item.status !== "link" || item.href !== routes.events) return item;
      const children = item.children ?? [];
      const soon = comingSoonPlaces
        .filter((place) => !children.some((child) => child.label.toLowerCase().startsWith(place.toLowerCase())))
        .map((place): NavigationItem => ({ status: "comingSoon", label: place, badge: "Coming soon" }));
      return { ...item, label: "Happening now", children: [...children, ...soon] };
    });
}

/** "About" sits at the top of the footer Extras (with its Team, Partnerships… pages), not in Main. */
export function withAboutInFooterExtras(
  main: readonly NavigationItem[],
  extras: readonly NavigationItem[],
): { main: readonly NavigationItem[]; extras: readonly NavigationItem[] } {
  const isAbout = (item: NavigationItem) => item.status === "link" && (item.href === routes.whatIsCircles || item.label.toLowerCase() === "about");
  const about = main.find(isAbout);
  if (!about || extras.some(isAbout)) return { main: main.filter((item) => !isAbout(item)), extras };
  const { children: _children, ...link } = about as NavigationItem & { children?: unknown };
  return { main: main.filter((item) => !isAbout(item)), extras: [link as NavigationItem, ...extras] };
}

export function withDealsNavigation(items: readonly NavigationItem[]): readonly NavigationItem[] {
  if (items.some((item) => item.status === "link" && item.href === routes.deals)) return items;
  return [...items, dealsNavigation];
}

const ambassadorsNavigation = { status: "link", label: "Ambassadors", href: routes.ambassadors } as const;

export function withAmbassadorsFooterNavigation(items: readonly NavigationItem[]): readonly NavigationItem[] {
  if (items.some((item) => item.status === "link" && item.href === routes.ambassadors)) return items;

  const investorsIndex = items.findIndex((item) => item.status === "link" && item.href === routes.forInvestors);
  if (investorsIndex < 0) return [...items, ambassadorsNavigation];
  return [...items.slice(0, investorsIndex + 1), ambassadorsNavigation, ...items.slice(investorsIndex + 1)];
}

const primary = [
  coliving,
  coworking,
  community,
  happeningNow,
  about,
  dealsNavigation,
] satisfies readonly NavigationItem[];

export const bookStayLink = { status: "link", label: "Book a Stay", href: routes.rooms } as const;

export const siteNavigation: SiteNavigation = {
  header: {
    locations,
    primary,
    actions: {
      book: bookStayLink,
    },
  },
  footer: {
    main: [...primary, bookStayLink],
    extras: [
      { status: "link", label: "Team", href: routes.team },
      { status: "link", label: "Partnerships", href: routes.partnerships },
      { status: "link", label: "For investors", href: routes.forInvestors },
      ambassadorsNavigation,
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
