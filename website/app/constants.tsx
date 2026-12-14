export const CREATIVE_ROOM_URL = "https://creativeroom.optiflowz.com/";

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      className={down ? "arrow-down" : undefined}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path className="arrow-shaft" d="M5 12H25" strokeDasharray="14 24" />
      <path className="arrow-tip" d="M13 6L19 12L13 18" />
    </svg>
  );
}

export const ArrowSVG = <Arrow />;
export const DownArrowSVG = <Arrow down />;
