/**
 * Common slips in an email's domain ("gmial.com", "gmail.vom"). Only a hint: the address is still
 * valid to send, and the server checks it again.
 */
const domainFixes: Record<string, string> = {
  gmial: "gmail",
  gmai: "gmail",
  gmal: "gmail",
  gamil: "gmail",
  gnail: "gmail",
  gmaill: "gmail",
  hotmial: "hotmail",
  hotmai: "hotmail",
  hotmal: "hotmail",
  hotmil: "hotmail",
  yahooo: "yahoo",
  yaho: "yahoo",
  yhoo: "yahoo",
  outlok: "outlook",
  outllok: "outlook",
  iclod: "icloud",
  icoud: "icloud",
};

const endingFixes: Record<string, string> = {
  vom: "com",
  con: "com",
  cmo: "com",
  ocm: "com",
  cpm: "com",
  xom: "com",
  comm: "com",
  coom: "com",
};

export type EmailTypo = {
  /** The address split around the wrong part, so a list can mark it. */
  before: string;
  wrong: string;
  after: string;
  /** The wrong part as the message names it: ".vom" or "gmial". */
  label: string;
  /** The address with the slip fixed. */
  suggestion: string;
};

/** The first common slip in the domain, or null. */
export function emailTypo(email: string): EmailTypo | null {
  const value = email.trim();
  const at = value.lastIndexOf("@");
  if (at < 1) return null;
  const local = value.slice(0, at + 1);
  const parts = value.slice(at + 1).split(".");
  if (parts.length < 2) return null;

  for (const [index, part] of parts.entries()) {
    const lower = part.toLowerCase();
    const last = index === parts.length - 1;
    const fix = last ? endingFixes[lower] : index === 0 ? domainFixes[lower] : undefined;
    if (!fix) continue;
    const head = parts.slice(0, index).join(".");
    const tail = parts.slice(index + 1).join(".");
    const before = local + (head ? `${head}.` : "");
    const after = tail ? `.${tail}` : "";
    return {
      before,
      wrong: part,
      after,
      label: last ? `.${part}` : part,
      suggestion: before + fix + after,
    };
  }
  return null;
}
