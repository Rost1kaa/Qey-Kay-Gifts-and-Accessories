export type Tone = "light" | "dark";

export function toneClasses(tone: Tone) {
  return tone === "light" ? "text-black border-black" : "text-white border-white";
}

export function hoverInversionClasses(tone: Tone) {
  return tone === "light"
    ? "hover:bg-black hover:text-white active:bg-black active:text-white"
    : "hover:bg-white hover:text-black active:bg-white active:text-black";
}

