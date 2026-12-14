/**
 * A polite payment reminder the garage sends from its own phone (SMS app or Telegram), built
 * from the customer's open balance. Nothing is sent by the app itself.
 */

/** Unique plates of the unpaid jobs, in the order given, at most `max` (then "…"). */
export function platesLine(plates: readonly string[], max = 3): string {
  const unique = [...new Set(plates.map((p) => p.trim()).filter(Boolean))];
  return unique.length > max ? `${unique.slice(0, max).join(", ")}…` : unique.join(", ");
}

/**
 * `sms:` link with the message as the body. Android and iOS both read `?body=`; the number keeps
 * only digits and a leading +, so a phone typed with spaces or dashes still works.
 */
export function smsHref(phone: string, body: string): string {
  const number = phone.trim().replace(/(?!^\+)[^\d]/g, "");
  return `sms:${number}?body=${encodeURIComponent(body)}`;
}

/** Telegram's share page with the whole message as the shared text (Telegram needs the `url` field). */
export function telegramShareHref(text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(text)}`;
}
