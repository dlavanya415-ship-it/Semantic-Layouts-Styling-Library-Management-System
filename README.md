# Athenaeum Archive — Library Management System

A responsive, fault-tolerant Library Management System built with semantic HTML5, CSS3 Grid and Flexbox architecture, fluid `clamp()` typography, strict client-side validation, structured non-crashing error logging, and automated Vitest unit and DOM tests.

---

## Design Notes

### 1. Semantic HTML5 Structure

The interface is organized around explicit HTML5 document landmarks so screen readers, keyboard navigation, and automated audits can traverse every region without relying on generic container markup:

- **`<header>`**: Houses the single-row top navigation bar with the brand wordmark, primary `<nav aria-label="Primary navigation">` links, and the primary `"Add Volume"` action button.
- **`<main>`**: Contains four distinct `<section>` regions, each labeled via `aria-labelledby`:
  1. `#overview` — Split hero showcase and live collection metrics strip.
  2. `#catalog` — Search/filter toolbar and catalog card grid.
  3. `#acquire` — Six-field acquisition form (`<form aria-label="Add new book to catalog">`).
  4. `#diagnostics` — Structured error log table and fault-recovery controls.
- **`<article>`**: Every book holding in the catalog renders as a self-contained `<article>` containing its cover plate, classification metadata, title, author, summary, availability status, and circulation actions.
- **`<footer>`**: Institutional summary, section links, and reading room schedule.

### 2. Flexbox vs. CSS Grid Layout Choices

Layout primitives in `src/index.css` follow a strict separation between one-dimensional and two-dimensional responsibilities:

- **CSS Flexbox (1D Distribution & Alignment)**:
  - `.site-header-bar`: Distributes the 3-zone header (wordmark, navigation links, primary CTA) along a single horizontal axis with `justify-content: space-between` and `gap: 2rem`.
  - `.nav-link-list`: Keeps top-level navigation items aligned on a single baseline without wrapping.
  - `.action-toolbar`: Wraps the search input, genre selector, availability segmented controls, and diagnostic actions cleanly across viewports.
  - `.card-action-bar`: Balances equal-width `Loan Copy` and `Return Copy` buttons inside each book card.
- **CSS Grid (2D Structural Regions)**:
  - `.hero-grid`: Asymmetric two-column split (`1.15fr` editorial intro / `0.85fr` reading room photograph) at `>= 1024px`, collapsing cleanly to a single stacked column on smaller screens with `align-items: stretch`.
  - `.metrics-grid`: Auto-fitting 4-column summary strip (`repeat(auto-fit, minmax(210px, 1fr))`) for cataloged titles, total volumes, available copies, and active loans.
  - `.acquisition-form-grid`: Responsive 1 → 2 → 3 column form matrix so all six bibliographic inputs align cleanly along both rows and columns.
  - `.catalog-grid`: Responsive multi-column card grid (`repeat(auto-fill, minmax(290px, 1fr))`) ensuring uniform card tracks regardless of catalog size.
  - `.footer-grid`: Three-column institutional footer (`1.5fr 1fr 1fr` on tablet/desktop).

### 3. Typographic Hierarchy & Fluid Scale

The typography system pairs a high-contrast editorial serif with a legible sans-serif and a monospace technical face (`2+1` discipline):

- **Display & Book Titles (`Playfair Display`)**: Used for `h1`–`h3` headings and card titles to establish curatorial authority.
- **Body & Controls (`Plus Jakarta Sans`)**: Used for prose, form labels, navigation, and buttons for crisp UI scannability.
- **Identifiers & Metrics (`JetBrains Mono`)**: Applied strictly to ISBNs, publication years, error codes, ISO timestamps, and `tabular-nums` counters so numeric columns align vertically without jitter.
- **Fluid `clamp()` Scale & Line Measure**:
  - `--text-hero: clamp(2.15rem, 4vw, 3.55rem)` with `text-wrap: balance` to prevent orphan headline words.
  - `--text-section: clamp(1.5rem, 2.4vw, 2.15rem)`
  - `--text-card-title: clamp(1.125rem, 1.35vw, 1.325rem)`
  - `--text-body: clamp(0.9375rem, 1vw, 1.05rem)`
  - `.prose-measure { max-width: 66ch; }` constrains descriptive paragraphs to an optimal 65–75 character reading measure.

### 4. Error-Handling & Structured Logging Architecture

All runtime boundaries are designed to fail gracefully without crashing the React tree or corrupting catalog state:

- **`StructuredErrorLogger` (`src/lib/errorLogger.ts`)**: Maintains an immutable-snapshot log store recording `{ id, code, timestamp, context, message, cause, severity }`. `normalizeErrorCause()` safely extracts messages from `Error` instances, strings, or arbitrary thrown objects without throwing.
- **`safeExecute()` Guard**: Wraps storage reads/writes (`loadCatalogFromStorage`, `saveCatalogToStorage`) and recovery checks in `try/catch` blocks, returning a safe fallback (`INITIAL_BOOKS` or `false`) while recording `ERR_STORAGE_READ`, `ERR_STORAGE_PARTIAL`, or `ERR_STORAGE_WRITE`.
- **Defensive Domain Operations (`src/lib/catalogService.ts`)**: `addBookToCatalog`, `checkoutBookCopy`, and `returnBookCopy` guard against missing records (`ERR_BOOK_NOT_FOUND`), duplicate ISBNs (`ERR_DUPLICATE_ISBN`), zero-stock loans (`ERR_LOAN_UNAVAILABLE`), and return overflows (`ERR_RETURN_OVERFLOW`) without mutating existing arrays.
- **`AppErrorBoundary` (`src/components/AppErrorBoundary.tsx`)**: Catches unexpected React render exceptions, logs `ERR_BOUNDARY_RENDER`, and provides a one-click `"Restore View"` recovery state.
- **Log Viewer (`src/components/ErrorLogViewer.tsx`)**: Displays recorded events in tabular monospace format with `"Test Error Recovery"` and `"Clear Log"` actions.

### 5. Client-Side Input Validation

`validateBookInput` (`src/lib/validation.ts`) enforces all rules prior to mutating state:

- **Title**: Required, 2–120 characters, must include alphabetic characters.
- **Author**: Required, 2–80 characters, must include alphabetic characters.
- **Genre**: Required selection (2–40 characters).
- **ISBN**: Supports both ISBN-10 (mod-11 check digit including `X`) and ISBN-13 (`978`/`979` prefix with mod-10 check digit), plus duplicate detection against existing holdings.
- **Copy Count**: Whole integer between `1` and `500`.
- **Publication Year**: Whole integer between `1450` and `currentYear + 1`.

---

## Local Setup & Commands

### Prerequisites

- Node.js 20+ and npm

### Installation

```bash
npm install
```

### Development Server

```bash
npm run dev
```

### Automated Tests (Vitest)

```bash
# Run the full unit and DOM test suite once
npm test

# Run tests in watch mode
npm run test:watch
```

### Type-Check & Production Build

```bash
npm run lint
npm run build
```
