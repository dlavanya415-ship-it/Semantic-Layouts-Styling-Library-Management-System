import type {BookFormInput, ValidationErrors, ValidationResult} from '../types/library';

export const ALLOWED_GENRES = [
  'Architecture',
  'Natural History',
  'Computer Science',
  'History',
  'Literature',
  'Philosophy',
  'Art & Design',
  'Economics',
  'Mathematics',
  'Physics',
] as const;

export const MIN_PUBLICATION_YEAR = 1450;
export const MAX_COPIES_PER_TITLE = 500;

export function getMaxPublicationYear(): number {
  return new Date().getFullYear() + 1;
}

export function cleanIsbn(rawIsbn: string): string {
  return rawIsbn.replace(/[\s-]+/g, '').toUpperCase();
}

export function isValidIsbn10(cleaned: string): boolean {
  if (!/^\d{9}[\dX]$/.test(cleaned)) {
    return false;
  }
  let sum = 0;
  for (let i = 0; i < 10; i += 1) {
    const char = cleaned[i];
    const value = char === 'X' ? 10 : Number(char);
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

export function isValidIsbn13(cleaned: string): boolean {
  if (!/^\d{13}$/.test(cleaned)) {
    return false;
  }
  if (!cleaned.startsWith('978') && !cleaned.startsWith('979')) {
    return false;
  }
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const digit = Number(cleaned[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const expectedCheck = (10 - (sum % 10)) % 10;
  return Number(cleaned[12]) === expectedCheck;
}

export function isValidIsbn(rawIsbn: string): boolean {
  const cleaned = cleanIsbn(rawIsbn);
  return isValidIsbn10(cleaned) || isValidIsbn13(cleaned);
}

export function formatNormalizedIsbn(rawIsbn: string): string {
  const cleaned = cleanIsbn(rawIsbn);
  if (cleaned.length === 13) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 4)}-${cleaned.slice(4, 7)}-${cleaned.slice(7, 12)}-${cleaned.slice(12)}`;
  }
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 1)}-${cleaned.slice(1, 4)}-${cleaned.slice(4, 9)}-${cleaned.slice(9)}`;
  }
  return cleaned;
}

export function validateBookInput(input: BookFormInput): ValidationResult {
  const errors: ValidationErrors = {};

  const title = String(input.title ?? '').trim();
  const author = String(input.author ?? '').trim();
  const genre = String(input.genre ?? '').trim();
  const rawIsbn = String(input.isbn ?? '').trim();
  const rawCopies = String(input.copyCount ?? '').trim();
  const rawYear = String(input.publicationYear ?? '').trim();

  if (!title) {
    errors.title = 'Enter a book title.';
  } else if (title.length < 2 || title.length > 120) {
    errors.title = 'Title must be between 2 and 120 characters.';
  } else if (!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(title)) {
    errors.title = 'Title must include alphabetic characters.';
  }

  if (!author) {
    errors.author = 'Enter the primary author name.';
  } else if (author.length < 2 || author.length > 80) {
    errors.author = 'Author name must be between 2 and 80 characters.';
  } else if (!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(author)) {
    errors.author = 'Author name must include alphabetic characters.';
  }

  if (!genre) {
    errors.genre = 'Select or specify a catalog genre.';
  } else if (genre.length < 2 || genre.length > 40) {
    errors.genre = 'Genre must be between 2 and 40 characters.';
  }

  if (!rawIsbn) {
    errors.isbn = 'Enter a 10-digit or 13-digit ISBN.';
  } else if (!isValidIsbn(rawIsbn)) {
    errors.isbn = 'Enter a valid ISBN-10 or ISBN-13 with a valid check digit.';
  }

  const parsedCopies = Number(rawCopies);
  if (!rawCopies) {
    errors.copyCount = 'Enter the number of copies acquired.';
  } else if (!Number.isInteger(parsedCopies) || parsedCopies < 1 || parsedCopies > MAX_COPIES_PER_TITLE) {
    errors.copyCount = `Copy count must be a whole number between 1 and ${MAX_COPIES_PER_TITLE}.`;
  }

  const maxYear = getMaxPublicationYear();
  const parsedYear = Number(rawYear);
  if (!rawYear) {
    errors.publicationYear = 'Enter the publication year.';
  } else if (!Number.isInteger(parsedYear) || parsedYear < MIN_PUBLICATION_YEAR || parsedYear > maxYear) {
    errors.publicationYear = `Publication year must be an integer between ${MIN_PUBLICATION_YEAR} and ${maxYear}.`;
  }

  if (Object.keys(errors).length > 0) {
    return {
      valid: false,
      errors,
    };
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      title,
      author,
      genre,
      isbn: formatNormalizedIsbn(rawIsbn),
      totalCopies: parsedCopies,
      publicationYear: parsedYear,
    },
  };
}
