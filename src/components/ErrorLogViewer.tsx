import {AlertCircle, AlertTriangle, Info, ShieldCheck, Trash2} from 'lucide-react';
import type {StructuredLogEntry} from '../types/library';

interface ErrorLogViewerProps {
  entries: StructuredLogEntry[];
  onClear: () => void;
  onSimulateRecovery: () => void;
}

function renderSeverityLabel(severity: StructuredLogEntry['severity']) {
  if (severity === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-[#B91C1C]">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Error</span>
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Warning</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-[#1E3A8A]">
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Notice</span>
    </span>
  );
}

export function ErrorLogViewer({
  entries,
  onClear,
  onSimulateRecovery,
}: ErrorLogViewerProps) {
  return (
    <div className="rounded-lg border border-[#E2DDD3] bg-white">
      <div className="action-toolbar border-b border-[#E2DDD3] px-6 py-4">
        <div>
          <h3 className="type-card text-[#1A1917]">Structured Error Log</h3>
          <p className="type-meta mt-0.5 text-[#57534E]">
            Captures error codes, ISO timestamps, execution context, and normalized causes without interrupting circulation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSimulateRecovery}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D6D0C4] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1A1917] transition-colors hover:bg-[#F2EFE9] whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
            <span>Test Error Recovery</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={entries.length === 0}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D6D0C4] bg-white px-4 py-2 text-sm font-medium text-[#1A1917] transition-colors hover:bg-[#F2EFE9] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear Log</span>
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="mx-auto max-w-md text-sm text-[#57534E]">
            No errors recorded. Validation rejections, storage recovery events, and guarded circulation exceptions will appear here with timestamps and causes.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm" aria-label="Structured error log entries">
            <thead>
              <tr className="border-b border-[#E2DDD3] bg-[#FAF8F4] text-xs font-semibold text-[#57534E]">
                <th scope="col" className="px-5 py-3">Severity</th>
                <th scope="col" className="px-5 py-3">Code</th>
                <th scope="col" className="px-5 py-3">Timestamp</th>
                <th scope="col" className="px-5 py-3">Context</th>
                <th scope="col" className="px-5 py-3">Message &amp; Cause</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD3]">
              {entries.map((entry) => (
                <tr key={entry.id} className="align-top transition-colors hover:bg-[#FAF8F4]">
                  <td className="px-5 py-3.5 whitespace-nowrap text-xs">
                    {renderSeverityLabel(entry.severity)}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs text-[#1A1917]">
                    {entry.code}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs tabular-nums text-[#57534E]">
                    {entry.timestamp}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs text-[#57534E]">
                    {entry.context}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-medium text-[#1A1917]">{entry.message}</p>
                    <p className="mt-1 font-mono text-xs text-[#57534E]">Cause: {entry.cause}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
