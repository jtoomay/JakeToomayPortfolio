import { e2eId, expect, test } from "../support/fixtures";
import { TestimonialsAdminPage } from "../support/pages/admin";
import { TESTIMONIALS_HEADING } from "../support/pages/home-page";

test("a published testimonial shows on the homepage until it is deleted", async ({ page, home }) => {
  const id = e2eId();
  const testimonial = {
    name: `${id} Dana Client`,
    role: "Owner, Example Bakery",
    quote: `${id}: Jake rebuilt our ordering site and pickups doubled.`,
    published: true,
  };
  const admin = new TestimonialsAdminPage(page);

  await admin.goto();
  await admin.add(testimonial);
  await expect(admin.tag(testimonial.name, "Published")).toBeVisible();

  await home.goto();
  const section = home.section(TESTIMONIALS_HEADING);
  await expect(section.getByText(testimonial.quote)).toBeVisible();
  await expect(section.getByText(testimonial.name)).toBeVisible();

  await admin.goto();
  await admin.delete(testimonial.name);

  await home.goto();
  await expect(page.getByText(testimonial.quote)).toHaveCount(0);
});
