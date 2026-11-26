import Link from "next/link";

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="СпецХод, главная">
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        width="38"
        height="38"
        fill="none"
      >
        <path d="M4 23 22 5h10L14 23l8 8-6 6L4 25z" fill="currentColor" />
        <path d="M40 21 22 39H12l18-18-8-8 6-6 12 12z" fill="var(--accent)" />
      </svg>
      <span aria-hidden="true">
        СПЕЦ<span className="brand-accent">ХОД</span>
      </span>
    </Link>
  );
}
