import {INITIAL_BOOKS} from '../data/initialBooks';
import {StructuredErrorLogger} from './errorLogger';
import {cleanIsbn, validateBookInput} from './validation';
import type {
  Book,
  BookAvailabilityFilter,
  BookFormInput,
  CatalogMetrics,
  ValidationErrors,
} from '../types/library';

export const CATALOG_STORAGE_KEY = 'athenaeum_archive_catalog_v1';

export interface CatalogOperationResult {
  ok: boolean;
  books: Book[];
  book?: Book;
  errors?: ValidationErrors;
  message: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isValidStoredBook(item: unknown): item is Book {
  if (!item || typeof item !== 'object') {
    return false;
  }
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.author === 'string' &&
    typeof candidate.genre === 'string' &&
    typeof candidate.isbn === 'string' &&
    typeof candidate.totalCopies === 'number' &&
    Number.isFinite(candidate.totalCopies) &&
    candidate.totalCopies >= 1 &&
    typeof candidate.availableCopies === 'number' &&
    Number.isFinite(candidate.availableCopies) &&
    candidate.availableCopies >= 0 &&
    candidate.availableCopies <= candidate.totalCopies &&
    typeof candidate.publicationYear === 'number' &&
    Number.isFinite(candidate.publicationYear)
  );
}

export function loadCatalogFromStorage(
  storage: StorageLike | undefined,
  logger: StructuredErrorLogger,
): Book[] {
  if (!storage) {
    return INITIAL_BOOKS;
  }

  return logger.safeExecute<Book[]>(
    () => {
      const raw = storage.getItem(CATALOG_STORAGE_KEY);
      if (!raw) {
        return INITIAL_BOOKS;
      }

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        logger.log({
          code: 'ERR_STORAGE_SHAPE',
          context: 'catalogService.loadCatalogFromStorage',
          message: 'Stored catalog was empty or malformed; restored default holdings.',
          cause: 'Expected non-empty JSON array of books',
          severity: 'warning',
        });
        return INITIAL_BOOKS;
      }

      const validBooks = parsed.filter(isValidStoredBook);
      if (validBooks.length !== parsed.length) {
        logger.log({
          code: 'ERR_STORAGE_PARTIAL',
          context: 'catalogService.loadCatalogFromStorage',
          message: 'Skipped malformed catalog records while restoring local storage.',
          cause: `${parsed.length - validBooks.length} invalid record(s) ignored`,
          severity: 'warning',
        });
      }

      return validBooks.length > 0 ? validBooks : INITIAL_BOOKS;
    },
    INITIAL_BOOKS,
    {
      code: 'ERR_STORAGE_READ',
      context: 'catalogService.loadCatalogFromStorage',
      message: 'Failed to read or parse saved catalog; recovered with default holdings.',
      severity: 'error',
    },
  );
}

export function saveCatalogToStorage(
  books: Book[],
  storage: StorageLike | undefined,
  logger: StructuredErrorLogger,
): boolean {
  if (!storage) {
    return false;
  }

  return logger.safeExecute<boolean>(
    () => {
      storage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(books));
      return true;
    },
    false,
    {
      code: 'ERR_STORAGE_WRITE',
      context: 'catalogService.saveCatalogToStorage',
      message: 'Unable to persist catalog changes to local storage; operating in memory.',
      severity: 'warning',
    },
  );
}

export function addBookToCatalog(
  books: Book[],
  input: BookFormInput,
  logger: StructuredErrorLogger,
): CatalogOperationResult {
  try {
    const validation = validateBookInput(input);
    if (!validation.valid || !validation.normalized) {
      logger.log({
        code: 'ERR_VALIDATION_INPUT',
        context: 'catalogService.addBookToCatalog',
        message: 'Book acquisition rejected by client-side validation.',
        cause: Object.entries(validation.errors)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join(' | '),
        severity: 'warning',
      });
      return {
        ok: false,
        books,
        errors: validation.errors,
        message: 'Please correct the highlighted fields before adding this volume.',
      };
    }

    const normalizedIsbnClean = cleanIsbn(validation.normalized.isbn);
    const duplicate = books.find((item) => cleanIsbn(item.isbn) === normalizedIsbnClean);
    if (duplicate) {
      const msg = `ISBN ${validation.normalized.isbn} is already cataloged under "${duplicate.title}".`;
      logger.log({
        code: 'ERR_DUPLICATE_ISBN',
        context: 'catalogService.addBookToCatalog',
        message: msg,
        cause: `Duplicate ISBN collision with book ID ${duplicate.id}`,
        severity: 'warning',
      });
      return {
        ok: false,
        books,
        errors: {isbn: msg},
        message: msg,
      };
    }

    const newBook: Book = {
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: validation.normalized.title,
      author: validation.normalized.author,
      genre: validation.normalized.genre,
      isbn: validation.normalized.isbn,
      totalCopies: validation.normalized.totalCopies,
      availableCopies: validation.normalized.totalCopies,
      publicationYear: validation.normalized.publicationYear,
      summary: `Cataloged into ${validation.normalized.genre} with ${validation.normalized.totalCopies} circulating volume${validation.normalized.totalCopies > 1 ? 's' : ''}.`,
      addedAt: new Date().toISOString(),
    };

    return {
      ok: true,
      books: [newBook, ...books],
      book: newBook,
      message: `Added "${newBook.title}" (${newBook.totalCopies} cop${newBook.totalCopies === 1 ? 'y' : 'ies'}) to the catalog.`,
    };
  } catch (error) {
    logger.log({
      code: 'ERR_CATALOG_ADD',
      context: 'catalogService.addBookToCatalog',
      message: 'Unexpected error while adding book; catalog state preserved.',
      cause: error,
      severity: 'error',
    });
    return {
      ok: false,
      books,
      message: 'An unexpected error prevented adding the book. No changes were saved.',
    };
  }
}

export function checkoutBookCopy(
  books: Book[],
  bookId: string,
  logger: StructuredErrorLogger,
): CatalogOperationResult {
  try {
    const target = books.find((b) => b.id === bookId);
    if (!target) {
      logger.log({
        code: 'ERR_BOOK_NOT_FOUND',
        context: 'catalogService.checkoutBookCopy',
        message: `Cannot loan volume: record "${bookId}" was not found.`,
        cause: `Missing book ID: ${bookId}`,
        severity: 'error',
      });
      return {
        ok: false,
        books,
        message: 'The requested volume could not be found in the catalog.',
      };
    }

    if (target.availableCopies <= 0) {
      logger.log({
        code: 'ERR_LOAN_UNAVAILABLE',
        context: 'catalogService.checkoutBookCopy',
        message: `Cannot loan "${target.title}": all ${target.totalCopies} copies are checked out.`,
        cause: `availableCopies=0 for ISBN ${target.isbn}`,
        severity: 'warning',
      });
      return {
        ok: false,
        books,
        message: `All copies of "${target.title}" are currently on loan.`,
      };
    }

    const updatedBook: Book = {
      ...target,
      availableCopies: target.availableCopies - 1,
    };

    return {
      ok: true,
      books: books.map((b) => (b.id === bookId ? updatedBook : b)),
      book: updatedBook,
      message: `Checked out 1 copy of "${target.title}". ${updatedBook.availableCopies} remaining.`,
    };
  } catch (error) {
    logger.log({
      code: 'ERR_LOAN_OPERATION',
      context: 'catalogService.checkoutBookCopy',
      message: 'Unexpected error during loan checkout; catalog state preserved.',
      cause: error,
      severity: 'error',
    });
    return {
      ok: false,
      books,
      message: 'Loan operation failed safely without modifying catalog state.',
    };
  }
}

export function returnBookCopy(
  books: Book[],
  bookId: string,
  logger: StructuredErrorLogger,
): CatalogOperationResult {
  try {
    const target = books.find((b) => b.id === bookId);
    if (!target) {
      logger.log({
        code: 'ERR_BOOK_NOT_FOUND',
        context: 'catalogService.returnBookCopy',
        message: `Cannot return volume: record "${bookId}" was not found.`,
        cause: `Missing book ID: ${bookId}`,
        severity: 'error',
      });
      return {
        ok: false,
        books,
        message: 'The requested volume could not be found in the catalog.',
      };
    }

    if (target.availableCopies >= target.totalCopies) {
      logger.log({
        code: 'ERR_RETURN_OVERFLOW',
        context: 'catalogService.returnBookCopy',
        message: `Cannot return "${target.title}": all ${target.totalCopies} copies are already on shelf.`,
        cause: `availableCopies (${target.availableCopies}) >= totalCopies (${target.totalCopies})`,
        severity: 'warning',
      });
      return {
        ok: false,
        books,
        message: `All ${target.totalCopies} copies of "${target.title}" are already accounted for.`,
      };
    }

    const updatedBook: Book = {
      ...target,
      availableCopies: target.availableCopies + 1,
    };

    return {
      ok: true,
      books: books.map((b) => (b.id === bookId ? updatedBook : b)),
      book: updatedBook,
      message: `Returned 1 copy of "${target.title}". ${updatedBook.availableCopies} of ${updatedBook.totalCopies} available.`,
    };
  } catch (error) {
    logger.log({
      code: 'ERR_RETURN_OPERATION',
      context: 'catalogService.returnBookCopy',
      message: 'Unexpected error during return check-in; catalog state preserved.',
      cause: error,
      severity: 'error',
    });
    return {
      ok: false,
      books,
      message: 'Return operation failed safely without modifying catalog state.',
    };
  }
}

export function filterCatalog(
  books: Book[],
  filters: {
    query: string;
    genre: string;
    availability: BookAvailabilityFilter;
  },
): Book[] {
  const normalizedQuery = filters.query.trim().toLowerCase();
  const cleanQuery = normalizedQuery.replace(/[\s-]+/g, '');

  return books.filter((book) => {
    if (filters.genre !== 'all' && book.genre !== filters.genre) {
      return false;
    }

    if (filters.availability === 'available' && book.availableCopies <= 0) {
      return false;
    }
    if (filters.availability === 'checked-out' && book.availableCopies >= book.totalCopies) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = `${book.title} ${book.author} ${book.genre} ${book.publicationYear}`.toLowerCase();
    const cleanedBookIsbn = cleanIsbn(book.isbn).toLowerCase();
    return haystack.includes(normalizedQuery) || cleanedBookIsbn.includes(cleanQuery);
  });
}

export function computeCatalogMetrics(books: Book[]): CatalogMetrics {
  return books.reduce<CatalogMetrics>(
    (acc, book) => {
      const total = Math.max(0, book.totalCopies);
      const available = Math.min(total, Math.max(0, book.availableCopies));
      return {
        totalTitles: acc.totalTitles + 1,
        totalVolumes: acc.totalVolumes + total,
        availableVolumes: acc.availableVolumes + available,
        activeLoans: acc.activeLoans + (total - available),
      };
    },
    {totalTitles: 0, totalVolumes: 0, availableVolumes: 0, activeLoans: 0},
  );
}
