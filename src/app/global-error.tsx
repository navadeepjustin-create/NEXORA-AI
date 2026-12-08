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
    if (retry) {
      retry();
    } else if (reset) {
      reset();
    } else {
      window.location.reload();
    }
  };

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#090d16] p-6 font-sans text-[#f1f5f9]">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#26324b] bg-[#151e31] p-8 text-center">
          <h1 className="text-2xl font-bold">Application Error</h1>
          <p className="text-sm text-[#94a3b8]">{message}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-lg bg-[#6366f1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4f46e5]"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
