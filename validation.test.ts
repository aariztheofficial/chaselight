import { describe, expect, it } from 'vitest';
import { validateEmail, validatePassword, validatePasswordMatch } from './validation';

describe('validateEmail', () => {
  it('accepts a normal email', () => expect(validateEmail('sam@example.com')).toBeNull());
  it('trims spaces', () => expect(validateEmail('  sam@example.com ')).toBeNull());
  it('rejects empty', () => expect(validateEmail('   ')).not.toBeNull());
  it('rejects missing @', () => expect(validateEmail('sam.example.com')).not.toBeNull());
  it('rejects missing domain dot', () => expect(validateEmail('sam@example')).not.toBeNull());
  it('rejects over 254 characters', () => expect(validateEmail('a'.repeat(250) + '@x.io')).not.toBeNull());
});

describe('validatePassword', () => {
  it('accepts 8 characters', () => expect(validatePassword('abcdefgh')).toBeNull());
  it('rejects empty', () => expect(validatePassword('')).not.toBeNull());
  it('rejects 7 characters', () => expect(validatePassword('abcdefg')).not.toBeNull());
  it('rejects over 72 characters', () => expect(validatePassword('a'.repeat(73))).not.toBeNull());
});

describe('validatePasswordMatch', () => {
  it('accepts matching', () => expect(validatePasswordMatch('abcdefgh', 'abcdefgh')).toBeNull());
  it('rejects different', () => expect(validatePasswordMatch('abcdefgh', 'abcdefgx')).not.toBeNull());
  it('rejects empty confirm', () => expect(validatePasswordMatch('abcdefgh', '')).not.toBeNull());
});
