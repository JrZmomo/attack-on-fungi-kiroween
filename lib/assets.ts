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

export const ALL_IMAGE_SRCS: string[] = [
  ...SPECIES.flatMap((s) => ([0, 1, 2, 3] as Stage[]).map((st) => mushroomSrc(s, st))),
  ...SPECIES.map((s) => EVENTS[s].src),
];

export const MUSIC_SRC = "/audio/the_field_of_dreams.mp3";
