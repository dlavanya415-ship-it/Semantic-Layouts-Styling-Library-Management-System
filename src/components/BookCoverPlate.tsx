import {useState} from 'react';
import {BookOpen} from 'lucide-react';
import type {Book} from '../types/library';

interface BookCoverPlateProps {
  book: Book;
}

export function BookCoverPlate({book}: BookCoverPlateProps) {
  const [imageFailed, setImageFailed] = useState(false);

  if (book.coverImage && !imageFailed) {
    return (
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md border border-[#E2DDD3] bg-[#F2EFE9]">
        <img
          src={book.coverImage}
          alt={`Cover plate for ${book.title} by ${book.author}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-md border border-[#E2DDD3] bg-[#F2EFE9] p-5 text-[#1A1917]"
      aria-label={`Typographic archival cover for ${book.title}`}
    >
      <div className="flex items-center justify-between border-b border-[#D8D1C5] pb-2.5 text-[11px] font-medium tracking-wider text-[#57534E] uppercase">
        <span className="truncate">{book.genre}</span>
        <span className="font-mono tabular-nums">{book.publicationYear}</span>
      </div>

      <div className="my-auto py-4">
        <svg
          viewBox="0 0 120 44"
          className="mb-4 h-7 w-20 text-[#1E3A8A]/75"
          fill="none"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="118" height="42" stroke="currentColor" strokeWidth="1" />
          <line x1="16" y1="1" x2="16" y2="43" stroke="currentColor" strokeWidth="1" />
          <circle cx="68" cy="22" r="11" stroke="currentColor" strokeWidth="1" />
          <line x1="34" y1="22" x2="102" y2="22" stroke="currentColor" strokeWidth="0.75" />
        </svg>
        <p className="font-display text-lg leading-snug font-semibold text-[#1A1917] line-clamp-3">
          {book.title}
        </p>
        <p className="mt-2 text-xs text-[#57534E]">{book.author}</p>
      </div>

      <div className="flex items-center justify-between border-t border-[#D8D1C5] pt-2.5 font-mono text-[11px] text-[#57534E]">
        <span className="truncate">{book.isbn}</span>
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
      </div>
    </div>
  );
}
