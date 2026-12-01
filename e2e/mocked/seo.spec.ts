import { MOCKED } from "../support/env";
import { expect, test } from "../support/fixtures";
import { SEED_PROJECT } from "../support/mock-backend";

test("robots.txt allows the site, blocks /admin and points to the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBe(true);

  const robots = await response.text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain(`Sitemap: ${MOCKED.baseURL}/sitemap.xml`);
});

test("sitemap.xml lists the main pages and every published project", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);

  const sitemap = await response.text();
  for (const path of ["", "/work", `/work/${SEED_PROJECT.slug}`]) {
    expect(sitemap).toContain(`<loc>${MOCKED.baseURL}${path}</loc>`);
  }
  expect(sitemap).not.toContain("/admin");
});
