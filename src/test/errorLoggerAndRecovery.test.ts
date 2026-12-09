import {beforeEach, describe, expect, it} from 'vitest';
import {INITIAL_BOOKS} from '../data/initialBooks';
import {
  CATALOG_STORAGE_KEY,
  checkoutBookCopy,
  loadCatalogFromStorage,
  returnBookCopy,
  saveCatalogToStorage,
  type StorageLike,
} from '../lib/catalogService';
import {StructuredErrorLogger} from '../lib/errorLogger';

describe('Structured Error Logger and Non-Crashing Recovery', () => {
  let logger: StructuredErrorLogger;

  beforeEach(() => {
    logger = new StructuredErrorLogger();
  });

  it('records error code, ISO timestamp, context, message, and cause', () => {
    const entry = logger.log({
      code: 'ERR_TEST_SAMPLE',
      context: 'test.suite',
      message: 'Sample failure recorded safely.',
      cause: new Error('Disk read timeout'),
      severity: 'error',
    });

    expect(entry.code).toBe('ERR_TEST_SAMPLE');
    expect(entry.context).toBe('test.suite');
    expect(entry.cause).toContain('Disk read timeout');
    expect(Number.isNaN(Date.parse(entry.timestamp))).toBe(false);
    expect(logger.getEntries()).toHaveLength(1);
  });

  it('recovers without crashing via safeExecute and clears logs on request', () => {
    const fallback = {ok: false};
    const result = logger.safeExecute(
      () => {
        throw new TypeError('Unexpected undefined property');
      },
      fallback,
      {
        code: 'ERR_SAFE_EXEC',
        context: 'safeExecute.test',
        message: 'Recovered using fallback value.',
      },
    );

    expect(result).toBe(fallback);
    expect(logger.getEntries()).toHaveLength(1);
    expect(logger.getEntries()[0].code).toBe('ERR_SAFE_EXEC');

    logger.clear();
    expect(logger.getEntries()).toHaveLength(0);
  });

  it('recovers gracefully when localStorage contains malformed JSON or throws on read/write', () => {
    const corruptStorage: StorageLike = {
      getItem: () => '{bad-json',
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    const recoveredBooks = loadCatalogFromStorage(corruptStorage, logger);
    expect(recoveredBooks).toEqual(INITIAL_BOOKS);
    expect(logger.getEntries()[0].code).toBe('ERR_STORAGE_READ');

    const saved = saveCatalogToStorage(INITIAL_BOOKS, corruptStorage, logger);
    expect(saved).toBe(false);
    expect(logger.getEntries()[0].code).toBe('ERR_STORAGE_WRITE');
  });

  it('skips invalid stored book objects while preserving valid ones', () => {
    const partialStorage: StorageLike = {
      getItem: (key) =>
        key === CATALOG_STORAGE_KEY
          ? JSON.stringify([INITIAL_BOOKS[0], {broken: true}])
          : null,
      setItem: () => undefined,
    };

    const books = loadCatalogFromStorage(partialStorage, logger);
    expect(books).toHaveLength(1);
    expect(books[0].id).toBe(INITIAL_BOOKS[0].id);
    expect(logger.getEntries()[0].code).toBe('ERR_STORAGE_PARTIAL');
  });

  it('logs defensive boundary errors on unavailable loans or overflow returns without mutating state', () => {
    const unavailableBook = INITIAL_BOOKS.find((b) => b.availableCopies === 0)!;
    const loanAttempt = checkoutBookCopy(INITIAL_BOOKS, unavailableBook.id, logger);
    expect(loanAttempt.ok).toBe(false);
    expect(loanAttempt.books).toBe(INITIAL_BOOKS);
    expect(logger.getEntries()[0].code).toBe('ERR_LOAN_UNAVAILABLE');

    const fullShelfBook = INITIAL_BOOKS.find((b) => b.availableCopies === b.totalCopies)!;
    const returnAttempt = returnBookCopy(INITIAL_BOOKS, fullShelfBook.id, logger);
    expect(returnAttempt.ok).toBe(false);
    expect(returnAttempt.books).toBe(INITIAL_BOOKS);
    expect(logger.getEntries()[0].code).toBe('ERR_RETURN_OVERFLOW');
  });
});
