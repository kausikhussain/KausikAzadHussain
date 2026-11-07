import { NextResponse, type NextRequest } from "next/server";
import { KNOWN_PROJECT_SLUGS } from "@/content/slugs";

const known = new Set<string>(KNOWN_PROJECT_SLUGS);

/**
 * Real 404 status for unknown case studies.
 *
 * With Cache Components, `dynamicParams = false` is unavailable and the
 * partially-prerendered shell is streamed with 200 before `notFound()` runs.
 * Rewriting unknown slugs to the not-found route here gives crawlers and
 * link checkers a correct 404 while known slugs stay fully static.
 */
export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (slug && !known.has(slug)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  // Only the case-study page itself (not its opengraph-image or other assets).
  matcher: "/projects/:slug",
};
