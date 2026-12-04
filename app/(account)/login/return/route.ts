import { isLocalAppPathname } from "@/lib/app-routes";

export function GET(request: Request) {
  const url = new URL(request.url);
  const returnTo = url.searchParams.get("returnTo");
  const destination = returnTo && URL.canParse(returnTo, url)
    ? new URL(returnTo, url)
    : null;
  const location = destination?.origin === url.origin && isLocalAppPathname(destination.pathname)
    ? `${destination.pathname}${destination.search}${destination.hash}`
    : "/";

  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
}
