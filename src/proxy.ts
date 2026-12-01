import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const LOGIN_PATH = "/admin/login";

export async function proxy(request: NextRequest) {
  const { response, hasSession } = await updateSession(request);

  if (!hasSession && request.nextUrl.pathname !== LOGIN_PATH) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }

  return response;
}

export const config = {
  matcher: "/admin/:path*",
};
