import type { StaticPage, StaticPageSlug } from "@/lib/types";

export const STATIC_PAGE_SLUGS = ["about", "rules", "privacy-info"] as const;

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
      "## სუბიექტი",
      "საფირმო სახელწოდება: ქეთევან გოგიჩაძე",
      "სამართლებრივი ფორმა: ინდივიდუალური მეწარმე",
      "საიდენტიფიკაციო ნომერი: 01017003992",
      "რეგისტრაციის ნომერი, თარიღი: 08/04/2021",
      "მარეგისტრირებელი ორგანო: სსიპ საჯარო რეესტრის ეროვნული სააგენტო",
      "იურიდიული მისამართი: საქართველო, ქ. თბილისი, საბურთალოს რაიონი, ჟიული შარტავას ქუჩა, N 24, ბინა 8",
      "## დამატებითი ინფორმაცია",
      "ელ. ფოსტა: contact@qey.ge",
      "დამატებითი ინფორმაციის ნამდვილობაზე პასუხისმგებელია ინფორმაციის მომწოდებელი პირი.",
    ].join("\n\n"),
  },
  rules: {
    slug: "rules",
    label: "წესები და პირობები",
    route: "/rules",
    defaultTitle: "წესები და პირობები",
    defaultDescription: "Qey-ის ვებგვერდის გამოყენების წესები და პირობები.",
    defaultContent: [
      "## საიტის გამოყენება",
      "კეთილი იყოს თქვენი მობრძანება Qey-ზე.",
      "ჩვენი ვებგვერდის გამოყენებით თქვენ ეთანხმებით წინამდებარე წესებსა და პირობებს.",
      "## შეკვეთის პირობები",
      "შეკვეთის განთავსებისას მომხმარებელი პასუხისმგებელია მითითებული ინფორმაციის სისწორეზე.",
      "## ცვლილებები",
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
      "## პერსონალური მონაცემები",
      "Qey პატივს სცემს მომხმარებლის პერსონალურ მონაცემებს.",
      "## გამოყენება",
      "ჩვენ ვიყენებთ მოწოდებულ ინფორმაციას მხოლოდ შეკვეთის დამუშავებისა და მომხმარებელთან კომუნიკაციისთვის.",
      "## გაზიარება",
      "თქვენი ინფორმაცია არ გადაეცემა მესამე მხარეს, გარდა კანონით გათვალისწინებული შემთხვევებისა.",
      "## განახლება",
      "საჭიროების შემთხვევაში კონფიდენციალურობის პოლიტიკა შეიძლება განახლდეს.",
    ].join("\n\n"),
  },
};

export function isManagedStaticPageSlug(value: string): value is StaticPageSlug {
  return value in STATIC_PAGE_DEFINITIONS;
}

export function getStaticPageDefinition(slug: StaticPageSlug) {
  return STATIC_PAGE_DEFINITIONS[slug];
}

export function resolveStaticPageContent(slug: StaticPageSlug, page: StaticPage | null | undefined) {
  const definition = getStaticPageDefinition(slug);

  return {
    ...definition,
    title: page?.title?.trim() || definition.defaultTitle,
    content: page?.content?.trim() || definition.defaultContent,
    existsInDb: Boolean(page),
    isFallback: !page?.content?.trim(),
  };
}
