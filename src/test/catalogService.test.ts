import {beforeEach, describe, expect, it} from 'vitest';
import {INITIAL_BOOKS} from '../data/initialBooks';
import {
  addBookToCatalog,
  checkoutBookCopy,
  computeCatalogMetrics,
  filterCatalog,
  returnBookCopy,
} from '../lib/catalogService';
import {StructuredErrorLogger} from '../lib/errorLogger';

describe('Catalog Service Operations, Filtering, and Metrics', () => {
  let logger: StructuredErrorLogger;

  beforeEach(() => {
    logger = new StructuredErrorLogger();
  });

  it('adds a valid book and rejects duplicate ISBNs without crashing', () => {
    const addResult = addBookToCatalog(
      INITIAL_BOOKS,
      {
        title: 'Effective Software Systems',
        author: 'Joshua Bloch',
        genre: 'Computer Science',
        isbn: '978-0-134-68599-1',
        copyCount: '3',
        publicationYear: '2018',
      },
      logger,
    );

    expect(addResult.ok).toBe(true);
    expect(addResult.books).toHaveLength(INITIAL_BOOKS.length + 1);
    expect(addResult.book?.availableCopies).toBe(3);

    const dupResult = addBookToCatalog(
      addResult.books,
      {
        title: 'Duplicate Edition',
        author: 'Joshua Bloch',
        genre: 'Computer Science',
        isbn: '9780134685991',
        copyCount: '1',
        publicationYear: '2019',
      },
      logger,
    );

    expect(dupResult.ok).toBe(false);
    expect(dupResult.books).toHaveLength(addResult.books.length);
    expect(logger.getEntries()[0].code).toBe('ERR_DUPLICATE_ISBN');
  });

  it('updates available copies cleanly during loan and return operations', () => {
    const target = INITIAL_BOOKS[0];
    const afterLoan = checkoutBookCopy(INITIAL_BOOKS, target.id, logger);
    expect(afterLoan.ok).toBe(true);
    expect(afterLoan.book?.availableCopies).toBe(target.availableCopies - 1);

    const afterReturn = returnBookCopy(afterLoan.books, target.id, logger);
    expect(afterReturn.ok).toBe(true);
    expect(afterReturn.book?.availableCopies).toBe(target.availableCopies);
  });

  it('filters catalog by query, ISBN without hyphens, genre, and availability', () => {
    const byAuthor = filterCatalog(INITIAL_BOOKS, {
      query: 'takahashi',
      genre: 'all',
      availability: 'all',
    });
    expect(byAuthor).toHaveLength(1);
    expect(byAuthor[0].id).toBe('bk-botanical-pacific');

    const byIsbn = filterCatalog(INITIAL_BOOKS, {
      query: '9780262045117',
      genre: 'all',
      availability: 'all',
    });
    expect(byIsbn).toHaveLength(1);
    expect(byIsbn[0].id).toBe('bk-algorithmic-type');

    const checkedOutOnly = filterCatalog(INITIAL_BOOKS, {
      query: '',
      genre: 'all',
      availability: 'checked-out',
    });
    expect(checkedOutOnly.every((b) => b.availableCopies < b.totalCopies)).toBe(true);
  });

  it('computes accurate collection metrics', () => {
    const metrics = computeCatalogMetrics(INITIAL_BOOKS);
    expect(metrics.totalTitles).toBe(INITIAL_BOOKS.length);
    expect(metrics.totalVolumes).toBe(21);
    expect(metrics.availableVolumes).toBe(15);
    expect(metrics.activeLoans).toBe(6);
  });
});
