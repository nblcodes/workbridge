export function IntroMap({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <div className={variant === "mobile" ? "wb-map wb-map-mobile" : "wb-map"} role="img" aria-label="서울특별시 강남구 테헤란로 123 위치">
      <svg viewBox="0 0 1200 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="1200" height="400" fill="#eef8fb" />
        <g fill="#dff1f6">
          <rect x="40" y="30" width="180" height="90" rx="8" />
          <rect x="250" y="20" width="150" height="120" rx="8" />
          <rect x="430" y="40" width="210" height="80" rx="8" />
          <rect x="680" y="24" width="160" height="110" rx="8" />
          <rect x="870" y="36" width="280" height="100" rx="8" />
          <rect x="30" y="160" width="140" height="200" rx="8" />
          <rect x="200" y="180" width="190" height="90" rx="8" />
          <rect x="420" y="170" width="170" height="180" rx="8" />
          <rect x="620" y="190" width="220" height="80" rx="8" />
          <rect x="870" y="170" width="140" height="190" rx="8" />
          <rect x="1040" y="180" width="130" height="170" rx="8" />
          <rect x="200" y="300" width="190" height="70" rx="8" />
          <rect x="620" y="300" width="220" height="70" rx="8" />
        </g>
        <g fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round">
          <path d="M0 150 H1200" />
          <path d="M0 280 H1200" />
          <path d="M180 0 V400" />
          <path d="M410 0 V400" />
          <path d="M640 0 V400" />
          <path d="M860 0 V400" />
          <path d="M1040 0 V400" />
        </g>
        <path d="M80 340 C260 300, 420 250, 620 210 S980 140, 1160 90" fill="none" stroke="#b7e0ec" strokeWidth="28" />
        <text x="92" y="78" fill="#8ec9d8" fontSize="18" fontFamily="Pretendard, sans-serif">
          강남대로
        </text>
        <text x="455" y="78" fill="#8ec9d8" fontSize="18" fontFamily="Pretendard, sans-serif">
          테헤란로
        </text>
        <text x="700" y="250" fill="#8ec9d8" fontSize="18" fontFamily="Pretendard, sans-serif">
          선릉로
        </text>
        <g transform="translate(548 168)">
          <path
            d="M24 0C10.7 0 0 10.5 0 23.4 0 40.8 24 64 24 64s24-23.2 24-40.6C48 10.5 37.3 0 24 0z"
            fill="#3ba3c7"
          />
          <circle cx="24" cy="23" r="8" fill="#fff" />
        </g>
        <text x="610" y="214" fill="#3ba3c7" fontSize="20" fontWeight="700" fontFamily="Pretendard, sans-serif">
          WorkBridge
        </text>
      </svg>
    </div>
  );
}
