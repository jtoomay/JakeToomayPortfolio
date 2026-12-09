/**
 * The email Jake gets when someone sends the contact form.
 *
 * Plain string templates, not React: email clients need table layout and inline styles,
 * and this keeps the whole thing a pure, testable function. Every value a visitor typed
 * goes through `escapeHtml` before it touches the markup.
 */
import { BUDGET_RANGES, labelFor, PROJECT_TYPES } from "@/lib/contact-options";
import { site } from "@/lib/site";

export type ContactNotification = {
  /** The contact_submissions row id, used to link to the admin inbox. */
  id: string | null;
  name: string;
  email: string;
  projectType: string;
  budget: string | null;
  message: string;
  receivedAt: Date;
};

export type RenderedEmail = { subject: string; html: string; text: string };

/* Brand tokens from src/app/globals.css ("Signal Arcade", light theme). */
const color = {
  paper: "#fbf7f5",
  card: "#ffffff",
  ink: "#1a0f13",
  muted: "#5e4e54",
  hairline: "#e6dad8",
  crimson: "#880830",
  onCrimson: "#ffffff",
};

/* The site's display faces (Archivo, Instrument Sans) don't load in mail clients. */
const sans = `'Helvetica Neue', Helvetica, Arial, sans-serif`;
const serif = `Georgia, 'Times New Roman', serif`;

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** "Wed, Dec 9, 2:14 PM CST": Jake works in Kansas City, so times are Central. */
export function formatReceivedAt(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** Inbox preview text: the start of the message on one line. */
function preheader(message: string) {
  const flat = message.replace(/\s+/g, " ").trim();
  if (flat.length <= 110) return flat;
  const cut = flat.slice(0, 108);
  const space = cut.lastIndexOf(" ");
  return `${space > 0 ? cut.slice(0, space) : cut}…`;
}

/** Escaped, with line breaks kept (many clients ignore `white-space: pre-wrap`). */
const paragraphs = (message: string) => escapeHtml(message.trim()).replace(/\r?\n/g, "<br>");

export function renderContactNotification(
  submission: ContactNotification,
  siteUrl: string = site.url,
): RenderedEmail {
  const project = labelFor(PROJECT_TYPES, submission.projectType);
  const budget = submission.budget ? labelFor(BUDGET_RANGES, submission.budget) : null;
  const received = formatReceivedAt(submission.receivedAt);
  const replySubject = `Re: Your ${project.toLowerCase()} inquiry`;
  const replyHref = `mailto:${submission.email}?subject=${encodeURIComponent(replySubject)}`;
  const inboxHref = submission.id ? `${siteUrl}/admin/inbox/${submission.id}` : null;
  const host = siteUrl.replace(/^https?:\/\//, "");

  // Collapse whitespace so a name can't smuggle a line break into the header.
  const subject = `New inquiry from ${submission.name.replace(/\s+/g, " ").trim()}: ${project}`;

  const details: [string, string][] = [
    ["Project", project],
    ...(budget ? ([["Budget", budget]] as [string, string][]) : []),
    ["Received", received],
  ];

  const e = escapeHtml;

  const detailRows = details
    .map(
      ([label, value]) => `
              <tr>
                <td class="label" style="padding:7px 16px 7px 0;width:84px;vertical-align:top;font-family:${sans};font-size:13px;line-height:20px;color:${color.muted};">${label}</td>
                <td style="padding:7px 0;vertical-align:top;font-family:${sans};font-size:15px;line-height:20px;color:${color.ink};">${e(value)}</td>
              </tr>`,
    )
    .join("");

  const inboxLink = inboxHref
    ? `
                <td style="padding:0 0 0 20px;vertical-align:middle;">
                  <a href="${e(inboxHref)}" style="font-family:${sans};font-size:14px;line-height:20px;color:${color.crimson};text-decoration:underline;">Open in admin inbox</a>
                </td>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${e(subject)}</title>
  <style>
    @media (max-width: 620px) {
      .shell { padding: 20px 12px !important; }
      .card { padding: 28px 22px !important; }
      .headline { font-size: 23px !important; line-height: 29px !important; }
      .message { font-size: 16px !important; line-height: 26px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${color.paper};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${color.paper};">${e(preheader(submission.message))}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${color.paper};">
    <tr>
      <td class="shell" align="center" style="padding:36px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
          <tr>
            <td style="padding:0 0 18px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="28" height="28" align="center" valign="middle" style="width:28px;height:28px;background:${color.crimson};border-radius:5px;font-family:${sans};font-size:17px;line-height:28px;font-weight:800;font-style:italic;color:${color.onCrimson};">T</td>
                  <td style="padding:0 0 0 10px;font-family:${sans};font-size:14px;line-height:20px;font-weight:700;color:${color.ink};">${e(site.name)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="card" style="background:${color.card};border:1px solid ${color.hairline};border-top:4px solid ${color.crimson};border-radius:6px;padding:36px 40px;">
              <h1 class="headline" style="margin:0;font-family:${sans};font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.3px;color:${color.ink};">New inquiry from ${e(submission.name)}</h1>
              <p style="margin:8px 0 0 0;font-family:${sans};font-size:16px;line-height:24px;">
                <a href="${e(replyHref)}" style="color:${color.crimson};text-decoration:none;">${e(submission.email)}</a>
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0 0;border-top:1px solid ${color.hairline};border-bottom:1px solid ${color.hairline};">
                <tr><td style="padding:9px 0;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">${detailRows}
                  </table>
                </td></tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0 0;">
                <tr>
                  <td class="message" style="border-left:3px solid ${color.crimson};padding:2px 0 2px 20px;font-family:${serif};font-size:17px;line-height:28px;color:${color.ink};">${paragraphs(submission.message)}</td>
                </tr>
              </table>

              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0 0;">
                <tr>
                  <td style="background:${color.crimson};border-radius:5px;">
                    <a href="${e(replyHref)}" style="display:inline-block;padding:12px 22px;font-family:${sans};font-size:15px;line-height:20px;font-weight:700;color:${color.onCrimson};text-decoration:none;">Reply to ${e(firstName(submission.name))}</a>
                  </td>${inboxLink}
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 4px 0 4px;font-family:${sans};font-size:12px;line-height:18px;color:${color.muted};">
              Sent from the contact form on ${e(host)}. Replying to this email goes straight to ${e(submission.email)}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `New inquiry from ${submission.name}`,
    submission.email,
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    submission.message.trim(),
    "",
    ...(inboxHref ? [`Open in admin inbox: ${inboxHref}`] : []),
    `Reply to this email to answer ${firstName(submission.name)} directly.`,
  ].join("\n");

  return { subject, html, text };
}
