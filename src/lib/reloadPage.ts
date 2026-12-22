/**
 * A full page load (T344): it starts the client and every third-party script afresh, which
 * router.refresh() does not, so a page stuck on stale client state cannot loop.
 */
export function reloadPage(): void {
  window.location.reload();
}
