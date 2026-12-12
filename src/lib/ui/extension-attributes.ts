/**
 * Attributes that browser extensions write into the page before React hydrates
 * it. Bitdefender's browser extension, for one, marks every <div> it scans with
 * `bis_skin_checked="1"`. The server HTML never has them, so React reports a
 * hydration mismatch on every page in development. The page is fine; the
 * warning is noise.
 */
export const EXTENSION_ATTRIBUTES = ["bis_skin_checked", "bis_register", "bis_use"] as const;

/** How long the cleaner watches the page: hydration is long over by then. */
export const EXTENSION_CLEANUP_MS = 15_000;

/**
 * An inline script for <head>, development only. It strips those attributes as
 * soon as an extension adds them, before React compares the page with the
 * server HTML, then stops watching.
 */
export function extensionAttributeCleanupScript(): string {
  const names = JSON.stringify(EXTENSION_ATTRIBUTES);
  return `(function(){var n=${names};var s=n.map(function(a){return "["+a+"]"}).join(",");
function strip(e){for(var i=0;i<n.length;i++)if(e.hasAttribute(n[i]))e.removeAttribute(n[i])}
function clean(e){if(e.nodeType!==1)return;strip(e);e.querySelectorAll(s).forEach(strip)}
var o=new MutationObserver(function(r){r.forEach(function(m){if(m.type==="attributes")strip(m.target);else m.addedNodes.forEach(clean)})});
o.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:n});
clean(document.documentElement);setTimeout(function(){o.disconnect()},${EXTENSION_CLEANUP_MS})})();`;
}
