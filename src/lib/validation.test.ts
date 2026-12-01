// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  contactSchema,
  fieldErrors,
  idSchema,
  loginSchema,
  projectSchema,
  slugSchema,
  slugify,
  testimonialSchema,
} from "./validation";

const validContact = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  projectType: "website",
  budget: "3k-10k",
  message: "I need a website for my bakery.",
};

const validProject = {
  title: "Bakery app",
  slug: "",
  summary: "",
  description: "",
  tags: "",
  liveUrl: "",
  featured: false,
  published: true,
};

/** Parses and returns the first error per field (or the parsed data). */
function errorsFor<T extends z.ZodType>(schema: T, input: unknown) {
  const result = schema.safeParse(input);
  return result.success ? {} : fieldErrors<string>(result.error);
}

describe("idSchema", () => {
  it("accepts a UUID and rejects anything else", () => {
    expect(idSchema.safeParse(crypto.randomUUID()).success).toBe(true);
    expect(idSchema.safeParse("not-a-uuid").success).toBe(false);
  });
});

describe("contactSchema", () => {
  it("accepts a complete submission and trims text", () => {
    const parsed = contactSchema.parse({ ...validContact, name: "  Ada  ", message: "  Hello there friend  " });
    expect(parsed).toMatchObject({ name: "Ada", message: "Hello there friend" });
  });

  it("allows an empty budget", () => {
    expect(contactSchema.parse({ ...validContact, budget: null }).budget).toBeNull();
  });

  it.each([
    ["name", { name: "   " }, "Name is required."],
    ["name", { name: "x".repeat(101) }, "Name must be 100 characters or fewer."],
    ["email", { email: "nope" }, "Please enter a valid email address."],
    ["projectType", { projectType: "spaceship" }, "Please choose a project type."],
    ["budget", { budget: "a-million" }, "Please choose a budget range."],
    ["message", { message: "short" }, "Tell me a little more (at least 10 characters)."],
    ["message", { message: "x".repeat(5001) }, "Please keep your message under 5,000 characters."],
  ])("rejects an invalid %s", (field, override, message) => {
    expect(errorsFor(contactSchema, { ...validContact, ...override })).toEqual({ [field]: message });
  });
});

describe("loginSchema", () => {
  it("requires an email and a password", () => {
    expect(errorsFor(loginSchema, { email: "", password: "" })).toEqual({
      email: "Enter your email address.",
      password: "Enter your password.",
    });
    expect(loginSchema.safeParse({ email: "jake@toomay.dev", password: "x" }).success).toBe(true);
  });
});

describe("slugSchema", () => {
  it.each(["bakery", "bakery-app-2", "a1"])("accepts %s", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });

  it.each(["Bakery", "bakery--app", "-bakery", "bakery-", "bakery app", "b".repeat(81)])(
    "rejects %s",
    (slug) => {
      expect(slugSchema.safeParse(slug).success).toBe(false);
    },
  );
});

describe("projectSchema", () => {
  it("normalizes optional text, tags and the live URL", () => {
    const parsed = projectSchema.parse({
      ...validProject,
      slug: "  bakery-app ",
      summary: "  ",
      tags: " Web app, Booking ,, Web app,Stripe ",
      liveUrl: " https://bakery.example ",
    });

    expect(parsed).toEqual({
      ...validProject,
      slug: "bakery-app",
      summary: "",
      description: "",
      tags: ["Web app", "Booking", "Stripe"],
      liveUrl: "https://bakery.example",
    });
  });

  it("turns a blank live URL into null and allows a blank slug", () => {
    expect(projectSchema.parse(validProject)).toMatchObject({ slug: "", liveUrl: null, tags: [] });
  });

  it.each([
    ["title", { title: "" }, "Title is required."],
    ["slug", { slug: "Bad Slug" }, "Use lowercase letters, numbers and single hyphens only."],
    ["summary", { summary: "x".repeat(301) }, "Summary must be 300 characters or fewer."],
    ["liveUrl", { liveUrl: "ftp://bakery.example" }, "Enter a full URL starting with https://"],
    ["liveUrl", { liveUrl: "bakery.example" }, "Enter a full URL starting with https://"],
    [
      "tags",
      { tags: Array.from({ length: 13 }, (_, i) => `tag${i}`).join(",") },
      "Use 12 tags or fewer.",
    ],
  ])("rejects an invalid %s", (field, override, message) => {
    expect(errorsFor(projectSchema, { ...validProject, ...override })).toEqual({ [field]: message });
  });

  it("rejects tags longer than 40 characters", () => {
    expect(errorsFor(projectSchema, { ...validProject, tags: "x".repeat(41) })).toHaveProperty("tags");
  });
});

describe("testimonialSchema", () => {
  it("accepts a quote with an optional role", () => {
    expect(
      testimonialSchema.parse({ name: " Sam ", role: " ", quote: "Great work.", published: false }),
    ).toEqual({ name: "Sam", role: null, quote: "Great work.", published: false });
  });

  it("requires a name and a quote", () => {
    expect(errorsFor(testimonialSchema, { name: "", role: "", quote: "", published: true })).toEqual({
      name: "Name is required.",
      quote: "Quote is required.",
    });
  });
});

describe("slugify", () => {
  it.each([
    ["Local Bakery Ordering App", "local-bakery-ordering-app"],
    ["Café Crème & Brûlée!", "cafe-creme-brulee"],
    ["  --Hello,   World--  ", "hello-world"],
    ["!!!", ""],
  ])("slugifies %j to %j", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("caps slugs at 80 characters without a trailing hyphen", () => {
    const slug = slugify(`${"a".repeat(79)} bcd`);
    expect(slug).toBe("a".repeat(79));
    expect(slugify("word ".repeat(40)).length).toBeLessThanOrEqual(80);
    expect(slugSchema.safeParse(slugify("word ".repeat(40))).success).toBe(true);
  });
});

describe("fieldErrors", () => {
  it("keeps only the first message per field", () => {
    const schema = z.object({
      name: z.string().min(3, { error: "too short" }).regex(/^\d+$/, { error: "digits only" }),
    });
    const result = schema.safeParse({ name: "a" });
    expect(result.success).toBe(false);
    expect(fieldErrors(result.error!)).toEqual({ name: "too short" });
  });
});
