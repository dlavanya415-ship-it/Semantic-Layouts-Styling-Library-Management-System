import {describe, expect, it} from 'vitest';
import {
  formatNormalizedIsbn,
  getMaxPublicationYear,
  isValidIsbn,
  isValidIsbn10,
  isValidIsbn13,
  validateBookInput,
} from '../lib/validation';

describe('ISBN and Book Input Validation', () => {
  it('validates authentic ISBN-13 and ISBN-10 numbers including X check digit', () => {
    expect(isValidIsbn13('9780134685991')).toBe(true);
    expect(isValidIsbn('978-0-134-68599-1')).toBe(true);
    expect(isValidIsbn10('0201633612')).toBe(true);
    expect(isValidIsbn10('080442957X')).toBe(true);
    expect(isValidIsbn('0-8044-2957-x')).toBe(true);
  });

  it('rejects ISBNs with invalid check digits or malformed prefixes', () => {
    expect(isValidIsbn('978-0-134-68599-9')).toBe(false);
    expect(isValidIsbn('0-201-63361-5')).toBe(false);
    expect(isValidIsbn('1234567890123')).toBe(false);
    expect(isValidIsbn('abc-def')).toBe(false);
  });

  it('normalizes valid input fields on success', () => {
    const result = validateBookInput({
      title: '  Elements of Typographic Style  ',
      author: '  Robert Bringhurst ',
      genre: 'Art & Design',
      isbn: '9780134685991',
      copyCount: '3',
      publicationYear: '2004',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.normalized).toEqual({
      title: 'Elements of Typographic Style',
      author: 'Robert Bringhurst',
      genre: 'Art & Design',
      isbn: formatNormalizedIsbn('9780134685991'),
      totalCopies: 3,
      publicationYear: 2004,
    });
  });

  it('returns clear field-level errors for invalid title, author, genre, ISBN, copy count, and year', () => {
    const tooLateYear = getMaxPublicationYear() + 5;
    const result = validateBookInput({
      title: '1234',
      author: 'A',
      genre: '',
      isbn: '978-0-134-68599-0',
      copyCount: '0',
      publicationYear: String(tooLateYear),
    });

    expect(result.valid).toBe(false);
    expect(result.normalized).toBeUndefined();
    expect(result.errors.title).toMatch(/alphabetic/i);
    expect(result.errors.author).toMatch(/between 2 and 80/i);
    expect(result.errors.genre).toMatch(/genre/i);
    expect(result.errors.isbn).toMatch(/valid ISBN/i);
    expect(result.errors.copyCount).toMatch(/between 1 and 500/i);
    expect(result.errors.publicationYear).toMatch(/between 1450/i);
  });

  it('rejects fractional copy counts and publication years below 1450', () => {
    const result = validateBookInput({
      title: 'Clean Code',
      author: 'Robert Martin',
      genre: 'Computer Science',
      isbn: '978-0-134-68599-1',
      copyCount: '2.5',
      publicationYear: '1400',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.copyCount).toBeDefined();
    expect(result.errors.publicationYear).toBeDefined();
  });
});
