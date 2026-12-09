import {useState, type FormEvent, type RefObject} from 'react';
import {AlertCircle, CheckCircle2, Plus, RotateCcw} from 'lucide-react';
import {ALLOWED_GENRES, getMaxPublicationYear, MIN_PUBLICATION_YEAR} from '../lib/validation';
import type {BookFormInput, ValidationErrors} from '../types/library';

interface AddBookFormProps {
  titleInputRef?: RefObject<HTMLInputElement | null>;
  onAddBook: (input: BookFormInput) => {
    ok: boolean;
    errors?: ValidationErrors;
    message: string;
  };
}

const INITIAL_FORM_STATE: BookFormInput = {
  title: '',
  author: '',
  genre: ALLOWED_GENRES[0],
  isbn: '',
  copyCount: '1',
  publicationYear: String(new Date().getFullYear()),
};

export function AddBookForm({titleInputRef, onAddBook}: AddBookFormProps) {
  const [formState, setFormState] = useState<BookFormInput>(INITIAL_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);

  const handleFieldChange = (field: keyof BookFormInput, value: string) => {
    setFormState((prev) => ({...prev, [field]: value}));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = {...prev};
        delete next[field];
        return next;
      });
    }
  };

  const handleReset = () => {
    setFormState(INITIAL_FORM_STATE);
    setFieldErrors({});
    setFeedback(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAddBook(formState);
    if (!result.ok) {
      setFieldErrors(result.errors ?? {});
      setFeedback({type: 'error', text: result.message});
      return;
    }

    setFieldErrors({});
    setFormState(INITIAL_FORM_STATE);
    setFeedback({type: 'success', text: result.message});
  };

  const maxYear = getMaxPublicationYear();

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Add new book to catalog"
      className="rounded-lg border border-[#E2DDD3] bg-white p-6 md:p-8"
    >
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mb-6 flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50/70 text-[#B91C1C]'
              : 'border-emerald-200 bg-emerald-50/70 text-[#15803D]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="acquisition-form-grid">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="book-title" className="text-sm font-medium text-[#1A1917]">
            Book Title
          </label>
          <input
            ref={titleInputRef}
            id="book-title"
            name="title"
            type="text"
            value={formState.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            placeholder="e.g., Principles of Book Architecture"
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? 'error-book-title' : undefined}
            className={`min-h-[42px] rounded-md border bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1917] transition-colors placeholder:text-[#78716C] ${
              fieldErrors.title ? 'border-[#B91C1C]' : 'border-[#D6D0C4] focus:border-[#1E3A8A]'
            }`}
          />
          {fieldErrors.title && (
            <p id="error-book-title" className="text-xs font-medium text-[#B91C1C]">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="book-author" className="text-sm font-medium text-[#1A1917]">
            Author
          </label>
          <input
            id="book-author"
            name="author"
            type="text"
            value={formState.author}
            onChange={(e) => handleFieldChange('author', e.target.value)}
            placeholder="e.g., Jan Tschichold"
            aria-invalid={Boolean(fieldErrors.author)}
            aria-describedby={fieldErrors.author ? 'error-book-author' : undefined}
            className={`min-h-[42px] rounded-md border bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1917] transition-colors placeholder:text-[#78716C] ${
              fieldErrors.author ? 'border-[#B91C1C]' : 'border-[#D6D0C4] focus:border-[#1E3A8A]'
            }`}
          />
          {fieldErrors.author && (
            <p id="error-book-author" className="text-xs font-medium text-[#B91C1C]">
              {fieldErrors.author}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="book-genre" className="text-sm font-medium text-[#1A1917]">
            Genre
          </label>
          <select
            id="book-genre"
            name="genre"
            value={formState.genre}
            onChange={(e) => handleFieldChange('genre', e.target.value)}
            aria-invalid={Boolean(fieldErrors.genre)}
            aria-describedby={fieldErrors.genre ? 'error-book-genre' : undefined}
            className={`min-h-[42px] rounded-md border bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1917] transition-colors ${
              fieldErrors.genre ? 'border-[#B91C1C]' : 'border-[#D6D0C4] focus:border-[#1E3A8A]'
            }`}
          >
            {ALLOWED_GENRES.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
          {fieldErrors.genre && (
            <p id="error-book-genre" className="text-xs font-medium text-[#B91C1C]">
              {fieldErrors.genre}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="book-isbn" className="text-sm font-medium text-[#1A1917]">
            ISBN (10 or 13 digits)
          </label>
          <input
            id="book-isbn"
            name="isbn"
            type="text"
            value={formState.isbn}
            onChange={(e) => handleFieldChange('isbn', e.target.value)}
            placeholder="978-0-134-68599-1"
            aria-invalid={Boolean(fieldErrors.isbn)}
            aria-describedby={fieldErrors.isbn ? 'error-book-isbn' : 'hint-book-isbn'}
            className={`min-h-[42px] rounded-md border bg-[#FAF8F4] px-3 py-2 font-mono text-sm text-[#1A1917] transition-colors placeholder:text-[#78716C] ${
              fieldErrors.isbn ? 'border-[#B91C1C]' : 'border-[#D6D0C4] focus:border-[#1E3A8A]'
            }`}
          />
          {fieldErrors.isbn ? (
            <p id="error-book-isbn" className="text-xs font-medium text-[#B91C1C]">
              {fieldErrors.isbn}
            </p>
          ) : (
            <p id="hint-book-isbn" className="text-xs text-[#57534E]">
              Check-digit verified for ISBN-10 and ISBN-13.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="book-copies" className="text-sm font-medium text-[#1A1917]">
            Copy Count
          </label>
          <input
            id="book-copies"
            name="copyCount"
            type="number"
            min={1}
            max={500}
            step={1}
            value={formState.copyCount}
            onChange={(e) => handleFieldChange('copyCount', e.target.value)}
            aria-invalid={Boolean(fieldErrors.copyCount)}
            aria-describedby={fieldErrors.copyCount ? 'error-book-copies' : undefined}
            className={`min-h-[42px] rounded-md border bg-[#FAF8F4] px-3 py-2 font-mono text-sm tabular-nums text-[#1A1917] transition-colors ${
              fieldErrors.copyCount
                ? 'border-[#B91C1C]'
                : 'border-[#D6D0C4] focus:border-[#1E3A8A]'
            }`}
          />
          {fieldErrors.copyCount && (
            <p id="error-book-copies" className="text-xs font-medium text-[#B91C1C]">
              {fieldErrors.copyCount}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="book-year" className="text-sm font-medium text-[#1A1917]">
            Publication Year
          </label>
          <input
            id="book-year"
            name="publicationYear"
            type="number"
            min={MIN_PUBLICATION_YEAR}
            max={maxYear}
            step={1}
            value={formState.publicationYear}
            onChange={(e) => handleFieldChange('publicationYear', e.target.value)}
            aria-invalid={Boolean(fieldErrors.publicationYear)}
            aria-describedby={fieldErrors.publicationYear ? 'error-book-year' : undefined}
            className={`min-h-[42px] rounded-md border bg-[#FAF8F4] px-3 py-2 font-mono text-sm tabular-nums text-[#1A1917] transition-colors ${
              fieldErrors.publicationYear
                ? 'border-[#B91C1C]'
                : 'border-[#D6D0C4] focus:border-[#1E3A8A]'
            }`}
          />
          {fieldErrors.publicationYear && (
            <p id="error-book-year" className="text-xs font-medium text-[#B91C1C]">
              {fieldErrors.publicationYear}
            </p>
          )}
        </div>
      </div>

      <div className="action-toolbar mt-6 border-t border-[#E2DDD3] pt-5">
        <p className="text-xs text-[#57534E]">
          All six fields are validated before updating catalog state or local persistence.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D6D0C4] bg-white px-4 py-2 text-sm font-medium text-[#1A1917] transition-colors hover:bg-[#F2EFE9] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Form</span>
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#1E3A8A] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add to Catalog</span>
          </button>
        </div>
      </div>
    </form>
  );
}
