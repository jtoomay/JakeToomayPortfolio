// @vitest-environment node
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { updateSession } from "@/lib/supabase/proxy";
import { config, proxy } from "./proxy";

vi.mock("@/lib/supabase/proxy", () => ({ updateSession: vi.fn() }));

async function run(path: string, hasSession: boolean) {
  const sessionResponse = NextResponse.next();
  vi.mocked(updateSession).mockResolvedValue({ response: sessionResponse, hasSession });
  const response = await proxy(new NextRequest(`http://localhost:3000${path}`));
  return { response, sessionResponse };
}

describe("proxy", () => {
  it("redirects signed-out visitors from admin pages to the login page", async () => {
    const { response } = await run("/admin/projects", false);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/admin/login");
  });

  it("lets signed-out visitors reach the login page", async () => {
    const { response, sessionResponse } = await run("/admin/login", false);
    expect(response).toBe(sessionResponse);
  });

  it("passes signed-in users through with the refreshed session response", async () => {
    const { response, sessionResponse } = await run("/admin", true);
    expect(response).toBe(sessionResponse);
  });
});

describe("matcher", () => {
  it.each([
    ["/admin", true],
    ["/admin/login", true],
    ["/admin/projects/new", true],
    ["/", false],
    ["/work/sample", false],
    ["/administrator", false],
  ])("%s → %s", (url, matches) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(matches);
  });
});
