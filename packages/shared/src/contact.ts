export const contactFields = ['name', 'email', 'subject', 'message'] as const;
export type ContactField = (typeof contactFields)[number];
export type ContactError = 'required' | 'invalid' | 'tooLong';

// 254: the longest address mail servers accept
export const contactLimits: Record<ContactField, number> = { name: 200, email: 254, subject: 150, message: 5000 };

// Payload's own email rule (payload/dist/fields/validations.js, as of 3.96): the form never takes an address the CMS refuses
const emailRule =
  /^(?!.*\.\.)[\w!#$%&'*+/=?^`{|}~-](?:[\w!#$%&'*+/=?^`{|}~.-]*[\w!#$%&'*+/=?^`{|}~-])?@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i;

function asciiDomain(address: string): string {
  const at = address.lastIndexOf('@');
  const domain = address.slice(at + 1);
  if (at < 1 || /^[\x00-\x7f]*$/.test(domain) || /[\s/?#:@\\%]/.test(domain)) return address;
  try {
    return `${address.slice(0, at)}@${new URL(`http://${domain}`).hostname}`;
  } catch {
    return address;
  }
}

// The name and the subject on one line: they go in email headers
export function contactValue(field: ContactField, value: string): string {
  if (field === 'message') return value.trim();
  const line = value.replace(/\s+/g, ' ').trim();
  return field === 'email' ? asciiDomain(line) : line;
}

export function contactError(field: ContactField, value: string): ContactError | null {
  if (!value) return field === 'subject' ? null : 'required';
  if (field === 'email') return value.length > contactLimits.email || !emailRule.test(value) ? 'invalid' : null;
  return value.length > contactLimits[field] ? 'tooLong' : null;
}
