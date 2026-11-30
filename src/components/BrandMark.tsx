export function PharmaLinkLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col items-center text-center select-none">
      <div className="flex items-center justify-center gap-2">
        <svg
          width="32"
          height="32"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M18 31.5C18 31.5 5 23.2 5 13.4C5 8.6 8.8 5 13.4 5C15.9 5 17.3 6.2 18 7.5C18.7 6.2 20.1 5 22.6 5C27.2 5 31 8.6 31 13.4C31 23.2 18 31.5 18 31.5Z"
            stroke="#22D3EE"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#0A4E5A"
          />
          <path d="M18 12.5V22.5M13 17.5H23" stroke="#5EEAD4" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
        {!compact && (
          <span className="font-display text-[21px] font-bold tracking-tight text-white whitespace-nowrap">
            Pharma<span className="text-[#5EEAD4]">Link</span>
          </span>
        )}
      </div>
      {!compact && (
        <p className="mt-1 text-[11px] font-medium text-[#8EC5CF] tracking-wide whitespace-nowrap">
          Smart Pharmacy Platform
        </p>
      )}
    </div>
  );
}
