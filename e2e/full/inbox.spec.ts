import { E2E_EMAIL_DOMAIN } from "../support/env";
import { e2eId, expect, test } from "../support/fixtures";
import { InboxPage } from "../support/pages/admin";
import { validContact } from "../support/pages/contact-form";

test("a contact message reaches the inbox and can be read, archived, restored and deleted", async ({
  page,
  contactForm,
}) => {
  const id = e2eId();
  const sender = `${id} Visitor`;
  const message = `${id}: we need an online booking system for our salon.`;
  const inbox = new InboxPage(page);

  await test.step("visitor sends the contact form", async () => {
    await contactForm.open();
    await contactForm.send(validContact({ name: sender, email: `${id}@${E2E_EMAIL_DOMAIN}`, message }));
  });

  await test.step("it shows up as new", async () => {
    await inbox.goto("New");
    await expect(inbox.message(sender)).toBeVisible();
    await expect(inbox.message(sender)).toContainText("New");
  });

  await test.step("opening it marks it read", async () => {
    await inbox.open(sender);
    await expect(page.getByRole("region", { name: "Message" })).toHaveText(message);
    // Marking read happens in an action after the page shows, so poll the filtered lists.
    await expect(async () => {
      await inbox.goto("Read");
      await expect(inbox.message(sender)).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await inbox.goto("New");
    await expect(inbox.message(sender)).toHaveCount(0);
  });

  await test.step("archive moves it out of the inbox", async () => {
    await inbox.goto("Read");
    await inbox.open(sender);
    await inbox.button("Archive").click();
    await expect(inbox.button("Move to inbox")).toBeVisible();

    await inbox.goto("All");
    await expect(inbox.message(sender)).toHaveCount(0);
    await inbox.goto("Archived");
    await expect(inbox.message(sender)).toContainText("Archived");
  });

  await test.step("restore brings it back", async () => {
    await inbox.open(sender);
    await inbox.button("Move to inbox").click();
    await expect(inbox.button("Archive")).toBeVisible();

    await inbox.goto("All");
    await expect(inbox.message(sender)).toBeVisible();
  });

  await test.step("delete removes it for good", async () => {
    await inbox.open(sender);
    await inbox.deleteOpenMessage();
    await expect(inbox.message(sender)).toHaveCount(0);
    await inbox.goto("Archived");
    await expect(inbox.message(sender)).toHaveCount(0);
  });
});
