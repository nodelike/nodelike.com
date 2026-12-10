import type { ImageMetadata } from "astro";

// The observatory plates, printed from the hero's own shader by npm run plates.
const printed = import.meta.glob<ImageMetadata>("../assets/plates/*.jpg", { eager: true, import: "default" });

export type PlateName = "hero-wide" | "hero-tall" | "plate-gnomon" | "plate-stair" | "plate-instrument";

export function plate(name: PlateName): ImageMetadata {
    const print = printed[`../assets/plates/${name}.jpg`];
    if (!print) throw new Error(`The print of ${name} is missing. Run npm run plates.`);
    return print;
}
