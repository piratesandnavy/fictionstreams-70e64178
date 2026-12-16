// Browser-safe rules for the first-visit walkthrough at /how-it-works.
export const WALKTHROUGH_SEEN_KEY = "fs_seen_walkthrough";

const CRAWLER =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|embedly|lighthouse|headless|inspectiontool|prerender/i;

/**
 * Only a brand-new human visitor lands on the walkthrough: anyone who has seen it,
 * or whose browser already holds app or sign-in data, goes straight to the stories.
 */
export function shouldLandOnWalkthrough(storageKeys: string[], userAgent: string) {
  if (CRAWLER.test(userAgent)) return false;
  return !storageKeys.some((k) => k.startsWith("fs_") || k.startsWith("sb-"));
}

type KeyStore = Pick<Storage, "length" | "key" | "setItem">;

/** Decides once per browser and records the decision, so the walkthrough never interrupts twice. */
export function takeWalkthroughTurn(store: KeyStore, userAgent: string) {
  const keys: string[] = [];
  for (let i = 0; i < store.length; i++) keys.push(store.key(i) ?? "");
  const land = shouldLandOnWalkthrough(keys, userAgent);
  if (!keys.includes(WALKTHROUGH_SEEN_KEY) && !CRAWLER.test(userAgent)) store.setItem(WALKTHROUGH_SEEN_KEY, "1");
  return land;
}

/**
 * The same decision as takeWalkthroughTurn, inlined in the homepage <head> so a first
 * visit moves to the walkthrough before the homepage paints. Keep the two in step
 * (walkthrough.test.ts runs both against the same cases).
 */
export const WALKTHROUGH_HEAD_SCRIPT = `(function(){try{var s=localStorage,u=navigator.userAgent;if(${CRAWLER.toString()}.test(u))return;var seen=false,used=false;for(var i=0;i<s.length;i++){var k=s.key(i)||"";if(k==="${WALKTHROUGH_SEEN_KEY}")seen=true;if(k.indexOf("fs_")===0||k.indexOf("sb-")===0)used=true}if(!seen)s.setItem("${WALKTHROUGH_SEEN_KEY}","1");if(!used)location.replace("/how-it-works")}catch(e){}})()`;
