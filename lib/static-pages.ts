import type { StaticPage, StaticPageSlug } from "@/lib/types";

export const STATIC_PAGE_SLUGS = ["about", "terms", "privacy"] as const;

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
      "საფირმო სახელწოდება: ქეთევან გოგიჩაძე",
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
    defaultDescription: "ქეის ონლაინ მაღაზიის წესები და პირობები.",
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
    ].join("\n\n"),
  },
};

export function getStaticPageDefinition(slug: StaticPageSlug) {
  return STATIC_PAGE_DEFINITIONS[slug];
}

export function resolveStaticPageContent(slug: StaticPageSlug, page: StaticPage | null | undefined) {
  const definition = getStaticPageDefinition(slug);
  const title = page?.title?.trim() || definition.defaultTitle;
  const content = page?.content?.trim() || definition.defaultContent;

  return {
    ...definition,
    title,
    content,
    isFallback: !page?.content?.trim(),
  };
}
