import { isLocalAppPathname, y4AutoSignInReturnParam } from "@/lib/app-routes";

export function GET(request: Request) {
  const url = new URL(request.url);
  const returnTo = url.searchParams.get("returnTo");
  const destination = returnTo && URL.canParse(returnTo, url)
    ? new URL(returnTo, url)
    : null;
  const location = destination?.origin === url.origin && isLocalAppPathname(destination.pathname)
    ? destination
    : new URL("/", url);
  location.searchParams.set(y4AutoSignInReturnParam, "1");

  return new Response(null, {
    status: 303,
    headers: {
      Location: `${location.pathname}${location.search}${location.hash}`,
      "Cache-Control": "no-store",
    },
  });
}
