const georgianToLatinMap: Record<string, string> = {
  ა: "a",
  ბ: "b",
  გ: "g",
  დ: "d",
  ე: "e",
  ვ: "v",
  ზ: "z",
  თ: "t",
  ი: "i",
  კ: "k",
  ლ: "l",
  მ: "m",
  ნ: "n",
  ო: "o",
  პ: "p",
  ჟ: "zh",
  რ: "r",
  ს: "s",
  ტ: "t",
  უ: "u",
  ფ: "f",
  ქ: "q",
  ღ: "gh",
  ყ: "y",
  შ: "sh",
  ჩ: "ch",
  ც: "ts",
  ძ: "dz",
  წ: "w",
  ჭ: "ch",
  ხ: "x",
  ჯ: "j",
  ჰ: "h",
};

function transliterateGeorgian(input: string) {
  return Array.from(input).map((char) => georgianToLatinMap[char] ?? char).join("");
}

export function slugifyKa(input: string) {
  const transliterated = transliterateGeorgian(input.trim().toLowerCase());

  return transliterated
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uniqueSlug(base: string, existing: Iterable<string>, exclude?: string) {
  const source = base.trim();
  const normalizedBase = source.length > 0 ? source : "item";
  const taken = new Set(
    Array.from(existing)
      .filter(Boolean)
      .filter((slug) => slug !== exclude),
  );

  if (!taken.has(normalizedBase)) {
    return normalizedBase;
  }

  let index = 2;
  while (taken.has(`${normalizedBase}-${index}`)) {
    index += 1;
  }

  return `${normalizedBase}-${index}`;
}
