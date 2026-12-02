export const SPECIES = [
  "spotted-cap",
  "sleepy-tall",
  "shelf-fungus",
  "cheerful-cluster",
  "puffball",
] as const;

export type Species = (typeof SPECIES)[number];

export type Stage = 0 | 1 | 2 | 3;

const STAGE_FILES = ["0-spore.png", "1-bud.png", "2-young.png", "3-mature.png"] as const;

export function mushroomSrc(species: Species, stage: Stage): string {
  return `/assets/fungi/${species}/${STAGE_FILES[stage]}`;
}

export type EventKind = "pumpkin" | "ghost" | "bat" | "spider" | "gravestone";

export const EVENTS: Record<Species, { kind: EventKind; name: string; plural: string; src: string }> = {
  "spotted-cap": { kind: "pumpkin", name: "Evil Pumpkin", plural: "Evil Pumpkins Summoned", src: "/assets/events/evil-pumpkin.png" },
  "sleepy-tall": { kind: "ghost", name: "Little Ghost", plural: "Little Ghosts Summoned", src: "/assets/events/little-ghost.png" },
  "shelf-fungus": { kind: "bat", name: "Bat", plural: "Bats Summoned", src: "/assets/events/bat.png" },
  "cheerful-cluster": { kind: "spider", name: "Spider", plural: "Spiders Summoned", src: "/assets/events/spider.png" },
  puffball: { kind: "gravestone", name: "Gravestone", plural: "Gravestones Raised", src: "/assets/events/gravestone.png" },
};

/** Real mushrooms behind each species, for the "Meet the Fungi" gallery on the results screen. */
export interface RealFungus {
  label: string;
  name: string;
  scientific: string;
  fact: string;
  photo: string;
  photographer: string;
  source: string;
  license: string;
  licenseUrl: string;
}

export const REAL_FUNGI: Record<Species, RealFungus> = {
  "spotted-cap": {
    label: "Spotted Cap",
    name: "Fly Agaric",
    scientific: "Amanita muscaria",
    fact: "Its white spots are remnants of a protective veil.",
    photo: "/images/real-fungi/fly-agaric.webp",
    photographer: "Bernard Spragg",
    source: "https://commons.wikimedia.org/wiki/File:Fly_Agaric.(Amanita_muscaria)_(48201673922).jpg",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  "sleepy-tall": {
    label: "Sleepy Tall",
    name: "Amethyst Deceiver",
    scientific: "Laccaria amethystina",
    fact: "Its vibrant purple color fades as it ages and dries.",
    photo: "/images/real-fungi/amethyst-deceiver.webp",
    photographer: "Lucian Clanet",
    source: "https://commons.wikimedia.org/wiki/File:Laccaria_amethystina_01.jpg",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
  "shelf-fungus": {
    label: "Shelf Fungus",
    name: "Chicken of the Woods",
    scientific: "Laetiporus sulphureus",
    fact: "It grows in layered shelves on wood and releases spores through tiny pores.",
    photo: "/images/real-fungi/chicken-of-the-woods.webp",
    photographer: "Peter Stevens",
    source: "https://commons.wikimedia.org/wiki/File:Laetiporus_sulphureus_(7978650977).jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
  "cheerful-cluster": {
    label: "Cheerful Cluster",
    name: "Parrot Waxcap",
    scientific: "Gliophorus psittacinus",
    fact: "Its green cap can turn yellow as it ages.",
    photo: "/images/real-fungi/parrot-waxcap.webp",
    photographer: "Daniel Seth Jackson",
    source: "https://commons.wikimedia.org/wiki/File:Gliophorus_psittacinus_164215993.jpg",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
  puffball: {
    label: "Puffball",
    name: "Common Puffball",
    scientific: "Lycoperdon perlatum",
    fact: "When disturbed, mature puffballs release clouds of spores.",
    photo: "/images/real-fungi/common-puffball.webp",
    photographer: "Holger Krisp",
    source: "https://commons.wikimedia.org/wiki/File:Lycoperdon-perlatum.jpg",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
  },
};

export const ALL_IMAGE_SRCS: string[] = [
  ...SPECIES.flatMap((s) => ([0, 1, 2, 3] as Stage[]).map((st) => mushroomSrc(s, st))),
  ...SPECIES.map((s) => EVENTS[s].src),
];

export const MUSIC_SRC = "/audio/the_field_of_dreams.mp3";
