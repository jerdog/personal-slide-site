/** Copyright line. Renders nothing until the profile has a name. */
export function SiteFooter({
  name,
  url,
  year,
}: {
  name: string;
  url: string;
  year: number;
}) {
  if (!name) return null;
  return (
    <footer className="mx-auto max-w-5xl px-4 pb-10 pt-6 text-center text-sm text-neutral-500">
      Copyright © {year}{" "}
      {url ? (
        <a href={url} className="underline hover:text-neutral-300">
          {name}
        </a>
      ) : (
        name
      )}
    </footer>
  );
}
