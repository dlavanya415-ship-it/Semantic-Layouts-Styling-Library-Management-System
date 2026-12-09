import {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUpRight,
  BookCheck,
  CheckCircle2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {AddBookForm} from './components/AddBookForm';
import {AppErrorBoundary} from './components/AppErrorBoundary';
import {BookCoverPlate} from './components/BookCoverPlate';
import {ErrorLogViewer} from './components/ErrorLogViewer';
import {
  addBookToCatalog,
  checkoutBookCopy,
  computeCatalogMetrics,
  filterCatalog,
  loadCatalogFromStorage,
  returnBookCopy,
  saveCatalogToStorage,
} from './lib/catalogService';
import {errorLogger} from './lib/errorLogger';
import type {
  Book,
  BookAvailabilityFilter,
  BookFormInput,
  StructuredLogEntry,
} from './types/library';

function getBrowserStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch (error) {
    errorLogger.log({
      code: 'ERR_STORAGE_ACCESS',
      context: 'App.getBrowserStorage',
      message: 'Browser local storage is unavailable; running with in-memory catalog.',
      cause: error,
      severity: 'warning',
    });
    return undefined;
  }
}

function LibraryWorkspace() {
  const [books, setBooks] = useState<Book[]>(() =>
    loadCatalogFromStorage(getBrowserStorage(), errorLogger),
  );
  const [logEntries, setLogEntries] = useState<StructuredLogEntry[]>(() =>
    errorLogger.getEntries(),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<BookAvailabilityFilter>('all');
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [circulationNotice, setCirculationNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsubscribe = errorLogger.subscribe((entries) => {
      setLogEntries(entries);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    saveCatalogToStorage(books, getBrowserStorage(), errorLogger);
  }, [books]);

  const metrics = useMemo(() => computeCatalogMetrics(books), [books]);

  const availableGenres = useMemo(() => {
    const unique = Array.from(new Set(books.map((book) => book.genre)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [books]);

  const filteredBooks = useMemo(
    () =>
      filterCatalog(books, {
        query: searchQuery,
        genre: selectedGenre,
        availability: availabilityFilter,
      }),
    [books, searchQuery, selectedGenre, availabilityFilter],
  );

  const handleJumpToAcquire = () => {
    const section = document.getElementById('acquire');
    if (section && typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({behavior: 'smooth'});
    }
    titleInputRef.current?.focus();
  };

  const handleAddBook = (input: BookFormInput) => {
    const result = addBookToCatalog(books, input, errorLogger);
    if (result.ok) {
      setBooks(result.books);
      setCirculationNotice({type: 'success', text: result.message});
    }
    return result;
  };

  const handleLoanBook = (bookId: string) => {
    const result = checkoutBookCopy(books, bookId, errorLogger);
    if (result.ok) {
      setBooks(result.books);
      setCirculationNotice({type: 'success', text: result.message});
    } else {
      setCirculationNotice({type: 'error', text: result.message});
    }
  };

  const handleReturnBook = (bookId: string) => {
    const result = returnBookCopy(books, bookId, errorLogger);
    if (result.ok) {
      setBooks(result.books);
      setCirculationNotice({type: 'success', text: result.message});
    } else {
      setCirculationNotice({type: 'error', text: result.message});
    }
  };

  const handleSimulateRecovery = () => {
    const recovered = errorLogger.safeExecute(
      () => {
        const corruptedPayload = '{ invalid-json: true ';
        return JSON.parse(corruptedPayload) as Book[];
      },
      books,
      {
        code: 'ERR_RECOVERY_PARSE_TEST',
        context: 'LibraryWorkspace.handleSimulateRecovery',
        message: 'Recovered safely from malformed JSON payload while keeping current catalog intact.',
        severity: 'warning',
      },
    );
    setBooks(recovered);
    setCirculationNotice({
      type: 'success',
      text: 'Fault recovery check completed without crashing; structured record added to log.',
    });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedGenre('all');
    setAvailabilityFilter('all');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1A1917]">
      <header className="border-b border-[#E2DDD3] bg-[#FAF8F4]/95">
        <div className="site-header-bar mx-auto max-w-[1280px] px-6 py-4">
          <a
            href="#overview"
            className="font-display text-xl font-bold tracking-tight text-[#1A1917] whitespace-nowrap shrink-0"
          >
            Athenaeum Archive
          </a>

          <nav aria-label="Primary navigation" className="nav-link-list hidden md:flex text-sm font-medium text-[#57534E]">
            <a href="#overview" className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#catalog" className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Catalog
            </a>
            <a href="#acquire" className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Acquire
            </a>
            <a href="#diagnostics" className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Error Log
            </a>
          </nav>

          <button
            type="button"
            onClick={handleJumpToAcquire}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554] whitespace-nowrap shrink-0"
          >
            <span>Add Volume</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-6 py-10 md:py-14">
        <section id="overview" aria-labelledby="hero-heading">
          <div className="hero-grid">
            <div className="flex flex-col justify-between py-2">
              <div>
                <p className="type-meta font-medium tracking-wide text-[#57534E]">
                  Civic Reading Room · Open Stacks &amp; Reference Holdings
                </p>
                <h1 id="hero-heading" className="type-hero mt-4 text-[#1A1917]">
                  Curated circulation for public scholarship and enduring print.
                </h1>
                <p className="prose-measure type-body mt-5 text-[#57534E]">
                  Browse verified holdings, manage active loans and returns, and register new volumes with strict ISBN check-digit verification and fault-tolerant error logging.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#catalog"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] whitespace-nowrap shrink-0"
                >
                  <span>Browse Catalog</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#acquire"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#D6D0C4] bg-white px-5 py-2.5 text-sm font-medium text-[#1A1917] transition-colors hover:bg-[#F2EFE9] whitespace-nowrap shrink-0"
                >
                  <span>Register Acquisition</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#E2DDD3] bg-[#F2EFE9]">
              {!heroImageFailed ? (
                <img
                  src="/src/assets/images/hero_reading_room_1796804422989.jpg"
                  alt="Sunlit civic library reading room with oak bookshelves and open hardcover volumes on a long timber reading table"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageFailed(true)}
                  className="h-full min-h-[280px] w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col justify-end p-8 text-[#1A1917]">
                  <p className="font-display text-2xl font-semibold">Main Reading Room</p>
                  <p className="mt-2 text-sm text-[#57534E]">
                    Archival monographs, reference atlases, and open-stack circulation.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div
            className="metrics-grid mt-10"
            role="region"
            aria-label="Collection summary metrics"
          >
            <div className="rounded-lg border border-[#E2DDD3] bg-white p-5">
              <p className="type-meta font-medium text-[#57534E]">Cataloged Titles</p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-[#1A1917]">
                {metrics.totalTitles}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2DDD3] bg-white p-5">
              <p className="type-meta font-medium text-[#57534E]">Total Volumes</p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-[#1A1917]">
                {metrics.totalVolumes}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2DDD3] bg-white p-5">
              <p className="type-meta font-medium text-[#57534E]">Available on Shelf</p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-[#15803D]">
                {metrics.availableVolumes}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2DDD3] bg-white p-5">
              <p className="type-meta font-medium text-[#57534E]">Active Loans</p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-[#1E3A8A]">
                {metrics.activeLoans}
              </p>
            </div>
          </div>
        </section>

        <section
          id="catalog"
          aria-labelledby="catalog-heading"
          className="mt-16 border-t border-[#E2DDD3] pt-12"
        >
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="catalog-heading" className="type-section text-[#1A1917]">
                Holdings Catalog
              </h2>
              <p className="prose-measure type-body mt-2 text-[#57534E]">
                Filter by subject classification, availability, or search directly across titles, authors, and ISBN identifiers.
              </p>
            </div>
            <p className="font-mono text-xs tabular-nums text-[#57534E]">
              Showing {filteredBooks.length} of {books.length} titles
            </p>
          </div>

          {circulationNotice && (
            <div
              role="status"
              className={`mt-6 flex items-center justify-between gap-4 rounded-md border px-4 py-3 text-sm ${
                circulationNotice.type === 'error'
                  ? 'border-red-200 bg-red-50/70 text-[#B91C1C]'
                  : 'border-emerald-200 bg-emerald-50/70 text-[#15803D]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {circulationNotice.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{circulationNotice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setCirculationNotice(null)}
                aria-label="Dismiss status message"
                className="rounded p-1 text-current hover:bg-black/5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="action-toolbar mt-6 rounded-lg border border-[#E2DDD3] bg-white p-4">
            <div className="flex flex-1 flex-wrap items-center gap-3 min-w-[240px]">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#57534E]"
                  aria-hidden="true"
                />
                <label htmlFor="catalog-search" className="sr-only">
                  Search catalog by title, author, or ISBN
                </label>
                <input
                  id="catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, author, or ISBN..."
                  className="min-h-[40px] w-full rounded-md border border-[#D6D0C4] bg-[#FAF8F4] py-2 pr-3 pl-9 text-sm text-[#1A1917] placeholder:text-[#78716C] focus:border-[#1E3A8A]"
                />
              </div>

              <div className="min-w-[170px]">
                <label htmlFor="catalog-genre-filter" className="sr-only">
                  Filter by genre
                </label>
                <select
                  id="catalog-genre-filter"
                  value={selectedGenre}
                  onChange={(e) => setSelectedGenre(e.target.value)}
                  className="min-h-[40px] w-full rounded-md border border-[#D6D0C4] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1917] focus:border-[#1E3A8A]"
                >
                  <option value="all">All Genres</option>
                  {availableGenres.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              role="group"
              aria-label="Filter holdings by availability"
              className="flex flex-wrap items-center gap-1 rounded-md border border-[#E2DDD3] bg-[#FAF8F4] p-1"
            >
              {(
                [
                  {id: 'all', label: 'All Holdings'},
                  {id: 'available', label: 'Available'},
                  {id: 'checked-out', label: 'On Loan'},
                ] as const
              ).map((tab) => {
                const isActive = availabilityFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setAvailabilityFilter(tab.id)}
                    className={`min-h-[34px] rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#1E3A8A] text-white'
                        : 'text-[#57534E] hover:bg-white hover:text-[#1A1917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredBooks.length === 0 ? (
            <div className="mt-6 rounded-lg border border-[#E2DDD3] bg-white px-6 py-12 text-center">
              <h3 className="type-card text-[#1A1917]">No matching volumes found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#57534E]">
                No catalog holdings match your current search or availability filter.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D6D0C4] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1A1917] transition-colors hover:bg-[#F2EFE9]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Clear Filters</span>
              </button>
            </div>
          ) : (
            <div className="catalog-grid mt-6">
              {filteredBooks.map((book) => {
                const isAvailable = book.availableCopies > 0;
                const allOnShelf = book.availableCopies >= book.totalCopies;

                return (
                  <article
                    key={book.id}
                    className="group flex flex-col justify-between rounded-lg border border-[#E2DDD3] bg-white p-5 transition-colors hover:border-[#C7BFAF]"
                  >
                    <div>
                      <BookCoverPlate book={book} />

                      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E]">
                        <span>{book.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{book.publicationYear}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{book.isbn}</span>
                      </div>

                      <h3 className="type-card mt-2 text-[#1A1917]">{book.title}</h3>
                      <p className="mt-1 text-sm font-medium text-[#57534E]">{book.author}</p>

                      {book.summary && (
                        <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
                          {book.summary}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 border-t border-[#E2DDD3] pt-4">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        {isAvailable ? (
                          <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="tabular-nums">
                              Available: {book.availableCopies} of {book.totalCopies} copies
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="tabular-nums">
                              All {book.totalCopies} copies on loan
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="card-action-bar mt-3">
                        <button
                          type="button"
                          onClick={() => handleLoanBook(book.id)}
                          disabled={!isAvailable}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#1E3A8A] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172554] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#475569] whitespace-nowrap"
                        >
                          <BookCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Loan Copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReturnBook(book.id)}
                          disabled={allOnShelf}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-md border border-[#D6D0C4] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1A1917] transition-colors hover:bg-[#F2EFE9] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Return Copy</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section
          id="acquire"
          aria-labelledby="acquire-heading"
          className="mt-16 border-t border-[#E2DDD3] pt-12"
        >
          <div className="mb-6">
            <h2 id="acquire-heading" className="type-section text-[#1A1917]">
              Register New Acquisition
            </h2>
            <p className="prose-measure type-body mt-2 text-[#57534E]">
              Enter bibliographic details below. Every submission validates title, author, genre, ISBN check digits, copy quantity, and publication year prior to updating the catalog.
            </p>
          </div>

          <AddBookForm titleInputRef={titleInputRef} onAddBook={handleAddBook} />
        </section>

        <section
          id="diagnostics"
          aria-labelledby="diagnostics-heading"
          className="mt-16 border-t border-[#E2DDD3] pt-12"
        >
          <div className="mb-6">
            <h2 id="diagnostics-heading" className="type-section text-[#1A1917]">
              Fault Recovery &amp; Event Log
            </h2>
            <p className="prose-measure type-body mt-2 text-[#57534E]">
              Defensive storage guards and validation boundaries record structured diagnostics here so transient failures never interrupt reading room operations.
            </p>
          </div>

          <ErrorLogViewer
            entries={logEntries}
            onClear={() => errorLogger.clear()}
            onSimulateRecovery={handleSimulateRecovery}
          />
        </section>
      </main>

      <footer className="mt-16 border-t border-[#E2DDD3] bg-[#F2EFE9]">
        <div className="footer-grid mx-auto max-w-[1280px] px-6 py-10">
          <div>
            <p className="font-display text-lg font-bold text-[#1A1917]">Athenaeum Archive</p>
            <p className="prose-measure mt-2 text-sm text-[#57534E]">
              Semantic library circulation interface built with HTML5 landmarks, Flexbox toolbars, CSS Grid regions, fluid typography, and non-crashing diagnostics.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wide text-[#1A1917] uppercase">
              Sections
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#57534E]">
              <li>
                <a href="#overview" className="hover:text-[#1A1917] hover:underline">
                  Overview &amp; Metrics
                </a>
              </li>
              <li>
                <a href="#catalog" className="hover:text-[#1A1917] hover:underline">
                  Holdings Catalog
                </a>
              </li>
              <li>
                <a href="#acquire" className="hover:text-[#1A1917] hover:underline">
                  Acquisition Form
                </a>
              </li>
              <li>
                <a href="#diagnostics" className="hover:text-[#1A1917] hover:underline">
                  Structured Error Log
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wide text-[#1A1917] uppercase">
              Reading Room Hours
            </p>
            <p className="mt-3 text-sm text-[#57534E]">
              Monday – Saturday, 09:00 – 19:00
            </p>
            <p className="mt-1 font-mono text-xs text-[#57534E]">
              Catalog Schema v1 · Local Persistence
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <LibraryWorkspace />
    </AppErrorBoundary>
  );
}
