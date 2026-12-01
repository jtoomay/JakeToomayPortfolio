import path from "node:path";
import { e2eId, expect, test } from "../support/fixtures";
import { ProjectsAdminPage } from "../support/pages/admin";
import { SELECTED_WORK_HEADING } from "../support/pages/home-page";

const FIXTURE_IMAGE = path.resolve("e2e", "fixtures", "project.png");

test("a project goes from create with an image to live, reordered, unpublished and deleted", async ({
  page,
  home,
  work,
}) => {
  const id = e2eId();
  // Two projects, so reordering only ever swaps rows this test created.
  const first = { title: `${id} Harbor Cafe`, slug: `${id}-harbor-cafe` };
  const second = { title: `${id} Ridge Plumbing`, slug: `${id}-ridge-plumbing` };
  const admin = new ProjectsAdminPage(page);

  await test.step("create a featured project with an image, and a second project", async () => {
    await admin.create({
      title: first.title,
      summary: "Online ordering that doubled weekday pickups.",
      description: "First paragraph about the cafe.\n\nSecond paragraph about the results.",
      tags: "Web app, Ordering",
      imagePath: FIXTURE_IMAGE,
      published: true,
      featured: true,
    });
    await admin.create({
      title: second.title,
      summary: "A booking site for a family plumbing business.",
      description: "Scheduling without phone tag.",
      tags: "Website",
      published: true,
    });
    await expect(admin.tag(first.title, "Featured")).toBeVisible();
  });

  await test.step("it is live on /work, its own page and the homepage", async () => {
    expect(await work.titles()).toEqual(expect.arrayContaining([first.title, second.title]));

    await work.gotoProject(first.slug);
    await expect(work.projectHeading(first.title)).toBeVisible();
    await expect(page.getByRole("list", { name: "Tags" })).toContainText("Ordering");
    const image = page.getByRole("img", { name: first.title });
    await expect(image).toHaveAttribute("src", /project-images/);
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

    await home.goto();
    const selectedWork = home.section(SELECTED_WORK_HEADING);
    await expect(selectedWork.getByRole("link", { name: first.title })).toBeVisible();
    await expect(selectedWork.getByRole("link", { name: second.title })).toHaveCount(0);
  });

  await test.step("moving the second project up swaps the order in admin and on /work", async () => {
    await admin.goto();
    let titles = await admin.titles();
    expect(titles.indexOf(second.title)).toBe(titles.indexOf(first.title) + 1);

    await admin.moveUp(second.title);
    await expect
      .poll(async () => {
        titles = await admin.titles();
        return titles.indexOf(second.title) < titles.indexOf(first.title);
      })
      .toBe(true);

    const onWork = await work.titles();
    expect(onWork.indexOf(second.title)).toBeLessThan(onWork.indexOf(first.title));
  });

  await test.step("unpublishing takes it off the site", async () => {
    await admin.goto();
    await admin.toggle(second.title, "Unpublish");
    await expect(admin.tag(second.title, "Draft")).toBeVisible();

    expect(await work.titles()).not.toContain(second.title);
    await work.gotoProject(second.slug);
    await expect(work.notFoundHeading).toBeVisible();
  });

  await test.step("deleting removes both projects everywhere", async () => {
    await admin.goto();
    await admin.delete(first.title);
    await admin.delete(second.title);

    const titles = await work.titles();
    expect(titles).not.toContain(first.title);
    expect(titles).not.toContain(second.title);
    await work.gotoProject(first.slug);
    await expect(work.notFoundHeading).toBeVisible();
  });
});
