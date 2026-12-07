/**
 * All marketing copy lives here so it can be edited without touching layout code.
 */
import type { ProjectType } from "@/lib/contact-options";

export const site = {
  name: "Toomay Application Development",
  legalName: "Toomay LLC",
  owner: "Jake Toomay",
  tagline: "Websites & apps in Kansas City",
  description:
    "Custom websites, iOS and Android apps, desktop software, and business tools built by Jake Toomay in Overland Park, Kansas. Websites from $1,500, with a free consultation.",
  url: "https://toomay.dev",
  email: "jake@toomay.dev",
  city: "Overland Park",
  region: "KS",
  area: "Kansas City area",
  priceRange: "$$",
} as const;

export const contactHref = "/#contact";

/** Links to the contact form with the project type preselected. */
export function contactHrefFor(type: ProjectType) {
  return `/?type=${type}#contact`;
}

export const nav = [
  { href: "/work", label: "Work" },
  { href: "/#services", label: "Services" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#process", label: "Process" },
  { href: "/#faq", label: "FAQ" },
] as const;

export const hero = {
  eyebrow: `${site.city}, ${site.region} · Serving the Kansas City metro`,
  headline: "Your business deserves software that",
  highlight: "works as hard as you do.",
  subhead: `Websites, iOS and Android apps, desktop software, and custom tools, designed and built by ${site.owner} in ${site.city}, Kansas. One developer, start to finish, so nothing gets lost along the way.`,
  primaryCta: "Book your free consultation",
  secondaryCta: "See the work",
  facts: ["Websites from $1,500", "Free consultation", "Reply within 1 business day"],
} as const;

export const platforms = ["iOS", "Android", "Web", "Desktop", "Shopify"] as const;

export const localBadge = `Locally owned · ${site.city}, ${site.region}`;

export type ServiceIcon =
  | "website"
  | "mobile"
  | "webapp"
  | "desktop"
  | "calendar"
  | "ordering"
  | "store"
  | "integration";

export const services: readonly {
  icon: ServiceIcon;
  title: string;
  description: string;
  youGet: string;
}[] = [
  {
    icon: "website",
    title: "Business websites",
    description: "A fast, custom site that turns visitors into calls, bookings, and walk-ins.",
    youGet: "Custom design, mobile-first, SEO basics",
  },
  {
    icon: "mobile",
    title: "iOS & Android apps",
    description: "Apps your customers keep on their home screen and actually open.",
    youGet: "App Store and Google Play launch",
  },
  {
    icon: "webapp",
    title: "Web apps",
    description: "Customer portals, dashboards, and internal tools that run in any browser.",
    youGet: "Logins, data, and an admin panel",
  },
  {
    icon: "desktop",
    title: "Desktop software",
    description: "Windows and Mac apps for the work that still happens at a desk.",
    youGet: "Installers and painless updates",
  },
  {
    icon: "calendar",
    title: "Scheduling & booking systems",
    description: "Let customers book themselves, day or night, without the phone tag.",
    youGet: "Calendar sync, reminders, deposits",
  },
  {
    icon: "ordering",
    title: "Mobile ordering",
    description: "Order-ahead for restaurants, cafés, and shops, under your own name.",
    youGet: "Menus, payments, pickup alerts",
  },
  {
    icon: "store",
    title: "Shopify stores",
    description: "A storefront that looks like your brand, not like everyone else's template.",
    youGet: "Setup, theme, products, payments",
  },
  {
    icon: "integration",
    title: "Custom software & integrations",
    description: "Connect the tools you already pay for and automate the busywork.",
    youGet: "APIs, automations, data sync",
  },
];

export const servicesStandout = {
  title: "Got something else in mind?",
  description: "If you can describe it, I can build it.",
  cta: "Tell me about it",
} as const;

export type PricingTier = {
  name: string;
  priceLabel: string;
  price: string;
  description: string;
  includes: readonly string[];
  cta: string;
  projectType: ProjectType;
  featured?: boolean;
};

export const pricing = {
  tiers: [
    {
      name: "Website",
      priceLabel: "Starting at",
      price: "$1,500",
      description: "A custom website for your business that looks sharp on every phone.",
      includes: [
        "Custom design",
        "Mobile-first, responsive layout",
        "Contact form",
        "SEO basics",
        "Launch & hosting setup",
      ],
      cta: "Start a website",
      projectType: "website",
      featured: true,
    },
    {
      name: "Web App",
      priceLabel: "Priced per project",
      price: "Custom quote",
      description: "Portals, booking systems, ordering, and tools your team uses every day.",
      includes: [
        "Accounts & logins",
        "Database & admin dashboard",
        "Payments & integrations",
        "Weekly preview builds",
      ],
      cta: "Plan a web app",
      projectType: "web-app",
    },
    {
      name: "Mobile App",
      priceLabel: "Priced per project",
      price: "Custom quote",
      description: "iPhone and Android apps for your customers, your staff, or both.",
      includes: [
        "iOS & Android",
        "App Store & Google Play submission",
        "Push notifications",
        "Backend & admin tools",
      ],
      cta: "Plan a mobile app",
      projectType: "mobile-app",
    },
  ] satisfies PricingTier[],
  note: "Price scales with features. Every project starts with a free consultation.",
} as const;

const FREE_FIX_DAYS = 7;

export const supportPolicy = {
  freeFixDays: FREE_FIX_DAYS,
  summary: `Any issues found within ${FREE_FIX_DAYS} days of launch are fixed for free. After that, changes are billed at an affordable hourly rate.`,
} as const;

const CARE_PLAN_PRICE = "$100";

/** Optional monthly management: hosting plus drop-everything priority support. */
export const carePlan = {
  name: "Care Plan",
  badge: "Monthly",
  price: CARE_PLAN_PRICE,
  period: "/month",
  tagline: "Launch it and forget it. I keep your site online, up to date, and first in line.",
  promise:
    "If anything goes wrong, from an outage to a broken form, I drop everything and I'm on it the same day.",
  includes: [
    "Hosting included",
    "Priority, same-day response to outages and issues",
    "Small content updates each month",
    "Uptime monitoring, security updates and backups",
    "Domain and SSL renewals handled",
  ],
  note: "Optional and month to month. Cancel anytime.",
  cta: "Ask about the Care Plan",
} as const;

export const process = [
  {
    title: "Free consult",
    description: "A no-pressure call about your business, your goals, and what you need built.",
  },
  {
    title: "Plan & fixed quote",
    description: "You get a written plan, a timeline, and a fixed price before any work starts.",
  },
  {
    title: "Build with weekly previews",
    description: "Every week you see real progress on a private preview link and say what to change.",
  },
  {
    title: "Launch & support",
    description: `I handle launch and hosting. Issues found in the first ${FREE_FIX_DAYS} days are fixed free, then I'm one email away for updates at an affordable hourly rate, or join the ${CARE_PLAN_PRICE}/month Care Plan for hosting and priority support.`,
  },
] as const;

export const whyOneDeveloper = {
  title: "Why work with one developer",
  lead: "You talk to the person writing the code. No account managers, no handoffs.",
  points: [
    {
      title: "A direct line",
      description: "Questions go straight to me, and you hear back within one business day.",
    },
    {
      title: "Nothing lost in translation",
      description: "The person on your consult call is the person building it, so details don't get dropped.",
    },
    {
      title: "Small-business pricing",
      description: "No agency overhead to cover. You pay for the work, not an org chart.",
    },
  ],
} as const;

export const stats = [
  { value: 1, prefix: "", suffix: "", label: "business day to hear back" },
  { value: 4, prefix: "", suffix: "", label: "steps from first call to launch" },
  { value: 1500, prefix: "$", suffix: "", label: "starting price for a business website" },
  { value: 100, prefix: "", suffix: "%", label: "of the code is yours" },
] as const;

export const faq = [
  {
    question: "How much does a website cost?",
    answer:
      "Business websites start at $1,500. Web and mobile apps are quoted per project, because the price depends on the features you need. After a free consultation you get a fixed quote for the build, so the price won't change on you.",
  },
  {
    question: "How long does it take?",
    answer:
      "Most business websites launch in a few weeks once your content is ready. Apps take longer and depend on scope. Your plan includes a timeline, and weekly previews mean you always know where things stand.",
  },
  {
    question: "Do you handle hosting?",
    answer:
      `Yes. I set up hosting, your domain, and SSL as part of launch, in accounts that belong to you. On the ${CARE_PLAN_PRICE}/month Care Plan, hosting is included and you get same-day priority support if anything goes wrong. Without it, hosting costs are usually small and billed to you directly, with no markup from me.`,
  },
  {
    question: "Can I make edits after launch?",
    answer:
      `Yes. ${supportPolicy.summary} Small monthly edits are included with the ${CARE_PLAN_PRICE}/month Care Plan. If you'd rather change text and photos yourself, I can build that in.`,
  },
  {
    question: "Who owns the code?",
    answer:
      "You do. Once the project is paid, the code, the design, and every account are yours. You're never locked in to working with me.",
  },
  {
    question: "Do you work with clients outside Kansas City?",
    answer:
      "Absolutely. I'm happy to meet in person around Kansas City, but most of the work happens over video calls and email, so location is never a problem.",
  },
  {
    question: "Can you build something that isn't listed here?",
    answer:
      "Probably. If you can describe it, I can build it. Bring the idea to a free consult and I'll tell you honestly what it would take.",
  },
] as const;

export const contact = {
  title: "Tell me what you want to build.",
  intro:
    "Share a little about your business and the project. I'll reply within one business day to set up your free consultation.",
  nextSteps: [
    "I read every message myself",
    "You hear back within 1 business day",
    "We book a free consult that fits your schedule",
  ],
  success: "Thanks — Jake will reply within 1 business day.",
} as const;

export const workEmpty = "Case studies coming soon — book a free consult to be the first.";
