import { describe, expect, test } from 'vitest';
import { contactError, contactLimits, contactValue } from '../src/contact';

describe('contactValue', () => {
  test('puts the name and the subject on one line, so neither can add an email header', () => {
    expect(contactValue('name', ' Ada\r\nBcc: everyone@example.com ')).toBe('Ada Bcc: everyone@example.com');
    expect(contactValue('subject', 'Hello\n\tthere')).toBe('Hello there');
  });

  test('keeps the line breaks of the message', () => {
    expect(contactValue('message', '\n One\n\n Two \n')).toBe('One\n\n Two');
  });

  test('writes an accented domain the way mail servers read it', () => {
    expect(contactValue('email', ' ada@bücher.example ')).toBe('ada@xn--bcher-kva.example');
  });

  test.each(['@bücher.example', 'ada@bü/cher.example', 'ada@bü cher.example'])(
    'leaves %s as it was typed',
    (address) => {
      expect(contactValue('email', address)).toBe(address);
    },
  );
});

describe('contactError', () => {
  test('only the subject may be left empty', () => {
    expect(contactError('subject', '')).toBeNull();
    for (const field of ['name', 'email', 'message'] as const) expect(contactError(field, '')).toBe('required');
  });

  test.each([
    'ada@example.com',
    'ada.lovelace+site@mail.example.co.uk',
    "o'hara@example.com",
    'ada@xn--bcher-kva.example',
  ])('takes %s', (address) => {
    expect(contactError('email', address)).toBeNull();
  });

  test.each([
    'ada',
    'ada@example',
    'ada@.example.com',
    'ada..lovelace@example.com',
    'ada@example.com, eve@example.com',
    'ada@example.com\nBcc: eve@example.com',
    `${'a'.repeat(contactLimits.email)}@example.com`,
  ])('refuses %j', (address) => {
    expect(contactError('email', address)).toBe('invalid');
  });

  test.each(['name', 'subject', 'message'] as const)('holds the %s to its length', (field) => {
    expect(contactError(field, 'a'.repeat(contactLimits[field]))).toBeNull();
    expect(contactError(field, 'a'.repeat(contactLimits[field] + 1))).toBe('tooLong');
  });
});
