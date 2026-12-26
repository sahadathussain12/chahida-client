// Shared loading spinner — Light Premium theme (violet #7C3AED + gold).
// Use <Spinner /> for inline/data loading, <PageSpinner /> for full pages,
// and <ButtonSpinner /> inside buttons while a submit/action is running.

const SIZES = {
  sm: "h-4 w-4 border-2",
  md: "h-8 w-8 border-[3px]",
  lg: "h-12 w-12 border-4",
} as const;

export function Spinner({
  size = "md",
  label,
  className = "",
}: {
  size?: keyof typeof SIZES;
  label?: string;
  className?: string;
}) {
  return (
    <span
      role="status"
      aria-label={label || "লোড হচ্ছে"}
      className={`inline-flex items-center gap-2.5 ${className}`}
    >
      <span
        aria-hidden
        className={`${SIZES[size]} shrink-0 animate-spin rounded-full border-violet-200 border-t-[#7C3AED]`}
      />
      {label && <span className="text-sm text-zinc-500">{label}</span>}
    </span>
  );
}

// Full-page / section loading state (route loading.tsx + data fetch).
export function PageSpinner({ label = "লোড হচ্ছে…" }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 py-16">
      <Spinner size="lg" />
      <p className="text-sm font-semibold text-zinc-500">{label}</p>
    </div>
  );
}

// Small white spinner for inside gradient/colored buttons.
export function ButtonSpinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white align-[-2px]"
    />
  );
}
