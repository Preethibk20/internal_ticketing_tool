import { useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, SparklesIcon } from "lucide-react";

export default function SimilarTicketsPanel({ results }) {
  const [open, setOpen] = useState(true);
  if (!results?.length) return null;

  return (
    <div className="border border-amber-200 bg-amber-50 rounded-lg p-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 w-full text-left"
      >
        <SparklesIcon size={14} className="text-amber-600" />
        <span className="text-sm font-medium text-amber-800">
          {results.length} similar resolved ticket{results.length > 1 ? "s" : ""} found
        </span>
        <span className="ml-auto text-amber-600">{open ? <ChevronUpIcon size={14} /> : <ChevronDownIcon size={14} />}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <p className="text-xs text-amber-700">These similar issues were already resolved — does one of these help?</p>
          {results.map((r) => (
            <div key={r.id} className="bg-white rounded-md p-2.5 border border-amber-100">
              <p className="text-xs font-medium text-gray-800">{r.title}</p>
              <p className="text-xs text-gray-500 mt-1">{r.summary}</p>
              <span className="text-[10px] text-amber-600 mt-1 inline-block">
                {Math.round(r.similarity * 100)}% match · {r.category}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
