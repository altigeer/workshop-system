import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const sessionToken =
    request.cookies.get("altigear_session")?.value;

  const isLoginPage = pathname === "/login";
  const isSetupPage = pathname === "/setup";

  const isPublicApi =
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/logout") ||
    pathname.startsWith("/api/setup");

  if (isPublicApi) {
    return NextResponse.next();
  }

  if (sessionToken && (isLoginPage || isSetupPage)) {
    return NextResponse.redirect(
      new URL("/", request.url)
    );
  }

  if (
    !sessionToken &&
    !isLoginPage &&
    !isSetupPage
  ) {
    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};