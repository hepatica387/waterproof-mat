export type NavigationIconName =
  | "calendar"
  | "work-list"
  | "settlements"
  | "staff-links"
  | "completed";

export default function NavigationIcon({ name }: { name: NavigationIconName }) {
  const props = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  if (name === "calendar")
    return (
      <svg {...props}>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18M8 14h3v3H8z" />
      </svg>
    );
  if (name === "work-list")
    return (
      <svg {...props}>
        <path d="M9 6h12M9 12h12M9 18h12M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" />
      </svg>
    );
  if (name === "settlements")
    return (
      <svg {...props}>
        <rect x="3" y="6" width="18" height="15" rx="2" />
        <path d="M3 10h18M7 6V4h12" />
        <circle cx="16" cy="15.5" r="1.5" />
      </svg>
    );
  if (name === "completed")
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </svg>
    );
  return (
    <svg {...props}>
      <circle cx="12" cy="8" r="3" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2M19 4h3M20.5 2.5v3" />
    </svg>
  );
}
