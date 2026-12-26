import { router, type Href } from "expo-router";

/** A second tap this soon was meant for the screen that is already opening or closing. */
const TOO_SOON = 500;
let opened = 0;
let closed = 0;

const recent = (at: number) => Date.now() - at < TOO_SOON;

/** Opens a screen once, however fast its button is tapped. */
export function openScreen(href: Href) {
  if (recent(opened)) return;
  opened = Date.now();
  router.push(href);
}

/** Closes the open screen, and only that one. Another can be opened right after it. */
export function closeScreen() {
  if (recent(opened) || recent(closed)) return;
  closed = Date.now();
  router.back();
}
