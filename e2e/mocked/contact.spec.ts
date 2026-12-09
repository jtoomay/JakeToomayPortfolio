import { e2eId, expect, test } from "../support/fixtures";
import { MOCK_NOTIFY_TO, mockBackend } from "../support/mock-backend";
import { CONTACT_MESSAGES, validContact } from "../support/pages/contact-form";

test("a visitor can send a message", async ({ contactForm, clientIp }) => {
  const message = `${e2eId()}: we'd like an app for booking classes at our studio.`;

  await contactForm.open();
  await contactForm.send(validContact({ message }));

  await expect(contactForm.success).toBeFocused();
  await expect(contactForm.success).toContainText("Jake will reply within 1 business day");

  const stored = JSON.stringify(await mockBackend.snapshot());
  expect(stored).toContain(message);
  // Rate limiting stores a salted hash, never the visitor's IP.
  expect(stored).not.toContain(clientIp);
});

test("Jake is emailed about a new message, with replies going to the visitor", async ({ contactForm }) => {
  const id = e2eId();
  const message = `${id}: could you build a loyalty app for our coffee shop?`;

  await contactForm.open();
  await contactForm.send(validContact({ name: `${id} Visitor`, email: "sam@example.test", message }));

  // Sent with after(), once the response is done, so poll for it.
  const sent = async () => (await mockBackend.emails()).filter((email) => email.text.includes(message));
  await expect.poll(async () => (await sent()).length).toBe(1);

  const [email] = await sent();
  expect(email).toMatchObject({
    to: [MOCK_NOTIFY_TO],
    reply_to: "sam@example.test",
    subject: `New inquiry from ${id} Visitor: Business website`,
  });
  expect(email.html).toContain(message);
  expect(email.html).toContain(">Not sure yet</td>");
});

test("no email is sent for a message the server rejects", async ({ contactForm }) => {
  const message = `${e2eId()}: short`;

  await contactForm.open();
  await contactForm.fill(validContact({ name: "   ", message }));
  await contactForm.submit();
  await expect(contactForm.alert).toHaveText(CONTACT_MESSAGES.fixFields);

  expect(JSON.stringify(await mockBackend.emails())).not.toContain(message);
});

test("server-side validation errors are shown on the fields and keep what was typed", async ({
  contactForm,
}) => {
  await contactForm.open();
  // Passes the browser's `required` checks but not the server's rules.
  await contactForm.fill(validContact({ name: "   ", message: "Too short" }));
  await contactForm.submit();

  await expect(contactForm.alert).toHaveText(CONTACT_MESSAGES.fixFields);
  await contactForm.expectFieldError(contactForm.name, "Name is required.");
  await contactForm.expectFieldError(contactForm.message, "Tell me a little more (at least 10 characters).");
  await expect(contactForm.email).toHaveValue("pat@example.test");
  await expect(contactForm.message).toHaveValue("Too short");
});

test("a form sent within 3 seconds of loading is treated as a bot", async ({ contactForm }) => {
  await contactForm.open();
  await contactForm.fill(validContact());
  await contactForm.submitTooQuickly();
  await expect(contactForm.alert).toHaveText(CONTACT_MESSAGES.tooQuick);
});

test("a visitor who sends more than 3 messages in 10 minutes is rate limited", async ({ contactForm }) => {
  // Every request in this test shares one x-forwarded-for, so they count as one visitor.
  for (let attempt = 1; attempt <= 3; attempt++) {
    await contactForm.open();
    await contactForm.send(validContact({ message: `Message number ${attempt} about our project.` }));
  }

  await contactForm.open();
  await contactForm.fill(validContact({ message: "One more message about our project." }));
  await contactForm.submit();
  await expect(contactForm.alert).toHaveText(CONTACT_MESSAGES.rateLimited);
});

test("a pricing CTA preselects the project type", async ({ home, contactForm, page }) => {
  await home.goto();
  await page.getByRole("link", { name: "Plan a web app" }).click();

  await expect(page).toHaveURL(/\/\?type=web-app#contact$/);
  await contactForm.waitUntilReady();
  await expect(contactForm.projectType).toHaveValue("web-app");
  await expect(contactForm.section).toBeInViewport();
});

test("an unknown ?type= leaves the project type unselected", async ({ contactForm }) => {
  await contactForm.open("?type=spaceship");
  await expect(contactForm.projectType).toHaveValue("");
});
