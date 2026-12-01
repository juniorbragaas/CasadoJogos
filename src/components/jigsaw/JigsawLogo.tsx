interface JigsawLogoProps {
  className?: string;
}

export function JigsawLogo({ className = 'w-12 h-12' }: JigsawLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top-left Indigo piece */}
      <path
        d="M8 14C8 10.686 10.686 8 14 8H30V15.5C30 17.5 34.5 16.5 34.5 20.5C34.5 24.5 30 23.5 30 25.5V32H22.5C20.5 32 21.5 27.5 17.5 27.5C13.5 27.5 14.5 32 12.5 32H8V14Z"
        fill="#4F46E5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Top-right Amber piece */}
      <path
        d="M30 8H50C53.314 8 56 10.686 56 14V32H49.5C47.5 32 48.5 36.5 44.5 36.5C40.5 36.5 41.5 32 39.5 32H30V25.5C30 23.5 34.5 24.5 34.5 20.5C34.5 16.5 30 17.5 30 15.5V8Z"
        fill="#F59E0B"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Bottom-left Emerald piece */}
      <path
        d="M8 32H12.5C14.5 32 13.5 27.5 17.5 27.5C21.5 27.5 20.5 32 22.5 32H30V39.5C30 41.5 25.5 40.5 25.5 44.5C25.5 48.5 30 47.5 30 49.5V56H14C10.686 56 8 53.314 8 50V32Z"
        fill="#10B981"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Bottom-right Rose piece slightly lifted for playful interlocking look */}
      <g transform="translate(2, 2)">
        <path
          d="M30 32H39.5C41.5 32 40.5 36.5 44.5 36.5C48.5 36.5 47.5 32 49.5 32H56V50C56 53.314 53.314 56 50 56H30V49.5C30 47.5 25.5 48.5 25.5 44.5C25.5 40.5 30 41.5 30 39.5V32Z"
          fill="#EC4899"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
