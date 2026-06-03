import { useRef, useState } from 'react';
import { IconFile } from './icons.jsx';

export default function DropZone({ title, hint, accept, icon, onFile, busy }) {
  const inputRef = useRef(null);
  const depth = useRef(0);
  const [dragging, setDragging] = useState(false);

  function take(files) {
    const f = files?.[0];
    if (f) onFile(f);
  }

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        depth.current -= 1;
        if (depth.current <= 0) {
          depth.current = 0;
          setDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        depth.current = 0;
        setDragging(false);
        take(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-3.5 transition-colors ${
        dragging
          ? 'border-gold-500 bg-gold-500/10'
          : 'border-ink-700 bg-ink-850 hover:border-ink-600'
      } ${busy ? 'pointer-events-none opacity-60' : ''}`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-800 text-gold-400 ring-1 ring-ink-700">
        {icon || <IconFile className="h-5 w-5" />}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-100">{title}</p>
        <p className="truncate text-xs text-gray-500">{busy ? 'Importing…' : hint}</p>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
        className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400"
      >
        <IconFile className="h-4 w-4" />
        <span className="hidden lg:inline">Choose file</span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          take(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
