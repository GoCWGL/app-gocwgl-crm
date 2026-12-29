"use client";

import dynamic from "next/dynamic";
import { useEffect, type ComponentType } from "react";
import { Loading } from "@/components/ui";

type Loader = () => Promise<ComponentType>;

const loading = () => <Loading />;

/**
 * A page of the admin, client or VA portal in its own file, downloaded when it's first opened. The pages used to come
 * all at once, so the first one waited for the code of every other.
 */
export const lazySection = (load: Loader): ComponentType => dynamic(load, { loading });

const IDLE_AFTER_MS = 4000;

/** Once the open page has settled, quietly fetch the others one by one, so moving between them stays instant. */
export function usePreloadSections(loaders: Loader[]) {
  useEffect(() => {
    let stopped = false;
    const timer = setTimeout(async () => {
      for (const load of loaders) {
        if (stopped) return;
        // A failed download is retried when the page is opened.
        await load().catch(() => undefined);
      }
    }, IDLE_AFTER_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [loaders]);
}
