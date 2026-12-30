export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex shrink-0 select-none items-center gap-2.5 whitespace-nowrap">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Blueprint cobalt badge */}
        <rect
          width="32"
          height="32"
          rx="8"
          className="fill-[#1E40AF] dark:fill-[#3B82F6]"
        />
        {/* Clean folded brief sheet */}
        <path
          d="M10.5 6.5H18.5L23.5 11.5V23.5C23.5 24.6046 22.6046 25.5 21.5 25.5H10.5C9.39543 25.5 8.5 24.6046 8.5 23.5V8.5C8.5 7.39543 9.39543 6.5 10.5 6.5Z"
          className="fill-white"
        />
        {/* Subtle folded corner */}
        <path
          d="M18.5 6.5V11.5H23.5"
          className="fill-[#BFDBFE] dark:fill-[#DBEAFE]"
        />
        {/* Two brief lines */}
        <path
          d="M12 13H17.5M12 16.5H16"
          className="stroke-[#1E40AF] dark:stroke-[#1D4ED8]"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Crisp readiness check */}
        <path
          d="M12 20.8L14.3 23L19.8 17.5"
          className="stroke-[#166534] dark:stroke-[#15803D]"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-tight text-[#14181F] dark:text-[#F1F3F5]">
          BriefReady
        </span>
      )}
    </span>
  );
}
