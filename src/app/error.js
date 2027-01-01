'use client';

export default function GlobalError({ error, reset }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl bg-[#23272f] border border-slate-600 p-6 text-center space-y-4 shadow-2xl">
        <div className="text-3xl">⚠️</div>
        <h2 className="text-lg font-black text-white">Something went wrong on this view</h2>
        <p className="text-xs text-slate-300 break-words">
          {error?.message || 'An unexpected error occurred. Please retry or reload the store.'}
        </p>
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => reset?.()}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') window.location.assign('/');
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
          >
            Reload Home
          </button>
        </div>
      </div>
    </div>
  );
}
