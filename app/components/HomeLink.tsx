import { useRouteLoaderData } from "react-router";

import type { loader as rootLoader } from "~/root";

/**
 * Back to the speaker's main site (the profile's Website); sits just left of
 * the theme toggle in page headers. Hidden when no website is set.
 */
export function HomeLink() {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  if (!root?.siteUrl) return null;
  return (
    <a
      href={root.siteUrl}
      className="text-sm text-neutral-400 hover:text-neutral-200"
    >
      Return to Home
    </a>
  );
}
