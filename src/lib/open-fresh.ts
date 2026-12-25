/**
 * Opens a page (store or admin) with a full load instead of an in-page navigation. For the moments the
 * account changes (sign-in, sign-up, sign-out): Next keeps the last pages alive, hidden, and the query
 * cache lives as long as the tab, so only a full load is sure to leave nothing of the previous
 * account on the device. Never resolves: the caller stays "pending" until the new page is there.
 */
export function openFresh(href: string): Promise<never> {
  // The browser may keep this whole page for its Back button: if it ever comes back, load it again.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) window.location.reload();
  });
  window.location.replace(href);
  return new Promise(() => {});
}
