import { useEffect, useRef } from "react";

// Browser events that drive the page-transition loader (<RouteLoader>).
// Plain window events, so instrumentation-client.ts can fire them before React knows anything.

/** A route change has started; detail.url is where it is going. */
export const NAV_START_EVENT = "gocwgl:nav-start";
/** An in-page section switch (admin / portal sidebar): just the top progress sweep. */
export const SECTION_CHANGE_EVENT = "gocwgl:section-change";

export type NavStartDetail = { url: string };

export function announceNavigation(url: string) {
  window.dispatchEvent(new CustomEvent<NavStartDetail>(NAV_START_EVENT, { detail: { url } }));
}

export function announceSectionChange() {
  window.dispatchEvent(new Event(SECTION_CHANGE_EVENT));
}

/** Fire the section sweep when `section` changes (not on first mount, so it never trails the page loader). */
export function useSectionChangeSweep(section: string) {
  const previous = useRef(section);
  useEffect(() => {
    if (previous.current === section) return;
    previous.current = section;
    announceSectionChange();
  }, [section]);
}

/**
 * Keep what's open on a one-page app (admin, portals) in the address bar, so refreshing the browser stays on it.
 * `params` maps each query parameter to its value; "" removes it. Parameters not listed (e.g. ?as=) are left alone.
 * Read them back when the app's state is first created.
 */
export function useUrlParams(params: Record<string, string>) {
  const wanted = JSON.stringify(params);
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(JSON.parse(wanted) as Record<string, string>)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [wanted]);
}

/** A query parameter's value when it's one of `options`, else `fallback` (old or mistyped links). */
export function oneOf<T extends string>(value: string | null | undefined, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}
