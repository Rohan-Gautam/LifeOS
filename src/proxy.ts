import { NextResponse, type NextRequest } from "next/server";
export function proxy(req: NextRequest) {
  if (
    req.method === "POST" &&
    (!req.headers.get("origin") ||
      new URL(req.headers.get("origin")!).host !== req.headers.get("host"))
  )
    return new NextResponse(null, { status: 403 });
  if (req.nextUrl.pathname !== "/" && req.nextUrl.pathname != "/login" && !req.cookies.has("life"))
    return NextResponse.redirect(new URL("/login", req.url));
}
export const config = {
  matcher: [
    "/",
    "/login",
    "/settings/:path*",
    "/today",
    "/journey",
    "/tasks",
    "/habits",
    "/jobs",
    "/study",
    "/finance",
    "/rdr",
    "/review","/memory/:path*",
  ],
};
