export const Logo = ({ size = 'md', showText = true }) => {
  const sizes = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${sizes[size]} rounded-xl bg-gradient-to-br from-violet-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-violet-500/25`}
      >
        <div className="w-full h-full rounded-[11px] bg-[#0b1024] flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-5 h-5"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4 7.5C4 6.12 5.12 5 6.5 5H17.5C18.88 5 20 6.12 20 7.5C20 8.88 18.88 10 17.5 10H6.5C5.12 10 4 8.88 4 7.5Z"
              fill="url(#tfGrad1)"
            />
            <path
              d="M4 16.5C4 15.12 5.12 14 6.5 14H12.5C13.88 14 15 15.12 15 16.5C15 17.88 13.88 19 12.5 19H6.5C5.12 19 4 17.88 4 16.5Z"
              fill="url(#tfGrad2)"
            />
            <circle cx="18" cy="16.5" r="2.5" fill="#22d3ee" />
            <defs>
              <linearGradient id="tfGrad1" x1="4" y1="5" x2="20" y2="10" gradientUnits="userSpaceOnUse">
                <stop stopColor="#a78bfa" />
                <stop offset="1" stopColor="#22d3ee" />
              </linearGradient>
              <linearGradient id="tfGrad2" x1="4" y1="14" x2="15" y2="19" gradientUnits="userSpaceOnUse">
                <stop stopColor="#818cf8" />
                <stop offset="1" stopColor="#f472b6" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      {showText && (
        <span className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-transparent">
          TaskFlow
        </span>
      )}
    </div>
  );
};
