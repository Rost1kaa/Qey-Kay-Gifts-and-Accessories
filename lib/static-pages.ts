import type { StaticPage, StaticPageSlug } from "@/lib/types";

export const STATIC_PAGE_SLUGS = ["about", "terms", "privacy", "rules", "privacy-info"] as const;

export interface StaticPageDefinition {
  slug: StaticPageSlug;
  label: string;
  route: string;
  defaultTitle: string;
  defaultContent: string;
  defaultDescription: string;
}

export const STATIC_PAGE_DEFINITIONS: Record<StaticPageSlug, StaticPageDefinition> = {
  about: {
    slug: "about",
    label: "ჩვენს შესახებ",
    route: "/about",
    defaultTitle: "ჩვენს შესახებ",
    defaultDescription: "ქეის შესახებ ინფორმაცია და კომპანიის იურიდიული მონაცემები.",
    defaultContent: [
      "კომპანია ქეი შეიქმნა 2020 წელს, რადგან გავალამაზოთ ადამიანების ყოველდღიურობა.",
      "სუბიექტი",
      "საგარემო სახელი/გვარი: ქეთევან გოგიჩაძე",
      "სამართლებრივი ფორმა: ინდივიდუალური მეწარმე",
      "საიდენტიფიკაციო ნომერი: 01017003992",
      "რეგისტრაციის ნომერი, თარიღი: 08/04/2021",
      "მარეგისტრირებელი ორგანო: სსიპ საჯარო რეესტრის ეროვნული სააგენტო",
      "იურიდიული მისამართი: საქართველო, ქ. თბილისი, საბურთალოს რაიონი, ჟიული შარტავას ქუჩა, N 24, ბინა 8",
      "დამატებითი ინფორმაცია:",
      "ელ. ფოსტა: contact@qey.ge",
      "დამატებითი ინფორმაციის ნამდვილობაზე პასუხისმგებელია ინფორმაციის მომწოდებელი პირი.",
    ].join("\n\n"),
  },
  terms: {
    slug: "terms",
    label: "ვადები და პირობები",
    route: "/terms",
    defaultTitle: "ვადები და პირობები",
    defaultDescription: "ქეის ონლაინ მაღაზიის ვადები და პირობები.",
    defaultContent: [
      "გთხოვთ, შეკვეთის გაფორმებამდე გაეცნოთ ონლაინ მაღაზიის ძირითად წესებსა და პირობებს.",
      "ონლაინ მაღაზიის აღწერა\nქეი შეიქმნა 2020 წელს, რათა ადამიანების ყოველდღიურობა უფრო ლამაზი და განსაკუთრებული გახდეს.",
      "შეკვეთის პროცესი\nმომხმარებელი ირჩევს სასურველ პროდუქტს, ამატებს კალათაში და ასრულებს შეკვეთას ონლაინ ფორმის მეშვეობით.",
      "მიწოდება\nმიწოდება ხორციელდება ჩვენი პარტნიორი კურიერის საშუალებით 5-7 სამუშაო დღის განმავლობაში.",
      "მომსახურება\nვმუშაობთ 24/7.",
      "პასუხისმგებლობა\nქეი ზრუნავს, რომ პროდუქტის აღწერა და შეკვეთის დამუშავება იყოს ზუსტი და დროული, არსებული პირობების შესაბამისად.",
      "დაბრუნება\nთანხის დაბრუნება შესაძლებელია მხოლოდ იმ შემთხვევაში, თუ ნივთი დაზიანებულ მდგომარეობაში მივიდა.",
    ].join("\n\n"),
  },
  privacy: {
    slug: "privacy",
    label: "კონფიდენციალურობის პოლიტიკა",
    route: "/privacy-policy",
    defaultTitle: "კონფიდენციალურობის პოლიტიკა",
    defaultDescription: "ქეის კონფიდენციალურობის პოლიტიკა.",
    defaultContent: [
      "მომხმარებლის პერსონალური ინფორმაციის გამოყენების ძირითადი წესი.",
      "მომხმარებლის მიერ მოწოდებული ინფორმაცია გამოიყენება მხოლოდ შეკვეთის დამუშავებისა და კომუნიკაციისთვის.",
      "მონაცემები არ გადაეცემა მესამე მხარეს, გარდა კანონით გათვალისწინებული შემთხვევებისა.",
    ].join("\n\n"),
  },
  rules: {
    slug: "rules",
    label: "წესები და პირობები",
    route: "/rules",
    defaultTitle: "წესები და პირობები",
    defaultDescription: "Qey-ის ვებგვერდის გამოყენების წესები და პირობები.",
    defaultContent: [
      "კეთილი იყოს თქვენი მობრძანება Qey-ზე.",
      "ჩვენი ვებგვერდის გამოყენებით თქვენ ეთანხმებით წინამდებარე წესებსა და პირობებს.",
      "შეკვეთის განთავსებისას მომხმარებელი პასუხისმგებელია მითითებული ინფორმაციის სისწორეზე.",
      "კომპანია იტოვებს უფლებას, საჭიროების შემთხვევაში განაახლოს პირობები.",
      "დამატებითი ინფორმაციისთვის დაგვიკავშირდით მითითებულ საკონტაქტო არხებზე.",
    ].join("\n\n"),
  },
  "privacy-info": {
    slug: "privacy-info",
    label: "ინფორმაციის კონფიდენციალურობა",
    route: "/privacy",
    defaultTitle: "ინფორმაციის კონფიდენციალურობა",
    defaultDescription: "Qey-ის ინფორმაციის კონფიდენციალურობის პირობები.",
    defaultContent: [
      "Qey პატივს სცემს მომხმარებლის პერსონალურ მონაცემებს.",
      "ჩვენ ვიყენებთ მოწოდებულ ინფორმაციას მხოლოდ შეკვეთის დამუშავებისა და მომხმარებელთან კომუნიკაციისთვის.",
      "თქვენი ინფორმაცია არ გადაეცემა მესამე მხარეს, გარდა კანონით გათვალისწინებული შემთხვევებისა.",
      "საჭიროების შემთხვევაში კონფიდენციალურობის პოლიტიკა შეიძლება განახლდეს.",
    ].join("\n\n"),
  },
};

const STATIC_PAGE_ROUTE_TO_SLUG = new Map(
  Object.values(STATIC_PAGE_DEFINITIONS).map((definition) => [definition.route, definition.slug]),
);

const RESERVED_PAGE_PREFIXES = [
  "/admin",
  "/api",
  "/account",
  "/auth",
  "/cart",
  "/category",
  "/checkout",
  "/contact",
  "/dashboard",
  "/delivery",
  "/faq",
  "/forgot-password",
  "/login",
  "/modern-tech",
  "/products",
  "/profile",
  "/register",
  "/reset-password",
  "/wishlist",
  "/warranty",
] as const;

const STATIC_PAGE_PATH_PATTERN = /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;

export function normalizeStaticPagePath(rawPath: string) {
  const trimmed = rawPath.trim().toLowerCase();
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, "/");

  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.slice(0, -1);
  }

  return collapsed;
}

export function getStaticPageDefinition(slug: StaticPageSlug) {
  return STATIC_PAGE_DEFINITIONS[slug];
}

export function getStaticPageDefinitionByPath(path: string) {
  const normalizedPath = normalizeStaticPagePath(path);
  const slug = STATIC_PAGE_ROUTE_TO_SLUG.get(normalizedPath);
  return slug ? getStaticPageDefinition(slug) : null;
}

export function getStaticPagePathValidationError(slug: StaticPageSlug, rawPath: string) {
  const normalizedPath = normalizeStaticPagePath(rawPath);

  if (normalizedPath === "/") {
    return "საჯარო მისამართი მთავარი გვერდი ვერ იქნება.";
  }

  if (/[?#]/.test(normalizedPath) || !STATIC_PAGE_PATH_PATTERN.test(normalizedPath)) {
    return "მისამართში გამოიყენეთ მხოლოდ ლათინური ასოები, ციფრები, დეფისი და დახრილი ხაზი.";
  }

  const managedRouteOwner = STATIC_PAGE_ROUTE_TO_SLUG.get(normalizedPath);
  if (managedRouteOwner && managedRouteOwner !== slug) {
    return "ეს მისამართი უკვე სხვა ინფორმაციულ გვერდს ეკუთვნის.";
  }

  if (
    !managedRouteOwner &&
    RESERVED_PAGE_PREFIXES.some((prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`))
  ) {
    return "მითითებული მისამართი სისტემურ გვერდს ეკუთვნის.";
  }

  return null;
}

export function resolveStaticPageContent(slug: StaticPageSlug, page: StaticPage | null | undefined) {
  const definition = getStaticPageDefinition(slug);
  const title = page?.title?.trim() || definition.defaultTitle;
  const content = page?.content?.trim() || definition.defaultContent;
  const route = page?.path?.trim() ? normalizeStaticPagePath(page.path) : definition.route;

  return {
    ...definition,
    title,
    content,
    route,
    path: route,
    existsInDb: Boolean(page),
    isFallback: !page?.content?.trim(),
  };
}
