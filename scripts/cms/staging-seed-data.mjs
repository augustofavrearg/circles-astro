export const STAGING_SITE_ID = "26a062ff-2d9e-499e-9704-9fcd2907dc7e";

const whatsappUrl = (message) =>
  `https://wa.me/34623328787?text=${encodeURIComponent(message)}`;

const whatsappLinks = {
  coworkingPass: whatsappUrl("Hey! I have a few questions regarding the co-working pass"),
  coworkingTour: whatsappUrl("Hey! I want to book a tour for the Co-working space at Circles."),
  referral: whatsappUrl("Hey I have a friend that wants to come to the house, can I get a referral code for both of us?"),
  general: whatsappUrl("Hey! I'd like to know more about Circles House."),
  community: "https://chat.whatsapp.com/IC3c9ZibNzz4hEcZOXHzYc?mode=ems_copy_c",
};

export function reference(collectionId, key) {
  return { $seedReference: { collectionId, key } };
}

export function richContent(...paragraphs) {
  return {
    nodes: paragraphs.flatMap((text, index) => [
      ...(index > 0 ? [{ type: "PARAGRAPH" }] : []),
      {
        type: "PARAGRAPH",
        nodes: [
          {
            type: "TEXT",
            textData: { text, decorations: [] },
          },
        ],
        paragraphData: { textStyle: { textAlignment: "AUTO" } },
      },
    ]),
  };
}

export function galleryImage(src) {
  const match = src.match(
    /^wix:image:\/\/v1\/([^/]+)\/([^#]+)#(.+)$/,
  );
  if (!match) throw new Error(`Invalid Wix gallery image URL: ${src}`);

  const [, slug, encodedFileName, query] = match;
  const fileName = decodeURIComponent(encodedFileName);
  const params = new URLSearchParams(query);
  const width = Number(params.get("originWidth"));
  const height = Number(params.get("originHeight"));
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    throw new Error(`Wix gallery image is missing dimensions: ${src}`);
  }

  return {
    description: "",
    fileName,
    slug,
    alt: "",
    src,
    title: fileName,
    type: "image",
    settings: {
      focalPoint: [0.5, 0.5],
      height,
      width,
    },
  };
}

const page = (pageKey, pageType, routeKey, options = {}) => ({
  pageKey,
  pageType,
  routeKey,
  routeParam: options.routeParam,
  seoTitle: options.title ?? `${pageKey} · Circles House`,
  seoDescription:
    options.description ?? `Sandbox content for the ${pageKey} page.`,
  noIndex: true,
  published: true,
});

// Page FAQ drafts written from content already published on the site. They need business review
// before production: `editorialStatus: "draft-for-review"` marks them in this manifest.
const draftFaq = (faqKey, sortOrder, pages, question, ...answer) => ({
  key: faqKey,
  editorialStatus: "draft-for-review",
  data: { faqKey, question, answer: richContent(...answer), published: true, sortOrder },
  multiReferences: { pages },
});

export const pageFaqDrafts = [
  draftFaq("home.what-is-circles", 10, ["home"], "What is Circles House?",
    "Circles House is a coliving and coworking community for entrepreneurs, digital nomads and innovators: thoughtfully designed homes where you can live, work and build meaningful relationships."),
  draftFaq("home.locations", 11, ["home"], "Where are the Circles Houses?",
    "Our house is in Barcelona, in the hills above the city at Camí de Vallvidrera al Tibidabo 5. Circles House Andorra is coming soon."),
  draftFaq("home.join-community", 12, ["home"], "How do I join the community?",
    "Join Circles | Entrepreneur Hub, our WhatsApp community. There is no account, login or application form."),
  draftFaq("stays.how-to-book", 13, ["home", "rooms"], "How do I book a stay?",
    "Choose a room and select Choose dates. Availability, booking and payment are handled securely by our booking partner, Cloudbeds."),
  draftFaq("stays.member-discounts", 14, ["home", "rooms"], "Are there discounts for longer stays?",
    "Yes. Members save 15% on trips of 7+ nights, 30% on 30+ night trips and 35% on 60+ night trips."),
  draftFaq("rooms.flexible-dates", 20, ["rooms"], "Can I ask about flexible dates?",
    "Yes. Select Contact on any room to message our team on WhatsApp and ask about a flexible stay."),
  draftFaq("rooms.amenities", 21, ["rooms"], "What is included with each room?",
    "Every room lists its own amenities and the shared house amenities. Open a room to see its photos, details and, where available, the floor plan."),
  draftFaq("events.attend", 30, ["events"], "How do I join an event?",
    "Open any event to see its date, time and location. If you have questions about attending, message our team on WhatsApp."),
  draftFaq("events.locations", 31, ["events"], "Where do events take place?",
    "Events take place at our houses. Use the location filter to see what is happening in each city."),
  draftFaq("events.stay-updated", 32, ["events"], "How can I hear about upcoming events?",
    "Check this page regularly or join Circles | Entrepreneur Hub, our WhatsApp community, where we share what is happening."),
  draftFaq("deals.redeem", 40, ["deals"], "How do I use a deal?",
    "Select Book Now on the deal to message our team on WhatsApp. We will help you apply it to your stay."),
  draftFaq("deals.combine", 41, ["deals"], "Can I combine deals?",
    "No. Deals cannot be combined with other promotions unless a deal says otherwise. Check each deal's conditions."),
  draftFaq("deals.referral", 42, ["deals"], "How does the referral offer work?",
    "When you refer a friend to Circles House, you both receive a 10% discount on your monthly stay. It applies only to the first month and cannot be combined with other promotions."),
  draftFaq("posts.topics", 50, ["posts"], "What do you write about?",
    "Stories about community, coliving, coworking and the people building what comes next at Circles House."),
  draftFaq("posts.categories", 51, ["posts"], "Can I browse posts by topic?",
    "Yes. Use the category filters to see the posts on a specific topic."),
];

export const ROOMS_INTRO_TITLE = "Book Your Space at Circles:\nWhere Innovation Meets Community";

const pageSectionOverrides = {
  "home.hero": {
    body:
      "Circles House is a thriving community of entrepreneurs, digital nomads, and innovators. To ensure everyone is a good fit and adds value to our unique ecosystem, we’ve designed a simple and quick application process.",
  },
  "home.network": {
    eyebrow: "The Circles House network",
  },
  "home.happeningNow": {
    eyebrow: "Happening now",
    primaryCtaLabel: "View all",
    primaryRouteKey: "events",
  },
  "home.memberships": {
    eyebrow: "Join us",
    body:
      "Our digital community is where ambitious entrepreneurs come together with seamless opportunities to engage, share ideas, spark connections, and turn visions into reality.",
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
  },
  "home.introduction": {
    subtitle: "MANY LIFE EXPERIENCES",
    lead:
      "Circles House is a thriving community of entrepreneurs, digital nomads, and innovators. To ensure everyone is a good fit and adds value to our unique ecosystem, we’ve designed a simple and quick application process.",
    body:
      "We bring humans to the center of every decision. Kindness, love, respect, authenticity, and the desire to see your peers grow are key to creating personal and professional relationships that will last a lifetime.",
    primaryCtaLabel: "About us",
    primaryRouteKey: "what-is-circles",
  },
  "home.news": {
    eyebrow: "News",
  },
  // Figma "Book a stay" (868:5979): eyebrow and a two-line headline, no body copy.
  "rooms.intro": {
    eyebrow: "Book a stay",
    title: ROOMS_INTRO_TITLE,
    body: "",
  },
  "rooms.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
    secondaryCtaLabel: "Explore Barcelona",
    secondaryRouteKey: "location",
    secondaryRouteParam: "barcelona",
  },
  "rooms.empty": {
    body: "View every available room or choose another location.",
    primaryCtaLabel: "View every room",
    primaryRouteKey: "rooms",
  },
  "events.intro": {
    eyebrow: "Happening now",
    title: "Live Surrounded by Nature",
    subtitle:
      "See What Makes our Inspiring Coworking Spaces Perfect for Entrepreneurs and Innovators",
    body: undefined,
  },
  "memberships.intro": {
    eyebrow: "Memberships",
    body:
      "Join Circles Membership for exclusive access to locations, deals, events, and the Member Hub.\nIt’s where everything begins.",
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
    image: "wix:image://v1/db3e41_ab8ef1fd662d4c1f8e3b2cfd0280a420~mv2.png/circles-home--images--news--community-dinners--f75ddb36ba5d.png#originWidth=740&originHeight=493",
  },
  "memberships.benefits": {
    eyebrow: "Why join",
    image: "wix:image://v1/db3e41_2ad0bfec76db45ac9691194416187cbd~mv2.png/circles-home--images--locations--andorra--spa-pool--32dedc82ee57.png#originWidth=750&originHeight=750",
  },
  "memberships.hub": {
    eyebrow: "What is the hub",
    subtitle:
      "Circles Member Hub is a place for Members to connect, share networking opportunities, and view community events",
    body:
      "Explore the vibrant surroundings, immerse yourself in local culture, and discover hidden gems that await you at every turn. Whether you’re seeking relaxation or adventure, Circles Spaces has something for everyone.",
    gallery: [
      galleryImage("wix:image://v1/db3e41_40b4e090bf5f4dd891f21a59580c75ea~mv2.png/circles-home--images--home--introduction--circles-house-aerial--0f380d597fcd.png#originWidth=1024&originHeight=683"),
      galleryImage("wix:image://v1/db3e41_ff2237626df248c28dfce9c730348046~mv2.png/circles-home--images--home--membership--rooftop-community--4c356de8f838.png#originWidth=1707&originHeight=960"),
      galleryImage("wix:image://v1/db3e41_deffe48b4eef49b6a9f2e7de20e97c0b~mv2.png/circles-home--images--home--introduction--balcony-view--5d685d54f4ad.png#originWidth=280&originHeight=370"),
    ],
  },
  "memberships.pricing": {
    eyebrow: "Pricing",
  },
  "memberships.members": {
    eyebrow: "Members",
  },
  "memberships.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
  },
  "memberships.faq": {
    eyebrow: "FAQ",
  },
  "team.intro": {
    eyebrow: "Our team",
    primaryCtaLabel: "Meet the team",
    primaryRouteKey: "team",
    primaryAnchor: "team-members",
    title: "BEHIND CIRCLES",
    lead: "Countless personal adventures.",
    body:
      "Circles was shaped by people who have lived, built companies, and created homes across different cities and cultures. Together, they combine entrepreneurship, design, community building, and coliving expertise to create places where ambitious people can connect and grow.",
    note:
      "Different paths, one shared belief: meaningful homes begin with the people and relationships inside them.",
    image: "wix:image://v1/db3e41_ff2237626df248c28dfce9c730348046~mv2.png/circles-home--images--home--membership--rooftop-community--4c356de8f838.png#originWidth=1707&originHeight=960",
  },
  "team.members": {
    eyebrow: "Meet the team",
  },
  "team.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
  },
  "team.faq": {
    eyebrow: "FAQ",
  },
  "what-is-circles.intro": {
    eyebrow: "What is Circles",
    title: "ONE COMMUNITY, ONE HOME WORLDWIDE",
    lead: "A multitude of life journeys.",
    body:
      "Our mission is to build a global and decentralized modern boutique coliving chain for self-starters, entrepreneurs, and creators focused on creating meaningful relationships.\nWe strive to inspire humans to embrace digital nomadism and live a fulfilling life by exploring the world and working remotely.",
    note: "We create a culturally diverse international community through digital conscious nomadism.",
    image: "wix:image://v1/db3e41_40b4e090bf5f4dd891f21a59580c75ea~mv2.png/circles-home--images--home--introduction--circles-house-aerial--0f380d597fcd.png#originWidth=1024&originHeight=683",
  },
  "what-is-circles.purpose": {
    eyebrow: "Why join",
    body:
      "Here at Circles, our primary purpose is to create a culturally diverse international community through digital conscious nomadism.",
  },
  "what-is-circles.values": {
    eyebrow: "Why join",
  },
  "what-is-circles.edge": {
    body:
      "Sometimes pushing yourself to do things that make you uncomfortable is the best way to grow as a person. Explore every ambitious aspect outside of your comfort zone to live a brave and enriching life.",
    note: "Diamonds are made from pressure and so are we as humans.",
    image: "wix:image://v1/db3e41_deffe48b4eef49b6a9f2e7de20e97c0b~mv2.png/circles-home--images--home--introduction--balcony-view--5d685d54f4ad.png#originWidth=280&originHeight=370",
  },
  "what-is-circles.manifesto": {
    eyebrow: "Manifesto",
    lead: "To the curious, the courageous, the creatives, the doers—\nYou are welcome here.",
    body:
      "At Circles House, we believe in a new way of living and working—one that challenges isolation, fuels purpose, and cultivates connection. We are the intersection of human relationships, meaningful work, and personal wellbeing. Here, life isn’t compartmentalized—living and working converge into a richer, more intentional existence.\n\nWe exist to reinvent what it means to be home and what it means to build.\nIn a world fragmented by endless screens and solo pursuits, we choose community, collaboration, and consciousness.\nWe empower individuals to be creators of impact, not just consumers of space.",
    gallery: [
      galleryImage("wix:image://v1/db3e41_ff2237626df248c28dfce9c730348046~mv2.png/circles-home--images--home--membership--rooftop-community--4c356de8f838.png#originWidth=1707&originHeight=960"),
      galleryImage("wix:image://v1/db3e41_40b4e090bf5f4dd891f21a59580c75ea~mv2.png/circles-home--images--home--introduction--circles-house-aerial--0f380d597fcd.png#originWidth=1024&originHeight=683"),
      galleryImage("wix:image://v1/db3e41_ab8ef1fd662d4c1f8e3b2cfd0280a420~mv2.png/circles-home--images--news--community-dinners--f75ddb36ba5d.png#originWidth=740&originHeight=493"),
    ],
  },
  "what-is-circles.faq": {
    eyebrow: "FAQ",
  },
  "life-at-circles.intro": {
    eyebrow: "Life @ Circles",
    title: "A community where people grow, connect, and feel at home.",
    body:
      "Our digital community is where ambitious entrepreneurs come together with seamless opportunities to engage, share ideas, spark connections, and turn visions into reality.",
  },
  "life-at-circles.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
    secondaryCtaLabel: "Book a Stay",
    secondaryRouteKey: "rooms",
  },
  "life-at-circles.faq": {
    eyebrow: "FAQ",
  },
  "partnerships.intro": {
    eyebrow: "Partnerships",
    title: "Increase your rental revenue by up to +50%",
    lead: "Unlock new opportunities for your team.",
    body:
      "Circles is a coliving brand and operator that designs and manages residential and commercial properties to appeal to the growing market of remote workers and\ndistributed teams. We deliver exceptional performance to our partners through smart design and tech-enabled operations.",
    note: "We deliver exceptional performance to our partners through smart design and tech-enabled operations.",
    primaryCtaLabel: "Become a Partner",
    primaryExternalUrl: whatsappLinks.general,
  },
  "partnerships.partners": {
    eyebrow: "Why join",
    subtitle: "Partner of the month",
  },
  "partnerships.membership": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
    secondaryCtaLabel: "Book a Call",
    secondaryExternalUrl: whatsappLinks.general,
  },
  "partnerships.faq": {
    eyebrow: "FAQ",
  },
  "ambassadors.intro": {
    eyebrow: "Ambassadors",
    title: "Become a Circles Ambassador",
    lead: "At Circles, we love collaborating with people who naturally bring others together.",
    body:
      "If you enjoy our events and want to earn a referral fee when friends or followers join through you, we’d love to have you as an ambassador. The process is simple: apply below, and if approved, we’ll give you a unique referral code you can share. Every time someone joins a Circles event through your code, you earn a reward.",
    note: "No complicated dashboard — just a straightforward partnership.",
    primaryCtaLabel: "Become an Ambassador",
    primaryExternalUrl: whatsappLinks.referral,
    image: "wix:image://v1/db3e41_40b4e090bf5f4dd891f21a59580c75ea~mv2.png/circles-home--images--home--introduction--circles-house-aerial--0f380d597fcd.png#originWidth=1024&originHeight=683",
  },
  "ambassadors.faq": {
    eyebrow: "FAQ",
  },
  "for-investors.intro": {
    eyebrow: "For investors",
    title: "Open the world up to your team.",
    lead: "Unlock new opportunities for your team.",
    body:
      "Our team of founders are passionate about building this community of entrepreneurs and making a difference for digital nomads around the world to make them feel like they have a home away from home.",
    note: "We create a culturally diverse international community through digital conscious nomadism.",
    primaryCtaLabel: "Request a Quote",
    primaryExternalUrl: whatsappLinks.general,
    secondaryCtaLabel: "Book a Call",
    secondaryExternalUrl: whatsappLinks.general,
    image: "wix:image://v1/db3e41_40b4e090bf5f4dd891f21a59580c75ea~mv2.png/circles-home--images--home--introduction--circles-house-aerial--0f380d597fcd.png#originWidth=1024&originHeight=683",
  },
  "for-investors.benefits": {
    eyebrow: "Benefits",
  },
  "for-investors.features": {
    eyebrow: "Why invest",
  },
  "for-investors.band": {
    primaryCtaLabel: "Request a Quote",
    primaryExternalUrl: whatsappLinks.general,
    secondaryCtaLabel: "Book a Call",
    secondaryExternalUrl: whatsappLinks.general,
  },
  "for-investors.faq": {
    eyebrow: "FAQ",
  },
  "deals.list": {
    eyebrow: "Current offers",
    body: "There are no deals available right now.",
  },
  "coworking-barcelona.hero": {
    eyebrow: "Coworking @ Circles Barcelona",
    subtitle: "See What Makes our Inspiring Coworking Spaces Perfect for Entrepreneurs and Innovators",
    primaryCtaLabel: "Book a tour",
    primaryExternalUrl: whatsappLinks.coworkingTour,
  },
  "coworking-barcelona.spaces": {
    eyebrow: "Coworking spaces",
  },
  "coworking-barcelona.pricing": {
    eyebrow: "Why join",
    lead: "Includes access to:",
  },
  "coworking-barcelona.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
    secondaryCtaLabel: "Book a Stay",
    secondaryRouteKey: "rooms",
  },
  "coworking-barcelona.faq": {
    eyebrow: "FAQ",
  },
  "coworking-andorra.hero": {
    eyebrow: "Coworking @ Circles Andorra",
    subtitle: "Discover an inspiring coworking space in Andorra for entrepreneurs and innovators.",
    primaryCtaLabel: "Book a tour",
    primaryExternalUrl: whatsappLinks.coworkingTour,
  },
  "coworking-andorra.spaces": {
    eyebrow: "Coworking spaces",
  },
  "coworking-andorra.pricing": {
    eyebrow: "Why join",
    lead: "Includes access to:",
  },
  "coworking-andorra.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
    secondaryCtaLabel: "Explore Andorra",
    secondaryRouteKey: "location",
    secondaryRouteParam: "andorra",
  },
  "coworking-andorra.faq": {
    eyebrow: "FAQ",
  },
  "location-barcelona.hero": {
    eyebrow: "Location",
    lead: "The space",
    subtitle: "Your new home in Barcelona’s natural park.",
    body:
      "Located in a natural park and only a 5 minute walk from a metro station, our house in Vallvidrera is well-located and allows you to get anywhere quickly and easily.",
    primaryCtaLabel: "Book",
    primaryExternalUrl: "#rooms",
  },
  "location-barcelona.space": {
    lead: "Property amenities",
    body:
      "Circles House is a thriving community of entrepreneurs, digital nomads, and innovators. To ensure everyone is a good fit and adds value to our unique ecosystem, we’ve designed a simple and quick application process.",
  },
  "location-barcelona.rooms": {
    eyebrow: "Rooms",
    body:
      "Our house offers a range of thoughtfully designed rooms to suit various lifestyles, combining luxury and functionality. Whether you’re looking for a monthly stay or a flexible option, we’ve got you covered.",
  },
  "location-barcelona.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
  },
  "location-barcelona.experiences": {
    eyebrow: "Experience",
    subtitle: "Take your time, get to know the city",
  },
  "location-barcelona.location": {
    eyebrow: "Location",
    body:
      "Located in a natural park and only a 5 minute walk from a metro station, our house in Vallvidrera is well-located and allows you to get anywhere quickly and easily. Whether you want to go to the heart of Placa Catalunya, Barceloneta beach, or the mountains, the proximity of our house to the metro means all of this is possible.",
  },
  "location-barcelona.manager": {
    eyebrow: "Meet your House Manager",
    body:
      "I’ll make sure you will enjoy your time in Circles House—whether that’s joining our events, discovering the best work spots, or connecting with like-minded members who make this place special.\n\nConnect with fellow members who share your passions and interests, you’ll find that this community is what makes Circles House a truly special place to be.",
  },
  "location-barcelona.faq": {
    eyebrow: "FAQ",
  },
  "location-andorra.hero": {
    eyebrow: "Location",
    lead: "The house",
    subtitle: "A mountain home for living, working and reconnecting.",
    body:
      "Provisional staging copy for testing the Andorra location experience across devices and CMS filters.",
    primaryCtaLabel: "Explore rooms",
    primaryExternalUrl: "#rooms",
  },
  "location-andorra.space": {
    lead: "Property amenities",
    body:
      "A provisional mountain house experience combining coliving, shared spaces, wellness and local food.",
  },
  "location-andorra.rooms": {
    eyebrow: "Rooms",
    body:
      "Provisional room content used to validate a second location in the booking and room discovery flows.",
  },
  "location-andorra.band": {
    primaryCtaLabel: "Join on WhatsApp",
    primaryExternalUrl: whatsappLinks.community,
  },
  "location-andorra.experiences": {
    eyebrow: "Experience",
    subtitle: "Discover life in the Pyrenees",
  },
  "location-andorra.location": {
    eyebrow: "Location",
    body:
      "Provisional staging information for testing how the Andorra location is presented before final address and editorial content are approved.",
  },
  "location-andorra.manager": {
    eyebrow: "Meet your House Manager",
    body:
      "This provisional profile validates the location manager relationship and will be replaced with approved information.",
  },
  "location-andorra.faq": {
    eyebrow: "FAQ",
  },
  "stay-campaign.hero": {
    eyebrow: "Stay @ Circles House",
    title: "Say yes to a Month of New Experiences",
    body:
      "Make space for deep work, new ideas and the moments in between that keep you balanced and connected.",
    primaryCtaLabel: "Reserve now",
    primaryExternalUrl: "#rooms",
  },
  "stay-campaign.form": {
    eyebrow: "Join us",
    title: "Start your stay here",
    subtitle: "Complete the form to apply for your stay.",
  },
  "stay-campaign.space": {
    eyebrow: "The space",
    title: "Modern private lofts and shared rooftop spaces to live, work & play.",
  },
  "stay-campaign.rooms": {
    eyebrow: "Why join",
    body:
      "Our house offers a range of thoughtfully designed rooms to suit different lifestyles, combining comfort and functionality.",
  },
  "stay-campaign.band": {
    primaryCtaLabel: "View rooms",
    primaryRouteKey: "rooms",
  },
  "stay-campaign.events": {
    eyebrow: "Included this month",
  },
  "stay-campaign.faq": {
    eyebrow: "FAQ",
  },
};

const standardRoomFeatures = ["20m2", "Bathroom", "Terrace", "Desk", "360º View", "Couple friendly"];
const standardRoomAmenities = ["air-conditioning", "desk", "wardrobe-storage"];
const coworkingPlanIncludes = [
  "Coworking",
  "Social club",
  "Gym and Shower",
  "Meeting Rooms",
  "Booths",
  "Bar and free coffee",
  "Gardens",
  "Rooftop",
].join("\n\n");
const canonicalRooms = [
  {
    slug: "king-studio-terrace-sea-view",
    name: "King Studio + Terrace",
    occupancyType: "private",
    description: "Private studio with an ensuite bathroom and terrace, featuring a desk, wardrobe and air conditioning.",
    features: standardRoomFeatures,
    views: "Mountain View + Sea View",
    amenities: [...standardRoomAmenities, "terrace"],
  },
  {
    slug: "king-studio-terrace-city-view",
    name: "King Studio + Terrace",
    occupancyType: "private",
    description: "Private studio with an ensuite bathroom and terrace, featuring a desk, wardrobe and air conditioning.",
    features: standardRoomFeatures,
    views: "Mountain View + City View",
    amenities: [...standardRoomAmenities, "terrace"],
  },
  {
    slug: "king-studio",
    name: "King Studio",
    occupancyType: "private",
    description: "Private studio with an ensuite bathroom, featuring a desk, wardrobe and air conditioning.",
    features: standardRoomFeatures,
    views: "Mountain View",
    amenities: standardRoomAmenities,
  },
  {
    slug: "queen-suite",
    name: "Queen Suite",
    occupancyType: "private",
    description: "Private suite with an ensuite bathroom, featuring a desk, wardrobe and air conditioning.",
    features: standardRoomFeatures,
    views: "Sea View + City View",
    amenities: standardRoomAmenities,
  },
  {
    slug: "queen-room",
    name: "Queen Room",
    occupancyType: "private",
    description: "Private room with access to a shared bathroom, featuring a desk, wardrobe and air conditioning.",
    features: ["20m2", "Shared Bathroom", "Terrace", "Desk", "360º View", "Couple friendly"],
    views: "Mountain View",
    amenities: standardRoomAmenities,
  },
  {
    slug: "4-bed-shared-suite",
    name: "4 Bed Shared Suite",
    occupancyType: "shared",
    description: "Shared suite with four beds, bathroom access, dedicated storage and air conditioning.",
    features: standardRoomFeatures,
    views: "Sea View + City View",
    amenities: standardRoomAmenities,
  },
  {
    slug: "6-bed-shared-suite",
    name: "6 Bed Shared Suite",
    occupancyType: "shared",
    description: "Shared suite with six beds, bathroom access, dedicated storage and air conditioning.",
    features: standardRoomFeatures,
    views: "Sea View + City View",
    amenities: standardRoomAmenities,
  },
];

export const seedCollections = [
  {
    collectionId: "CHSiteSettings",
    keyField: "key",
    items: [
      {
        key: "global",
        data: {
          key: "global",
          siteName: "Circles House",
          defaultSeoTitle: "Circles House · Coliving and coworking community",
          defaultSeoDescription:
            "Live, work and connect with entrepreneurs and innovators at Circles House.",
          promotionText:
            "Members save 15% on trips of 7+ nights, 30% on 30+ night trips and 35% on 60+ night trips.",
          contactAbout:
            "Circles House is a community designed for entrepreneurs and innovators seeking a more meaningful way to live, work, and connect.",
          contactPhone: "+34 619 43 24 69",
          contactEmail: "hello@circles.house",
          contactAddress:
            "Camí de Vallvidrera al Tibidabo, 5 · 08017 Barcelona, Spain",
          copyrightTemplate: "© {year} circles.house · All rights reserved",
          newsletterTitle: "Join our Newsletter",
          newsletterDescription:
            "Join our newsletter to connect with a vibrant community of entrepreneurs and innovators at Circles House. Stay updated and be part of our unique ecosystem!",
          newsletterConsentText:
            "I agree to receive news and updates from Circles House.",
        },
        editorialStatus: "figma-with-provisional-email-and-promotion",
      },
    ],
  },
  {
    collectionId: "CHInterfaceCopy",
    keyField: "copyKey",
    items: [
      {
        key: "newsletter.emailPlaceholder",
        data: {
          copyKey: "newsletter.emailPlaceholder",
          value: "Enter your email",
          group: "newsletter",
          context: "Sandbox newsletter form placeholder",
        },
      },
      {
        key: "newsletter.success",
        data: {
          copyKey: "newsletter.success",
          value: "Thanks for joining the circle.",
          group: "newsletter",
          context: "Sandbox success message",
        },
      },
      {
        key: "newsletter.error",
        data: {
          copyKey: "newsletter.error",
          value: "Something went wrong. Please try again.",
          group: "newsletter",
          context: "Sandbox error message",
        },
      },
      {
        key: "common.comingSoon",
        data: {
          copyKey: "common.comingSoon",
          value: "Coming soon",
          group: "common",
          context: "Label for unavailable locations and services",
        },
      },
    ],
  },
  {
    collectionId: "CHPages",
    keyField: "pageKey",
    items: [
      {
        key: "home",
        data: page("home", "static", "home", {
          title: "Circles House · Coliving and coworking community",
          description:
            "Live, work and connect with entrepreneurs and innovators at Circles House.",
        }),
        editorialStatus: "figma",
      },
      {
        key: "rooms",
        data: page("rooms", "static", "rooms", {
          title: "Rooms · Circles House Barcelona",
          description:
            "Explore private studios, suites and shared rooms at Circles House Barcelona, then continue to Cloudbeds to check live availability.",
        }),
        editorialStatus: "figma",
      },
      { key: "events", data: page("events", "static", "events") },
      { key: "team", data: page("team", "static", "team") },
      {
        key: "memberships",
        data: page("memberships", "static", "memberships", {
          title: "Memberships · Circles House",
          description:
            "Join Circles Membership for access to locations, community events, partner benefits, and the Circles Member Hub.",
        }),
        editorialStatus: "figma-with-provisional-plan-and-application-url",
      },
      {
        key: "what-is-circles",
        data: page("what-is-circles", "static", "what-is-circles"),
      },
      {
        key: "life-at-circles",
        data: page("life-at-circles", "static", "life-at-circles"),
      },
      {
        key: "partnerships",
        data: page("partnerships", "static", "partnerships"),
      },
      {
        key: "deals",
        data: page("deals", "static", "deals", {
          title: "Deals · Circles House",
          description: "Current Circles House offers for coliving and coworking stays in Barcelona.",
        }),
      },
      {
        key: "posts",
        data: page("posts", "static", "posts", {
          title: "Posts · Circles House",
          description: "Stories about community, coliving, coworking and the people building what comes next at Circles House.",
        }),
      },
      {
        key: "ambassadors",
        data: page("ambassadors", "static", "ambassadors"),
      },
      {
        key: "for-investors",
        data: page("for-investors", "static", "for-investors", {
          title: "For Investors · Circles House",
          description:
            "Open the world up to your team with Circles House: homes built for work, a remote community and a dedicated account manager.",
        }),
      },
      {
        key: "location-barcelona",
        data: page("location-barcelona", "location", "location", {
          routeParam: "barcelona",
          title: "Circles House Barcelona",
          description:
            "Modern private lofts and shared rooftop spaces to live, work & play, a short walk from the metro in Vallvidrera.",
        }),
        editorialStatus: "figma",
        reconcile: true,
      },
      {
        key: "location-andorra",
        data: page("location-andorra", "location", "location", {
          routeParam: "andorra",
          title: "Circles House Andorra · Test preview",
          description:
            "Provisional staging page used to validate the Andorra location experience.",
        }),
        editorialStatus: "provisional-test-data",
      },
      {
        key: "coworking-barcelona",
        data: page("coworking-barcelona", "coworking", "coworking", {
          routeParam: "barcelona",
          title: "Coworking in Barcelona · Circles House",
          description:
            "Social club, living room, gym and booths surrounded by nature, with day, 10-day and monthly passes.",
        }),
        editorialStatus: "figma",
      },
      {
        key: "coworking-andorra",
        data: page("coworking-andorra", "coworking", "coworking", {
          routeParam: "andorra",
          title: "Coworking in Andorra · Circles House",
          description:
            "Discover coworking at Circles House Andorra, with day, 10-day and monthly passes.",
        }),
        editorialStatus: "provisional-clone-approved",
      },
      {
        key: "stay-campaign-template",
        data: page("stay-campaign-template", "month", "month", {
          title: "Stay at Circles House",
          description:
            "Explore rooms, spaces and community events for a Circles House stay.",
        }),
      },
    ],
  },
  {
    collectionId: "CHAmenities",
    keyField: "amenityKey",
    items: [
      ["coworking", "Coworking", "briefcase", "work", ["location"]],
      ["community-kitchen", "Community kitchen", "tools-kitchen", "living", ["location"]],
      ["high-speed-wifi", "High-speed Wi-Fi", "wifi", "work", ["location", "space"]],
      ["rooftop", "360º Rooftop", "rooftop", "community", ["location", "space"]],
      ["air-conditioning", "Air conditioning", "air-conditioning", "comfort", ["room"]],
      ["desk", "Desk", "desk", "work", ["room"]],
      ["wardrobe-storage", "Wardrobe / storage", "wardrobe", "storage", ["room"]],
      ["terrace", "Terrace", "terrace", "outdoor", ["room"]],
      ["booths", "Booths", "phone-booth", "work", ["space"]],
      ["meeting-room", "Meeting room", "meeting-room", "work", ["space"]],
      ["printing-area", "Printing area", "printing", "work", ["space"]],
      ["gym-and-shower", "Gym and shower", "gym", "wellness", ["space"]],
      ["event-room", "Event room", "events", "community", ["space"]],
    ].map(([amenityKey, label, iconKey, category, applicableTo], index) => ({
      key: amenityKey,
      data: {
        amenityKey,
        label,
        iconKey,
        category,
        applicableTo,
        published: true,
        sortOrder: index + 1,
      },
    })),
  },
  {
    collectionId: "CHLocations",
    keyField: "slug",
    items: [
      {
        key: "barcelona",
        data: {
          slug: "barcelona",
          name: "Circles House Barcelona",
          shortName: "Barcelona",
          city: "Barcelona",
          country: "Spain",
          timezone: "Europe/Madrid",
          status: "open",
          address: "Camí de Vallvidrera al Tibidabo 5, Barcelona",
          summary:
            "A coliving and coworking house in the hills above Barcelona.",
          accessLabel: "Members only",
          mapUrl: "https://maps.google.com/?q=Circles+House+Barcelona",
          featuredHome: true,
          homeSortOrder: 1,
          published: true,
          sortOrder: 1,
        },
        multiReferences: {
          amenities: ["community-kitchen", "coworking", "high-speed-wifi", "rooftop"],
        },
      },
      {
        key: "andorra",
        editorialStatus: "provisional-test-data",
        reconcile: true,
        data: {
          slug: "andorra",
          name: "Circles House Andorra",
          shortName: "Andorra",
          city: "Andorra la Vella",
          country: "Andorra",
          timezone: "Europe/Andorra",
          // Not open yet: the site marks everything Andorra as Coming soon and lists it after Barcelona.
          status: "comingSoon",
          summary: "A future Circles House location in the Pyrenees.",
          accessLabel: "Coming soon",
          featuredHome: true,
          homeSortOrder: 20,
          published: true,
          sortOrder: 20,
        },
        multiReferences: {
          amenities: ["community-kitchen", "high-speed-wifi"],
        },
      },
    ],
  },
  {
    collectionId: "CHPeople",
    keyField: "slug",
    items: [
      ...[
        {
          slug: "natalia-juncosa",
          name: "Natalia Juncosa",
          role: "Co-founder & Design Director",
          bio: "With a background in marketing and interior design, Natalia shapes every visual detail of Circles—from its identity to the spaces that turn houses into homes.",
          photo: "wix:image://v1/db3e41_888061da883948beae56e7ff3494f8fe~mv2.png/natalia-juncosa.png#originWidth=491&originHeight=594",
        },
        {
          slug: "enric-sole",
          name: "Enric Sole",
          role: "Co-founder & CEO",
          bio: "A serial entrepreneur, angel investor, and experienced digital nomad, Enric brings a global perspective to Circles and leads its community-driven vision.",
          photo: "wix:image://v1/db3e41_54d023b586014156943912c38603f1b5~mv2.png/enric-sole.png#originWidth=491&originHeight=491",
        },
        {
          slug: "loic-malsch",
          name: "Loic Malsch",
          role: "Co-founder",
          bio: "An entrepreneur with international experience launching and growing technology businesses, Loic brings expertise in teams, sales, marketing, and new markets.",
          photo: "wix:image://v1/db3e41_966add92a17f4795b2f41527e0f918bb~mv2.png/loic-malsch.png#originWidth=491&originHeight=518",
        },
        {
          slug: "karen-prats",
          name: "Karen Prats",
          role: "Co-founder",
          bio: "An entrepreneur and marketing specialist, Karen co-founded Go—PopUp and brings deep experience in building marketplaces and growing ambitious ideas.",
          photo: "wix:image://v1/db3e41_66be91e161de4b2bb197afb2dbf184be~mv2.png/karen-prats.png#originWidth=491&originHeight=405",
        },
        {
          slug: "vanina-arballo",
          name: "Vanina Arballo",
          role: "Creative",
          bio: "An artist and creative collaborator, Vanina helps shape the atmosphere and aesthetic details that make each Circles house distinctive and welcoming.",
          photo: "wix:image://v1/db3e41_3fa011412f774d3f9f169ea35c068474~mv2.png/vanina-arballo.png#originWidth=491&originHeight=455",
        },
        {
          slug: "gui-perdrix",
          name: "Gui Perdrix",
          role: "Co-founder",
          bio: "A coliving expert and author of The Art of Coliving, Gui has studied more than 100 coliving spaces and brings an international perspective on community-led living.",
          photo: "wix:image://v1/db3e41_507bab66df1a485f9d0da7eb1ca99926~mv2.png/gui-perdrix.png#originWidth=491&originHeight=518",
        },
      ].map((person, index) => ({
        key: person.slug,
        editorialStatus: "official-team-copy-refined",
        data: {
          ...person,
          personTypes: ["team"],
          location: reference("CHLocations", "barcelona"),
          published: true,
          sortOrder: (index + 1) * 10,
        },
      })),
      {
        key: "sandbox-house-manager",
        data: {
          slug: "sandbox-house-manager",
          personTypes: ["team", "house-manager"],
          name: "Alex Sandbox",
          role: "House Manager",
          bio: "Sandbox profile used to validate people and location references.",
          location: reference("CHLocations", "barcelona"),
          published: false,
          sortOrder: 1,
        },
      },
      {
        key: "sandbox-community-lead",
        data: {
          slug: "sandbox-community-lead",
          personTypes: ["team", "author"],
          name: "Sam Circle",
          role: "Community Lead",
          bio: "Sandbox author and team member.",
          location: reference("CHLocations", "barcelona"),
          published: false,
          sortOrder: 2,
        },
      },
      {
        key: "andorra-test-house-manager",
        editorialStatus: "provisional-test-data",
        data: {
          slug: "andorra-test-house-manager",
          personTypes: ["house-manager"],
          name: "Andorra Test Manager",
          role: "House Manager",
          bio: "Provisional staging profile used to validate the Andorra location page.",
          location: reference("CHLocations", "andorra"),
          published: true,
          sortOrder: 10,
        },
      },
      {
        key: "kimberly-defors",
        editorialStatus: "figma-bio-expanded-awaiting-approval",
        data: {
          slug: "kimberly-defors",
          personTypes: ["member"],
          name: "Kimberly Defors",
          role: "Member",
          bio: "A digital nomad specializing in branding, marketing, and wellness projects.",
          location: reference("CHLocations", "barcelona"),
          published: true,
          sortOrder: 3,
        },
      },
    ],
  },
  {
    collectionId: "CHSocialLinks",
    keyField: "networkKey",
    items: [
      ["whatsapp", "WhatsApp", whatsappLinks.general, "brand-whatsapp"],
      ["instagram", "Instagram", "https://www.instagram.com/", "brand-instagram"],
      ["linkedin", "LinkedIn", "https://www.linkedin.com/", "brand-linkedin"],
      ["youtube", "YouTube", "https://www.youtube.com/", "brand-youtube"],
    ].map(([networkKey, label, url, iconKey], index) => ({
      key: networkKey,
      data: { networkKey, label, url, iconKey, published: true, sortOrder: index + 1 },
    })),
  },
  {
    collectionId: "CHNavigationItems",
    keyField: "itemKey",
    items: [
      ["header.home", "header", "Home", "home"],
      ["header.locations", "header", "Coliving", "location", "barcelona"],
      ["header.coworking", "header", "Coworking", "coworking", "barcelona"],
      ["header.events", "header", "Events", "events"],
      ["header.events.all", "header", "All events", "events", undefined, "header.events"],
      ["header.events.barcelona", "header", "Barcelona", "events", "barcelona", "header.events"],
      ["header.month.june", "header", "June", "month", "june", "header.events"],
      ["header.founders-month", "header", "Founders Month", "program", "founders-month", "header.events"],
      ["header.memberships", "header", "Memberships", "memberships"],
      ["header.deals", "header", "Deals", "deals"],
      ["footer.team", "footer", "Team", "team"],
      ["footer.partnerships", "footer", "Partnerships", "partnerships"],
      ["footer.investors", "footer", "For investors", "for-investors"],
      ["footer.ambassadors", "footer", "Ambassadors", "ambassadors"],
      ["footer.news", "footerExtras", "News", "news"],
      ["footer.terms", "footerLegal", "Terms & Conditions", "terms"],
      ["footer.cookies", "footerLegal", "Cookies Policy", "cookies"],
      ["footer.notice", "footerLegal", "Legal Notice", "notice"],
      ["footer.privacy", "footerLegal", "Privacy Policy", "privacy"],
    ].map(([itemKey, area, label, routeKey, routeParam, parentKey], index) => ({
      key: itemKey,
      data: {
        itemKey,
        area,
        label,
        status: itemKey === "header.month.june" ? "hidden" : "active",
        routeKey,
        routeParam,
        parentKey,
        location:
          routeKey === "location"
            ? reference("CHLocations", "barcelona")
            : undefined,
        published: true,
        sortOrder: index + 1,
      },
    })),
  },
  {
    collectionId: "CHPageSections",
    keyField: "sectionKey",
    items: [
      ["home.hero", "home", "home.hero", "The coliving and coworking community, designed for entrepreneurs and innovators."],
      ["home.network", "home", "home.network", "A more meaningful way to live, work, and connect."],
      ["home.happeningNow", "home", "home.happeningNow", "Here's what's coming up"],
      ["home.memberships", "home", "home.memberships", "Become a Member"],
      ["home.introduction", "home", "home.introduction", "ONE COMMUNITY, ONE HOME WORLDWIDE"],
      ["home.news", "home", "home.news", "Latest announcements"],
      ["rooms.intro", "rooms", "rooms.intro", "A room for your needs"],
      ["rooms.band", "rooms", "rooms.band", "Stay longer and save more"],
      ["rooms.empty", "rooms", "rooms.empty", "No rooms are published for this location yet."],
      ["events.intro", "events", "events.intro", "Happening now"],
      ["team.intro", "team", "team.intro", "BEHIND CIRCLES"],
      ["team.members", "team", "team.members", "The people behind Circles"],
      ["team.band", "team", "team.band", "Stay longer and Save more"],
      ["team.faq", "team", "team.faq", "What you need to know"],
      ["memberships.intro", "memberships", "memberships.intro", "Become a Member"],
      ["memberships.benefits", "memberships", "memberships.benefits", "Membership Benefits"],
      ["memberships.hub", "memberships", "memberships.hub", "Circles Member Hub"],
      ["memberships.pricing", "memberships", "memberships.pricing", "A membership designed around how you live and work."],
      ["memberships.members", "memberships", "memberships.members", "Meet our Members"],
      ["memberships.band", "memberships", "memberships.band", "Stay longer and Save more"],
      ["memberships.faq", "memberships", "memberships.faq", "What you need to know"],
      ["what-is-circles.intro", "what-is-circles", "what.intro", "ONE COMMUNITY, ONE HOME WORLDWIDE"],
      ["what-is-circles.purpose", "what-is-circles", "what.purpose", "Purpose"],
      ["what-is-circles.values", "what-is-circles", "what.values", "Our Values that we Share"],
      ["what-is-circles.edge", "what-is-circles", "what.edge", "Beyond the edge"],
      ["what-is-circles.manifesto", "what-is-circles", "what.manifesto", "Our Invitation"],
      ["what-is-circles.faq", "what-is-circles", "what.faq", "What you need to know"],
      ["life-at-circles.intro", "life-at-circles", "life.intro", "A community where people grow, connect, and feel at home."],
      ["life-at-circles.highlights", "life-at-circles", "life.highlights", "Community highlights"],
      ["life-at-circles.band", "life-at-circles", "life.band", "Become a Member"],
      ["life-at-circles.faq", "life-at-circles", "life.faq", "What you need to know"],
      ["partnerships.intro", "partnerships", "partnerships.intro", "Partner with Circles"],
      ["partnerships.partners", "partnerships", "partnerships.partners", "Why partner with Circles?"],
      ["partnerships.membership", "partnerships", "partnerships.membership", "Become a member and get discounts for all our partners"],
      ["partnerships.faq", "partnerships", "partnerships.faq", "What you need to know"],
      ["deals.list", "deals", "deals.list", "Stay longer, experience more."],
      ["ambassadors.intro", "ambassadors", "ambassadors.intro", "Become an ambassador"],
      ["ambassadors.faq", "ambassadors", "ambassadors.faq", "What you need to know"],
      ["for-investors.intro", "for-investors", "for-investors.intro", "Open the world up to your team."],
      ["for-investors.benefits", "for-investors", "for-investors.benefits", "Advantages of Being an Investor"],
      ["for-investors.features", "for-investors", "for-investors.features", "Investment Features"],
      ["for-investors.band", "for-investors", "for-investors.band", "Become an Investor"],
      ["for-investors.faq", "for-investors", "for-investors.faq", "What you need to know"],
      ["location-barcelona.hero", "location-barcelona", "location.hero", "Circles House Barcelona"],
      ["location-barcelona.space", "location-barcelona", "location.space", "Modern private lofts and shared rooftop spaces to live, work & play."],
      ["location-barcelona.rooms", "location-barcelona", "location.rooms", "A room for your needs"],
      ["location-barcelona.band", "location-barcelona", "location.band", "Stay longer and Save more"],
      ["location-barcelona.experiences", "location-barcelona", "location.experiences", "Travel slowly in Barcelona"],
      ["location-barcelona.location", "location-barcelona", "location.location", "In the hills above Barcelona"],
      ["location-barcelona.manager", "location-barcelona", "location.manager", "Hi, I'm Teagan, community manager."],
      ["location-barcelona.faq", "location-barcelona", "location.faq", "What you need to know"],
      ["location-andorra.hero", "location-andorra", "location.hero", "Circles House Andorra"],
      ["location-andorra.space", "location-andorra", "location.space", "A mountain house designed for connection"],
      ["location-andorra.rooms", "location-andorra", "location.rooms", "Stay in the Pyrenees"],
      ["location-andorra.band", "location-andorra", "location.band", "Stay longer and save more"],
      ["location-andorra.experiences", "location-andorra", "location.experiences", "Slow down in Andorra"],
      ["location-andorra.location", "location-andorra", "location.location", "In the heart of the Pyrenees"],
      ["location-andorra.manager", "location-andorra", "location.manager", "Meet your Andorra host"],
      ["location-andorra.faq", "location-andorra", "location.faq", "What you need to know"],
      ["coworking-barcelona.hero", "coworking-barcelona", "coworking.hero", "Work Surrounded by Nature"],
      ["coworking-barcelona.spaces", "coworking-barcelona", "coworking.spaces", "Coworking spaces"],
      ["coworking-barcelona.pricing", "coworking-barcelona", "coworking.pricing", "Coworking Pricing Options"],
      ["coworking-barcelona.band", "coworking-barcelona", "coworking.band", "Stay longer and Save more"],
      ["coworking-barcelona.faq", "coworking-barcelona", "coworking.faq", "What you need to know"],
      ["coworking-andorra.hero", "coworking-andorra", "coworking.hero", "Work Surrounded by the Pyrenees"],
      ["coworking-andorra.spaces", "coworking-andorra", "coworking.spaces", "Coworking spaces"],
      ["coworking-andorra.pricing", "coworking-andorra", "coworking.pricing", "Coworking Pricing Options"],
      ["coworking-andorra.band", "coworking-andorra", "coworking.band", "Stay longer and Save more"],
      ["coworking-andorra.faq", "coworking-andorra", "coworking.faq", "What you need to know"],
      ["stay-campaign.hero", "stay-campaign-template", "month.hero", "A month of new experiences"],
      ["stay-campaign.form", "stay-campaign-template", "month.form", "Start your stay here"],
      ["stay-campaign.space", "stay-campaign-template", "month.space", "Modern private lofts and shared spaces to live, work & play."],
      ["stay-campaign.rooms", "stay-campaign-template", "month.rooms", "A room for your needs"],
      ["stay-campaign.band", "stay-campaign-template", "month.band", "Stay longer and save more"],
      ["stay-campaign.events", "stay-campaign-template", "month.events", "What you will say yes to"],
      ["stay-campaign.faq", "stay-campaign-template", "month.faq", "What you need to know"],
    ].map(([sectionKey, pageKey, componentKey, title], index) => ({
      key: sectionKey,
      editorialStatus:
        sectionKey.startsWith("home.") ||
        sectionKey.startsWith("rooms.") ||
        sectionKey.startsWith("memberships.") ||
        sectionKey.startsWith("location-barcelona.") ||
        sectionKey.startsWith("coworking-barcelona.")
          ? "figma"
          : "provisional",
      data: {
        sectionKey,
        page: reference("CHPages", pageKey),
        componentKey,
        eyebrow:
          sectionKey.startsWith("home.") ||
          sectionKey.startsWith("rooms.") ||
          sectionKey.startsWith("memberships.") ||
          sectionKey.startsWith("location-barcelona.") ||
          sectionKey.startsWith("coworking-barcelona.")
            ? undefined
            : "Sandbox",
        title,
        body: "This section is CMS-managed staging content.",
        ...({
          "location.rooms": { sourceMode: "automatic", sourceKey: "location.rooms" },
          "partnerships.partners": { sourceMode: "automatic", sourceKey: "partners.published" },
          "deals.list": { sourceMode: "automatic", sourceKey: "deals.active" },
        }[componentKey] ?? {}),
        ...(pageSectionOverrides[sectionKey] ?? {}),
        enabled: true,
        sortOrder: index + 1,
      },
      reconcile: sectionKey.startsWith("location-barcelona."),
    })),
  },
  {
    collectionId: "CHSectionItems",
    keyField: "itemKey",
    items: [
      {
        key: "home.memberships.community",
        editorialStatus: "figma",
        data: {
          itemKey: "home.memberships.community",
          section: reference("CHPageSections", "home.memberships"),
          title: "Instant Community",
          highlighted: true,
          wide: false,
          published: true,
          sortOrder: 1,
        },
      },
      ...[
        [
          "getting-there",
          "How do I get to Circles house?",
          "We’re located in a fantastic area within a natural park, offering stunning views and a peaceful environment. Plus, it’s just a short trip to the city center when you want to explore!\nWe’re near Sarria, a charming local Catalan neighborhood, accessible by a single funicular. It’s a great spot to experience local life and the real essence of Barcelona. Other central areas like Gracia, Plaça Catalunya, and Diagonal are only 20–30 minutes away.\n\nHere’s how to get to us:\n\n- Take the S1/S2 metro to Peu de Funicular, then the Funicular to Vallvidrera Superior. From there, it’s a 7-minute walk or a ride on bus 111 to our location.\n- From the airport, take the Aerobús to Plaça Catalunya, then connect to the S1/S2 metro line. By taxi, we’re just 20 minutes from the airport.",
        ],
        ["minimum-stay", "What’s the minimum stay?", "Answer coming soon."],
        ["groceries", "How do I do groceries or get essentials?", "Answer coming soon."],
        ["covered", "What’s covered during my stay?", "Answer coming soon."],
        ["community", "What’s the community like? How is it managed?", "Answer coming soon."],
      ].map(([key, title, text], index) => ({
        key: `partnerships.faq.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `partnerships.faq.${key}`,
          section: reference("CHPageSections", "partnerships.faq"),
          title,
          text,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        [
          "getting-there",
          "How do I get to Circles house?",
          "We’re located in a fantastic area within a natural park, offering stunning views and a peaceful environment. Plus, it’s just a short trip to the city center when you want to explore!\nWe’re near Sarria, a charming local Catalan neighborhood, accessible by a single funicular. It’s a great spot to experience local life and the real essence of Barcelona. Other central areas like Gracia, Plaça Catalunya, and Diagonal are only 20–30 minutes away.\n\nHere’s how to get to us:\n\n- Take the S1/S2 metro to Peu de Funicular, then the Funicular to Vallvidrera Superior. From there, it’s a 7-minute walk or a ride on bus 111 to our location.\n- From the airport, take the Aerobús to Plaça Catalunya, then connect to the S1/S2 metro line. By taxi, we’re just 20 minutes from the airport.",
        ],
        ["minimum-stay", "What’s the minimum stay?", "Answer coming soon."],
        ["groceries", "How do I do groceries or get essentials?", "Answer coming soon."],
        ["covered", "What’s covered during my stay?", "Answer coming soon."],
        ["community", "What’s the community like? How is it managed?", "Answer coming soon."],
      ].map(([key, title, text], index) => ({
        key: `ambassadors.faq.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `ambassadors.faq.${key}`,
          section: reference("CHPageSections", "ambassadors.faq"),
          title,
          text,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["locations", "Locations", "Comfortable Homes, Built for Work", "Ensure team members stay focused and productive with lightning fast wifi and comfortable workspaces.", "wix:image://v1/db3e41_deffe48b4eef49b6a9f2e7de20e97c0b~mv2.png/circles-home--images--home--introduction--balcony-view--5d685d54f4ad.png#originWidth=280&originHeight=370"],
        ["people", "People", "Remote Community", "Help employees network with other work-focused professionals to stay happy and connected."],
        ["managing", "Managing", "Dedicated Account Manager", "Your dedicated Account Manager is always available for any questions."],
      ].map(([key, label, title, text, image], index) => ({
        key: `for-investors.benefits.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `for-investors.benefits.${key}`,
          section: reference("CHPageSections", "for-investors.benefits"),
          label,
          title,
          text,
          image,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        [
          "instant-approval",
          "Instant Approval",
          "All employees are granted immediate approval, allowing them to effortlessly bypass the Circles application process. This streamlined approach ensures that they can quickly access the necessary resources and tools without any delays, enhancing overall productivity and efficiency within the organization.",
        ],
        [
          "flexible-membership-transfer",
          "Flexible Membership Transfer",
          "In the event that an employee decides to leave the company, it is important to note that their membership can be seamlessly transferred to another employee within the organization. This process ensures that the benefits and privileges associated with the membership are not lost and can continue to be utilized by a new team member, thereby maintaining continuity and support for our workforce.",
          "wix:image://v1/db3e41_ff2237626df248c28dfce9c730348046~mv2.png/circles-home--images--home--membership--rooftop-community--4c356de8f838.png#originWidth=1707&originHeight=960",
        ],
        [
          "referral-incentive",
          "Referral Incentive",
          "Earn an impressive $500 in Outsite credits by referring a company that has 10 or more employees and successfully signs up with us. This is a fantastic opportunity to not only help your network discover our services but also to reap the rewards for your efforts!",
        ],
      ].map(([key, title, text, image], index) => ({
        key: `for-investors.features.${key}`,
        editorialStatus: "figma-copy-with-media-fallback",
        data: {
          itemKey: `for-investors.features.${key}`,
          section: reference("CHPageSections", "for-investors.features"),
          title,
          text,
          image,
          externalUrl: whatsappLinks.general,
          linkLabel: "Request a Quote",
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        [
          "getting-there",
          "How do I get to Circles house?",
          "We’re located in a fantastic area within a natural park, offering stunning views and a peaceful environment. Plus, it’s just a short trip to the city center when you want to explore!\nWe’re near Sarria, a charming local Catalan neighborhood, accessible by a single funicular. It’s a great spot to experience local life and the real essence of Barcelona. Other central areas like Gracia, Plaça Catalunya, and Diagonal are only 20–30 minutes away.\n\nHere’s how to get to us:\n\n- Take the S1/S2 metro to Peu de Funicular, then the Funicular to Vallvidrera Superior. From there, it’s a 7-minute walk or a ride on bus 111 to our location.\n- From the airport, take the Aerobús to Plaça Catalunya, then connect to the S1/S2 metro line. By taxi, we’re just 20 minutes from the airport.",
        ],
        ["minimum-stay", "What’s the minimum stay?", "Answer coming soon."],
        ["groceries", "How do I do groceries or get essentials?", "Answer coming soon."],
        ["covered", "What’s covered during my stay?", "Answer coming soon."],
        ["community", "What’s the community like? How is it managed?", "Answer coming soon."],
      ].map(([key, title, text], index) => ({
        key: `for-investors.faq.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `for-investors.faq.${key}`,
          section: reference("CHPageSections", "for-investors.faq"),
          title,
          text,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        [
          "human-centric",
          "Human centric",
          "We bring humans to the center of every decision. Kindness, love, respect, genuinity and the desire to see your peers grow is key to creating personal and professional relationships that will last a lifetime.",
        ],
        [
          "creativity",
          "Creativity",
          "Innovation, design, and passion are fundamental elements of Circles. Every detail says something, we innovate to make a difference, and our passion for design makes us unique.",
        ],
        [
          "wellbeing",
          "Wellbeing",
          "When you co—live at Circles, life is about enjoying the ride and having experiences that focus on wellbeing and personal growth. Find your purpose and thrive!",
        ],
        [
          "accountability",
          "Inner sense of accountability",
          "We believe in doing things that matter and being worldly conscious individuals. We strive to do more with less and we are always thinking about how to create a positive impact for ourselves, others, and our planet as a collective.",
        ],
      ].map(([key, title, text], index) => ({
        key: `what-is-circles.values.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `what-is-circles.values.${key}`,
          section: reference("CHPageSections", "what-is-circles.values"),
          title,
          text,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["average-stay", "Instant Community", "7.3", "Weeks Average Stay Duration", "wix:image://v1/db3e41_ff2237626df248c28dfce9c730348046~mv2.png/circles-home--images--home--membership--rooftop-community--4c356de8f838.png#originWidth=1707&originHeight=960"],
        ["projects", "Focused Channels", "312+", "Collaborative Projects Initiated", "wix:image://v1/db3e41_deffe48b4eef49b6a9f2e7de20e97c0b~mv2.png/circles-home--images--home--introduction--balcony-view--5d685d54f4ad.png#originWidth=280&originHeight=370"],
        ["wellness", "Collaboration", "68%", "Members Engaged in Wellness Activities", "wix:image://v1/db3e41_40b4e090bf5f4dd891f21a59580c75ea~mv2.png/circles-home--images--home--introduction--circles-house-aerial--0f380d597fcd.png#originWidth=1024&originHeight=683"],
      ].map(([key, title, value, label, image], index) => ({
        key: `life-at-circles.highlights.${key}`,
        editorialStatus: "figma-media-pending",
        data: {
          itemKey: `life-at-circles.highlights.${key}`,
          section: reference("CHPageSections", "life-at-circles.highlights"),
          title,
          value,
          label,
          image,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["what-is-circles", "How do I get to Circles house?"],
        ["life-at-circles", "How do I get to Circles house?"],
      ].map(([pageKey, title]) => ({
        key: `${pageKey}.faq.getting-there`,
        editorialStatus: "figma-copy-refined",
        data: {
          itemKey: `${pageKey}.faq.getting-there`,
          section: reference("CHPageSections", `${pageKey}.faq`),
          title,
          text:
            "We’re located in a natural park with peaceful views, a short trip from Barcelona city centre. Take the S1 or S2 train to Peu del Funicular, then continue to Vallvidrera Superior.",
          published: true,
          sortOrder: 1,
        },
      })),
      ...[
        [
          "building",
          "What is the team building?",
          "A growing network of thoughtfully designed homes where entrepreneurs, creators, and remote professionals can live, work, and form meaningful relationships.",
        ],
        [
          "experience",
          "How does the team shape the Circles experience?",
          "The team brings together entrepreneurship, interior design, community building, and coliving expertise. Those perspectives guide everything from the spaces themselves to the connections and experiences created inside them.",
        ],
        [
          "collaborate",
          "How can I collaborate with Circles?",
          "Circles works with members, partners, ambassadors, investors, and creative collaborators who share its belief in community-led living. Visit the Partnerships page to explore the current ways to get involved.",
        ],
      ].map(([key, title, text], index) => ({
        key: `team.faq.${key}`,
        editorialStatus: "official-team-copy-refined",
        data: {
          itemKey: `team.faq.${key}`,
          section: reference("CHPageSections", "team.faq"),
          title,
          text,
          published: true,
          sortOrder: index + 1,
        },
      })),
      {
        key: "home.memberships.focus",
        editorialStatus: "figma",
        data: {
          itemKey: "home.memberships.focus",
          section: reference("CHPageSections", "home.memberships"),
          title: "Focused Channels",
          published: true,
          sortOrder: 2,
        },
      },
      {
        key: "home.memberships.collaboration",
        editorialStatus: "figma",
        data: {
          itemKey: "home.memberships.collaboration",
          section: reference("CHPageSections", "home.memberships"),
          title: "Collaboration",
          published: true,
          sortOrder: 3,
        },
      },
      ...[
        ["booking-rates", "Discounted price for every booking", "Unlock exclusive booking access to over 30 Members Only locations."],
        ["entrepreneurs-hub", "Entrepreneur’s Hub", "Join the online community to exchange ideas, opportunities, and practical knowledge with other Circles members."],
        ["priority-booking", "Priority in Bookings", "Get early access to selected rooms, stays, and experiences across the Circles network."],
        ["new-locations", "Access when opening a New Location", "Be among the first members invited to discover new Circles House locations."],
        ["partner-perks", "Partners’ perks all over the world", "Access benefits from a curated network of partners aligned with the way our community lives and works."],
        ["member-offers", "Exclusive Members only offers", "Receive offers created for members, from extended stays to community-led experiences."],
      ].map(([key, title, text], index) => ({
        key: `memberships.benefits.${key}`,
        editorialStatus: "figma-copy-refined",
        data: {
          itemKey: `memberships.benefits.${key}`,
          section: reference("CHPageSections", "memberships.benefits"),
          title,
          text,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["next-trip", "Plan your next trip to Circles Spaces"],
        ["network", "Expand your nomadic network"],
        ["knowledge", "Ask Questions and Share Knowledge"],
      ].map(([key, title], index) => ({
        key: `memberships.hub.topic.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `memberships.hub.topic.${key}`,
          section: reference("CHPageSections", "memberships.hub"),
          title,
          highlighted: index === 0,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["nationalities", "globe", "+40 Nationalities represented"],
        ["average-age", "age", "36 years average age"],
        ["average-stay", "stay", "2 weeks of average stay"],
      ].map(([key, iconKey, label], index) => ({
        key: `memberships.hub.stat.${key}`,
        editorialStatus: "figma-values-awaiting-verification",
        data: {
          itemKey: `memberships.hub.stat.${key}`,
          section: reference("CHPageSections", "memberships.hub"),
          iconKey,
          label,
          published: true,
          sortOrder: index + 10,
        },
      })),
      ...[
        "Members-only booking rates",
        "Access to the Circles Member Hub",
        "Priority booking opportunities",
        "Invitations to community events",
        "Partner perks and member offers",
        "Early access to new locations",
      ].map((title, index) => ({
        key: `memberships.pricing.feature.${index + 1}`,
        editorialStatus: "figma-copy-refined",
        data: {
          itemKey: `memberships.pricing.feature.${index + 1}`,
          section: reference("CHPageSections", "memberships.pricing"),
          title,
          published: true,
          sortOrder: index + 1,
        },
      })),
      {
        key: "events.intro.barcelona",
        data: {
          itemKey: "events.intro.barcelona",
          section: reference("CHPageSections", "events.intro"),
          label: "Barcelona",
          title: "Live Surrounded by Nature at Barcelona",
          text: "See What Makes our Inspiring Coworking Spaces Perfect for Entrepreneurs and Innovators",
          entityType: "location",
          entityKey: "barcelona",
          routeKey: "events",
          routeParam: "barcelona",
          linkLabel: "View events",
          highlighted: false,
          wide: false,
          published: true,
          sortOrder: 1,
        },
      },
      ...[
        ["day-pass", "Day pass", "Use it in a period of 30 days", "15€ +VAT", false],
        ["ten-day-pass", "10 days pass", "Use it in a period of 30 days", "120€ +VAT", false],
        ["monthly-pass", "Monthly pass", "30 days access", "150€ +VAT", true],
        ["monthly-fixed-desk", "Monthly pass", "+ FIXED DESK", "180€ +VAT", false],
      ].map(([key, title, subtitle, value, highlighted], index) => ({
        key: `coworking-barcelona.pricing.${key}`,
        editorialStatus: "figma",
        data: {
          itemKey: `coworking-barcelona.pricing.${key}`,
          section: reference("CHPageSections", "coworking-barcelona.pricing"),
          title,
          subtitle,
          text: coworkingPlanIncludes,
          value,
          highlighted,
          linkLabel: "Contact us",
          externalUrl: whatsappLinks.coworkingPass,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["day-pass", "Day pass", "Use it in a period of 30 days", "15€ +VAT", false],
        ["ten-day-pass", "10 days pass", "Use it in a period of 30 days", "120€ +VAT", false],
        ["monthly-pass", "Monthly pass", "30 days access", "150€ +VAT", true],
        ["monthly-fixed-desk", "Monthly pass", "+ FIXED DESK", "180€ +VAT", false],
      ].map(([key, title, subtitle, value, highlighted], index) => ({
        key: `coworking-andorra.pricing.${key}`,
        editorialStatus: "provisional-clone-approved",
        data: {
          itemKey: `coworking-andorra.pricing.${key}`,
          section: reference("CHPageSections", "coworking-andorra.pricing"),
          title,
          subtitle,
          text: coworkingPlanIncludes,
          value,
          highlighted,
          linkLabel: "Contact us",
          externalUrl: whatsappLinks.coworkingPass,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["coliving", "coliving"],
        ["coworking", "coworking"],
      ].map(([key, iconKey], index) => ({
        key: `location-barcelona.hero.${key}`,
        editorialStatus: "figma",
        reconcile: true,
        data: {
          itemKey: `location-barcelona.hero.${key}`,
          section: reference("CHPageSections", "location-barcelona.hero"),
          iconKey,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["explore", "Explore Barcelona", "Move easily between the city centre, the coast and the hills from Vallvidrera", false],
        ["barceloneta", "Swim at Barceloneta", "Take the metro into the city and spend the day beside the Mediterranean", true],
      ].map(([key, title, text, wide], index) => ({
        key: `location-barcelona.experiences.${key}`,
        editorialStatus: "figma-media-pending",
        reconcile: true,
        data: {
          itemKey: `location-barcelona.experiences.${key}`,
          section: reference("CHPageSections", "location-barcelona.experiences"),
          title,
          text,
          wide,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["coliving", "coliving"],
        ["coworking", "coworking"],
      ].map(([key, iconKey], index) => ({
        key: `location-andorra.hero.${key}`,
        editorialStatus: "provisional-test-data",
        data: {
          itemKey: `location-andorra.hero.${key}`,
          section: reference("CHPageSections", "location-andorra.hero"),
          iconKey,
          published: true,
          sortOrder: index + 1,
        },
      })),
      ...[
        ["mountains", "Explore the mountains", "Provisional experience content for testing the Andorra location page", false],
        ["local-table", "Share a local table", "Provisional culinary experience connected to the future restaurant", true],
      ].map(([key, title, text, wide], index) => ({
        key: `location-andorra.experiences.${key}`,
        editorialStatus: "provisional-test-data",
        data: {
          itemKey: `location-andorra.experiences.${key}`,
          section: reference("CHPageSections", "location-andorra.experiences"),
          title,
          text,
          wide,
          published: true,
          sortOrder: index + 1,
        },
      })),
    ],
  },
  {
    collectionId: "CHPrograms",
    keyField: "slug",
    items: [
      {
        key: "founders-month",
        data: {
          slug: "founders-month",
          location: reference("CHLocations", "barcelona"),
          locationScope: "selected",
          name: "Founders Month",
          theme: "Build with community",
          startsOn: "2027-06-01",
          endsOn: "2027-06-30",
          registrationEnabled: true,
          published: true,
          sortOrder: 1,
        },
        multiReferences: { locations: ["barcelona"] },
      },
    ],
  },
  {
    collectionId: "CHStayCampaigns",
    keyField: "campaignKey",
    items: [
      {
        key: "barcelona-2027-06",
        data: {
          campaignKey: "barcelona-2027-06",
          name: "June at Circles House Barcelona",
          period: "2027-06",
          legacyRouteParam: "june",
          location: reference("CHLocations", "barcelona"),
          published: true,
          sortOrder: 1,
        },
      },
    ],
  },
  {
    collectionId: "CHSpaces",
    keyField: "slug",
    items: [
      {
        key: "barcelona-kitchen",
        data: {
          slug: "barcelona-kitchen",
          routeSlug: "kitchen",
          discoverable: true,
          location: reference("CHLocations", "barcelona"),
          spaceType: "coworking",
          accessScopes: ["coliving"],
          categoryLabel: "Community space",
          title: "Kitchen",
          description: "A shared kitchen for preparing meals, taking a break and connecting with the community throughout the day.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: true,
          homeCardSize: "large",
          homeSortOrder: 1,
          published: true,
          sortOrder: 1,
        },
        editorialStatus: "provisional-copy-approved-structure",
        multiReferences: {
          amenities: ["community-kitchen", "high-speed-wifi"],
        },
      },
      {
        key: "barcelona-social-club",
        data: {
          slug: "barcelona-social-club",
          location: reference("CHLocations", "barcelona"),
          spaceType: "coworking",
          accessScopes: ["coworking", "coliving"],
          categoryLabel: "Community space",
          title: "Social club",
          description: "A relaxed social space for informal meetings, community moments and conversations beyond the desk.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: false,
          published: true,
          sortOrder: 2,
        },
        editorialStatus: "provisional-copy-approved-structure",
        multiReferences: {
          amenities: ["coworking", "high-speed-wifi", "event-room"],
        },
      },
      {
        key: "barcelona-living-room",
        data: {
          slug: "barcelona-living-room",
          location: reference("CHLocations", "barcelona"),
          spaceType: "coworking",
          accessScopes: ["coworking", "coliving"],
          categoryLabel: "Community space",
          title: "Living room",
          description: "A comfortable shared living room for reading, recharging and spending time with other members.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: false,
          published: true,
          sortOrder: 3,
        },
        editorialStatus: "provisional-copy-approved-structure",
        multiReferences: {
          amenities: ["coworking", "high-speed-wifi"],
        },
      },
      {
        key: "barcelona-gym",
        data: {
          slug: "barcelona-gym",
          location: reference("CHLocations", "barcelona"),
          spaceType: "coworking",
          accessScopes: ["coworking", "coliving"],
          categoryLabel: "Health",
          title: "Gym",
          description: "A gym and shower area available alongside the coworking facilities.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: false,
          published: true,
          sortOrder: 4,
        },
        editorialStatus: "figma-with-provisional-description",
        multiReferences: {
          amenities: ["gym-and-shower"],
        },
      },
      {
        key: "barcelona-booths",
        data: {
          slug: "barcelona-booths",
          location: reference("CHLocations", "barcelona"),
          spaceType: "coworking",
          accessScopes: ["coworking", "coliving"],
          categoryLabel: "Coworking space",
          title: "Booths",
          description: "Enclosed booths for calls, online meetings and focused conversations.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: false,
          published: true,
          sortOrder: 5,
        },
        editorialStatus: "figma-with-provisional-description",
        multiReferences: {
          amenities: ["high-speed-wifi", "booths"],
        },
      },
      {
        key: "andorra-coworking",
        data: {
          slug: "andorra-coworking",
          location: reference("CHLocations", "andorra"),
          spaceType: "coworking",
          accessScopes: ["coworking", "coliving"],
          categoryLabel: "Coworking space",
          title: "Coworking",
          description: "A flexible shared workspace in Andorra designed for focused work, collaboration and community.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: false,
          published: true,
          sortOrder: 1,
        },
        editorialStatus: "provisional-copy-approved-structure",
        multiReferences: {
          amenities: ["coworking", "high-speed-wifi", "booths", "meeting-room", "printing-area", "gym-and-shower", "event-room", "rooftop"],
        },
      },
      {
        key: "andorra-spa",
        data: {
          slug: "andorra-spa",
          routeSlug: "spa",
          discoverable: true,
          location: reference("CHLocations", "andorra"),
          spaceType: "spa",
          accessScopes: ["coliving"],
          categoryLabel: "Wellness",
          title: "Spa Andorra",
          description: "Thermal circuits, breathwork and cold exposure designed to restore energy and clarity.",
          accessLabel: "Public",
          status: "comingSoon",
          featuredHome: true,
          homeCardSize: "small",
          homeSortOrder: 2,
          published: true,
          sortOrder: 2,
        },
        editorialStatus: "figma",
      },
      {
        key: "andorra-restaurant",
        data: {
          slug: "andorra-restaurant",
          routeSlug: "restaurant",
          discoverable: true,
          location: reference("CHLocations", "andorra"),
          spaceType: "restaurant",
          accessScopes: ["coliving"],
          categoryLabel: "Culinary experience",
          title: "Restaurant Andorra",
          description: "Local produce, biodynamic methods and a table built for conversation.",
          accessLabel: "Public",
          status: "comingSoon",
          featuredHome: true,
          homeCardSize: "medium",
          homeSortOrder: 3,
          published: true,
          sortOrder: 3,
        },
        editorialStatus: "figma",
      },
      {
        key: "barcelona-rooftop",
        data: {
          slug: "barcelona-rooftop",
          routeSlug: "rooftop",
          discoverable: true,
          location: reference("CHLocations", "barcelona"),
          spaceType: "events",
          accessScopes: ["coliving"],
          categoryLabel: "Events",
          title: "Rooftop",
          description: "Cinema, dinners and ideas above the city.",
          accessLabel: "Members only",
          status: "active",
          featuredHome: true,
          homeCardSize: "small",
          homeSortOrder: 4,
          published: true,
          sortOrder: 4,
        },
        editorialStatus: "figma",
        multiReferences: {
          amenities: ["rooftop"],
        },
      },
    ],
  },
  {
    collectionId: "CHRooms",
    keyField: "slug",
    items: [
      ...canonicalRooms.map(({ amenities, ...room }, index) => ({
        key: room.slug,
        editorialStatus: "figma-with-provisional-booking-url-and-price",
        data: {
          ...room,
          location: reference("CHLocations", "barcelona"),
          houseLabel: "Barcelona House",
          priceLabel: "Starting from",
          priceValue: "€1.900/month",
          bookingUrl: "https://hotels.cloudbeds.com/",
          discoverable: index === 0,
          published: true,
          sortOrder: index + 1,
        },
        multiReferences: { amenities },
      })),
      ...[
        ["andorra-mountain-studio-test", "Mountain Studio · Test", "Private studio used to validate the Andorra room flow.", "Mountain view", "€1.700/month"],
        ["andorra-shared-suite-test", "Shared Suite · Test", "Shared suite used to validate multiple locations and room filters.", "Valley view", "€1.100/month"],
      ].map(([slug, name, description, views, priceValue], index) => ({
        key: slug,
        editorialStatus: "provisional-test-data",
        data: {
          slug,
          name,
          occupancyType: index === 0 ? "private" : "shared",
          description,
          features: index === 0 ? ["Private bathroom", "Desk", "Mountain view"] : ["Shared bathroom", "Storage", "Valley view"],
          views,
          location: reference("CHLocations", "andorra"),
          houseLabel: "Andorra House · Test",
          priceLabel: "Test price",
          priceValue,
          bookingUrl: "https://hotels.cloudbeds.com/",
          published: true,
          sortOrder: index + 1,
        },
        multiReferences: { amenities: index === 0 ? ["desk", "wardrobe-storage"] : ["wardrobe-storage"] },
      })),
    ],
  },
  {
    collectionId: "CHEvents",
    keyField: "slug",
    items: [
      {
        key: "movie-night-2027-06",
        data: {
          slug: "movie-night-2027-06",
          location: reference("CHLocations", "barcelona"),
          program: reference("CHPrograms", "founders-month"),
          eventType: "circles",
          title: "Movie Night",
          subtitle: "Rooftop cinema, snacks and good company",
          description:
            "Join us for a cozy rooftop movie night with a film, snacks and time to connect with fellow members.",
          accessLabel: "Members only",
          venueName: "Circles House Barcelona",
          venueAddress: "Camí de Vallvidrera al Tibidabo 5, Barcelona",
          startsAt: "2027-06-04T18:00:00.000Z",
          endsAt: "2027-06-04T21:00:00.000Z",
          timezone: "Europe/Madrid",
          featuredHome: true,
          homeSortOrder: 1,
          published: true,
          sortOrder: 1,
        },
        editorialStatus: "figma-concept-provisional-date",
      },
      {
        key: "hiit-workout-2027-06",
        data: {
          slug: "hiit-workout-2027-06",
          location: reference("CHLocations", "barcelona"),
          program: reference("CHPrograms", "founders-month"),
          eventType: "circles",
          title: "HIIT Workout",
          subtitle: "A high-energy community training session",
          description: "A high-energy workout designed to build strength, stamina and community.",
          accessLabel: "Public",
          venueName: "Circles House Barcelona",
          venueAddress: "Camí de Vallvidrera al Tibidabo 5, Barcelona",
          startsAt: "2027-06-07T07:00:00.000Z",
          endsAt: "2027-06-07T08:00:00.000Z",
          timezone: "Europe/Madrid",
          featuredHome: true,
          homeSortOrder: 2,
          published: true,
          sortOrder: 2,
        },
        editorialStatus: "figma-concept-provisional-date",
      },
      {
        key: "spanish-conversation-club-2027-06",
        data: {
          slug: "spanish-conversation-club-2027-06",
          location: reference("CHLocations", "barcelona"),
          program: reference("CHPrograms", "founders-month"),
          eventType: "circles",
          title: "Spanish Conversation Club",
          subtitle: "Practice Spanish with an international community",
          description:
            "Practice Spanish in a relaxed setting and meet an international community of founders and creatives.",
          accessLabel: "Public",
          venueName: "Circles House Barcelona",
          venueAddress: "Camí de Vallvidrera al Tibidabo 5, Barcelona",
          startsAt: "2027-06-10T17:00:00.000Z",
          endsAt: "2027-06-10T18:30:00.000Z",
          timezone: "Europe/Madrid",
          featuredHome: true,
          homeSortOrder: 3,
          published: true,
          sortOrder: 3,
        },
        editorialStatus: "figma-concept-provisional-date",
      },
      {
        key: "andorra-mountain-breakfast-test-2027-02",
        editorialStatus: "provisional-test-data",
        data: {
          slug: "andorra-mountain-breakfast-test-2027-02",
          location: reference("CHLocations", "andorra"),
          eventType: "circles",
          title: "Mountain Breakfast · Test",
          subtitle: "Provisional event for location filtering",
          description: "Test content used to validate an Andorra event without a program.",
          accessLabel: "Public",
          venueName: "Circles House Andorra · Test",
          venueAddress: "Andorra · provisional address",
          startsAt: "2027-02-06T09:00:00.000Z",
          endsAt: "2027-02-06T11:00:00.000Z",
          timezone: "Europe/Andorra",
          featuredHome: false,
          published: true,
          sortOrder: 1,
        },
      },
      {
        key: "andorra-wellness-session-test-2027-02",
        editorialStatus: "provisional-test-data",
        data: {
          slug: "andorra-wellness-session-test-2027-02",
          location: reference("CHLocations", "andorra"),
          eventType: "circles",
          title: "Wellness Session · Test",
          subtitle: "Provisional event for the Andorra experience",
          description: "Test content used to validate event cards and location filtering.",
          accessLabel: "Members only",
          venueName: "Circles House Andorra · Test",
          venueAddress: "Andorra · provisional address",
          startsAt: "2027-02-13T17:00:00.000Z",
          endsAt: "2027-02-13T18:30:00.000Z",
          timezone: "Europe/Andorra",
          featuredHome: false,
          published: true,
          sortOrder: 2,
        },
      },
    ],
  },
  {
    collectionId: "CHNewsArticles",
    keyField: "slug",
    items: [
      {
        key: "science-of-supper-community-dinners",
        data: {
          slug: "science-of-supper-community-dinners",
          title: "The Science of Supper: How Community Dinners Cultivate Wellbeing",
          excerpt:
            "Why sharing a table can improve happiness, resilience and the quality of our connections.",
          body: richContent(
            "Community dinners are more than a shared meal. They create a regular space to slow down, exchange ideas and build trust with the people around us.",
            "At Circles House Barcelona, the table is one of the places where residents and members turn everyday encounters into genuine relationships.",
          ),
          contentType: "feature",
          category: "Announcement",
          publishedAt: "2025-08-21T09:00:00.000Z",
          seoTitle: "How community dinners cultivate wellbeing · Circles House",
          seoDescription:
            "Discover how shared meals at Circles House Barcelona help strengthen wellbeing and meaningful connection.",
          featuredHome: true,
          homeSortOrder: 1,
          published: true,
        },
        editorialStatus: "figma-title-and-summary-expanded",
      },
      {
        key: "gen-z-work-and-housing",
        data: {
          slug: "gen-z-work-and-housing",
          title: "Why Gen Z Doesn’t Want a 9-to-5 — and What That Means for Housing",
          excerpt: "A new generation is redrawing the lines between home, work and community.",
          body: richContent(
            "For a generation shaped by remote work and global mobility, housing is no longer separate from professional life or community.",
            "Flexible coliving environments can offer the focus, relationships and sense of belonging that conventional rentals often leave out.",
          ),
          contentType: "feature",
          category: "Announcement",
          publishedAt: "2025-08-21T09:00:00.000Z",
          seoTitle: "Gen Z, work and the future of housing · Circles House",
          seoDescription:
            "Explore how flexible work is changing what a new generation expects from home and community.",
          featuredHome: true,
          homeSortOrder: 2,
          published: true,
        },
        editorialStatus: "figma-title-expanded",
      },
      {
        key: "summer-giveaway-barcelona-2025",
        data: {
          slug: "summer-giveaway-barcelona-2025",
          title: "Win a One-Week Stay at Circles House Barcelona",
          excerpt:
            "A private room, inspiring workspace and one week inside the Circles House community.",
          body: richContent(
            "Circles House Barcelona offered one entrepreneur or creative a one-week coliving and coworking stay during summer 2025.",
            "The giveaway is now closed, but the story remains part of the Circles House news archive.",
          ),
          contentType: "announcement",
          category: "Announcement",
          publishedAt: "2025-08-21T09:00:00.000Z",
          seoTitle: "Circles House Barcelona summer giveaway",
          seoDescription:
            "Read about the 2025 Circles House Barcelona one-week coliving and coworking giveaway.",
          featuredHome: true,
          homeSortOrder: 3,
          published: true,
        },
        editorialStatus: "figma-historical-announcement",
      },
    ],
  },
  {
    collectionId: "CHDeals",
    keyField: "slug",
    items: [
      {
        key: "book-3-get-1",
        data: {
          slug: "book-3-get-1",
          eyebrow: "New deal",
          title: "Book 3 weeks, get 1 extra week for free",
          description: "Spend your winter mornings in the sun, work with focus, and share evenings that feel like home.",
          terms: "Valid for continuous stays between December 1, 2025, and January 31, 2026. Cannot be combined with other promotions. Terms and conditions here.",
          ctaLabel: "Book Now",
          externalUrl: whatsappUrl("Hey! I'm interested in the offer: Book 3 weeks, get 1 extra week for free"),
          image: "wix:image://v1/db3e41_45a89a8fddbd42d1b85dcfefd6e36840~mv2.png/circles-deal--book-3-get-1--ae79436e3aaf.png#originWidth=2545&originHeight=679",
          published: true,
          sortOrder: 1,
        },
        editorialStatus: "published-with-expired-terms-review",
      },
      {
        key: "give-10-get-10",
        data: {
          slug: "give-10-get-10",
          eyebrow: "New deal",
          title: "Give 10%, Get 10% – Invite Your Friends!",
          description: "Love your experience at Circles? Share it with your friends! When you refer someone to Circles House, both you and your friend receive 10% discount on your monthly stay.\n\nIt’s simple: spread the word, help grow our community, and enjoy great savings together.",
          terms: "*This promotion cannot be combined with other promotions and only applies for the first month.",
          ctaLabel: "Book Now",
          externalUrl: whatsappUrl("Hey! I'm interested in the offer: Give 10%, Get 10% – Invite Your Friends!"),
          image: "wix:image://v1/db3e41_9fc5a2db7002441e8baab70d36ab5924~mv2.png/circles-deal--give-10-get-10--b51be4a73f8d.png#originWidth=537&originHeight=245",
          published: true,
          sortOrder: 2,
        },
        editorialStatus: "published-without-cta-destination",
      },
      {
        key: "sandbox-extended-stay",
        data: {
          slug: "sandbox-extended-stay",
          eyebrow: "Sandbox deal",
          title: "Extended stay test offer",
          description: "Representative CMS deal; not valid for real bookings.",
          terms: "Testing only. This promotion has no commercial validity.",
          ctaLabel: "View rooms",
          routeKey: "rooms",
          startsOn: "2027-01-01",
          endsOn: "2027-12-31",
          published: true,
          sortOrder: 1,
        },
      },
    ],
  },
  {
    collectionId: "CHTestimonials",
    keyField: "testimonialKey",
    items: [
      {
        key: "maria-isabel-arbelaez-google",
        data: {
          testimonialKey: "maria-isabel-arbelaez-google",
          quote:
            "I’ve been staying at Circles and I absolutely love it! The location up in Tibidabo is incredible, the views are breathtaking, and it’s so peaceful, yet still close enough to enjoy everything the city has to offer. The house itself is beautiful, super comfortable, and always spotless.",
          authorName: "Maria Isabel Arbelaez",
          sourceLabel: "5 out of 5 Review on Google",
          rating: 5,
          location: reference("CHLocations", "barcelona"),
          featuredHome: true,
          published: true,
          sortOrder: 1,
        },
        editorialStatus: "figma-google-review",
      },
      {
        key: "forne-ce",
        data: {
          testimonialKey: "forne-ce",
          quote:
            "Circles House is a great place to work. The coworking space is productive. I have met lots of interesting people just by being there. It’s easy to focus, network with professionals, and even stay healthy thanks to the on-site gym.",
          authorName: "Forne Ce",
          sourceLabel: "5 out of 5 Review on Google",
          rating: 5,
          location: reference("CHLocations", "barcelona"),
          featuredHome: true,
          published: true,
          sortOrder: 2,
        },
        editorialStatus: "figma-google-review",
      },
      {
        key: "enrico-schmidt",
        data: {
          testimonialKey: "enrico-schmidt",
          quote:
            "From the very first moment, it became clear that this place is more than just a temporary home. I was warmly welcomed into an atmosphere where everything felt not only well-organized but also genuinely heartfelt.",
          authorName: "Enrico Schmidt",
          sourceLabel: "5 out of 5 Review on Google",
          rating: 5,
          location: reference("CHLocations", "barcelona"),
          featuredHome: true,
          published: true,
          sortOrder: 3,
        },
        editorialStatus: "figma-google-review",
      },
    ],
  },
  {
    collectionId: "CHPartners",
    keyField: "slug",
    items: [
      {
        key: "barcelona-tech-city",
        editorialStatus: "figma-local-logo",
        data: {
          slug: "barcelona-tech-city",
          name: "Barcelona Tech City",
          description:
            "Tech Barcelona is an independent private non-profit association that works to reinforce Barcelona as a model of the international digital and technological ecosystem.",
          url: "https://www.techbarcelona.com/en/",
          featured: true,
          published: true,
          sortOrder: 1,
        },
      },
      {
        key: "sandbox-community-partner",
        data: {
          slug: "sandbox-community-partner",
          name: "Sandbox Community Partner",
          description: "Representative partner record for staging.",
          url: "https://example.com/",
          featured: false,
          published: false,
          sortOrder: 1,
        },
      },
    ],
  },
  {
    collectionId: "CHFaqs",
    keyField: "faqKey",
    items: [
      {
        key: "sandbox.getting-there",
        data: {
          faqKey: "sandbox.getting-there",
          question: "How do I get to Circles House Barcelona?",
          answer: richContent(
            "Take the S1 or S2 train to Peu del Funicular and continue to Vallvidrera Superior.",
          ),
          published: true,
          sortOrder: 1,
        },
        multiReferences: {
          pages: ["what-is-circles", "location-barcelona", "coworking-barcelona", "coworking-andorra"],
          locations: ["barcelona"],
        },
      },
      {
        key: "sandbox.minimum-stay",
        data: {
          faqKey: "sandbox.minimum-stay",
          question: "What is the minimum stay?",
          answer: richContent(
            "This is sandbox copy. The final policy will be approved before production.",
          ),
          published: true,
          sortOrder: 2,
        },
        multiReferences: {
          pages: ["location-barcelona", "location-andorra", "coworking-barcelona", "coworking-andorra", "stay-campaign-template"],
          locations: ["barcelona", "andorra"],
        },
      },
      {
        key: "memberships.included",
        editorialStatus: "provisional-membership-policy",
        data: {
          faqKey: "memberships.included",
          question: "What does a Circles Membership include?",
          answer: richContent(
            "Membership includes access to the Circles Member Hub, members-only opportunities, community events, and selected partner benefits. The final offer is being reviewed before production.",
          ),
          published: true,
          sortOrder: 3,
        },
        multiReferences: {
          pages: ["memberships"],
        },
      },
      {
        key: "memberships.apply",
        editorialStatus: "whatsapp-community-flow",
        data: {
          faqKey: "memberships.apply",
          question: "How do I join?",
          answer: richContent(
            "Use the WhatsApp invitation to join Circles | Entrepreneur Hub. There is no account, login or application form.",
          ),
          published: true,
          sortOrder: 4,
        },
        multiReferences: {
          pages: ["memberships"],
        },
      },
      ...pageFaqDrafts,
    ],
  },
  {
    collectionId: "CHMembershipPlans",
    keyField: "slug",
    items: [
      {
        key: "yearly",
        editorialStatus: "figma-price-awaiting-approval",
        data: {
          slug: "yearly",
          label: "Yearly",
          priceValue: "€2,350/Year",
          note: "Cancel anytime",
          features: ["Member Hub", "Priority booking", "Community events", "Partner benefits"],
          ctaLabel: "Join on WhatsApp",
          externalUrl: whatsappLinks.community,
          highlighted: true,
          published: true,
          sortOrder: 1,
        },
      },
    ],
  },
  {
    collectionId: "CHLegalPages",
    keyField: "slug",
    items: [
      ["privacy", "Privacy Policy"],
      ["terms", "Terms and Conditions"],
      ["cookies", "Cookie Policy"],
      ["legal-notice", "Legal Notice"],
    ].map(([slug, title], index) => ({
      key: slug,
      data: {
        slug,
        title,
        body: richContent(
          `${title} sandbox placeholder.`,
          "This text is for integration testing and requires legal approval before production.",
        ),
        seoTitle: `${title} · Circles House Sandbox`,
        seoDescription: `Sandbox placeholder for ${title.toLowerCase()}.`,
        version: "sandbox-1",
        effectiveFrom: "2027-01-01",
        published: true,
        sortOrder: index + 1,
      },
    })),
  },
];

export const multiReferenceTargets = {
  CHLocations: { amenities: { collectionId: "CHAmenities", keyField: "amenityKey" } },
  CHPrograms: { locations: { collectionId: "CHLocations", keyField: "slug" } },
  CHSpaces: { amenities: { collectionId: "CHAmenities", keyField: "amenityKey" } },
  CHRooms: { amenities: { collectionId: "CHAmenities", keyField: "amenityKey" } },
  CHFaqs: {
    pages: { collectionId: "CHPages", keyField: "pageKey" },
    locations: { collectionId: "CHLocations", keyField: "slug" },
  },
};
