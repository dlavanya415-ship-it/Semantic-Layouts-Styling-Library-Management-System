export type BookAvailabilityFilter = 'all' | 'available' | 'checked-out';

export interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
  publicationYear: number;
  coverImage?: string;
  summary?: string;
  addedAt: string;
}

export interface BookFormInput {
  title: string;
  author: string;
  genre: string;
  isbn: string;
  copyCount: string | number;
  publicationYear: string | number;
}

export type ValidationField =
  | 'title'
  | 'author'
  | 'genre'
  | 'isbn'
  | 'copyCount'
  | 'publicationYear';

export type ValidationErrors = Partial<Record<ValidationField, string>>;

export interface NormalizedBookPayload {
  title: string;
  author: string;
  genre: string;
  isbn: string;
  totalCopies: number;
  publicationYear: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrors;
  normalized?: NormalizedBookPayload;
}

export type ErrorSeverity = 'error' | 'warning' | 'info';

export interface StructuredLogEntry {
  id: string;
  code: string;
  timestamp: string;
  context: string;
  message: string;
  cause: string;
  severity: ErrorSeverity;
}

export interface CatalogMetrics {
  totalTitles: number;
  totalVolumes: number;
  availableVolumes: number;
  activeLoans: number;
}
