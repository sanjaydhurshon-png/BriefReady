export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="24"
          height="24"
          rx="6"
          className="fill-[#0F172A] dark:fill-indigo-500"
        />
        <path
          d="M9 8.5H15.5L19 12V19.5C19 20.0523 18.5523 20.5 18 20.5H10C9.44772 20.5 9 20.0523 9 19.5V8.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M11.6 15.1L13.3 16.8L16.7 13.4"
          stroke="#A5B4FC"
          className="dark:stroke-white"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          BriefReady
        </span>
      )}
    </span>
  );
}
