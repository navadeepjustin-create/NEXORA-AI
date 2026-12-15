"use client";

export default function GlobalError({
  error,
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  const message =
    error instanceof Error
      ? error.message
      : "A critical application error occurred.";

  const handleRetry = () => {
    if (retry) retry();
    else if (reset) reset();
    else window.location.reload();
  };

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#09090b] p-6 font-sans text-[#f4f4f5]">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-white/10 bg-[#151519] p-8 text-center">
          <h1 className="text-xl font-semibold tracking-tight">
            NEXORA AI — System Error
          </h1>
          <p className="text-sm text-[#a1a1aa]">{message}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-lg bg-[#f4f4f5] px-4 py-2 text-sm font-medium text-[#09090b] hover:bg-white"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
