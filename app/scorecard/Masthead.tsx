import Link from "next/link";
export function Masthead() {
  return (
    <header className="bar">
      <Link className="brand" href="/" aria-label="Dylan Sellberg, home">
        DS
        <svg aria-hidden="true" viewBox="0 0 56 10">
          <path d="M3 6q20-5 48-1M12 8q18-3 27-1" />
        </svg>
      </Link>
      <nav aria-label="Main">
        <Link href="/#work">Work</Link>
        <Link href="/#notes">Notes</Link>
        <Link href="/#hello">
          Say hello{" "}
          <span aria-hidden="true" className="ext">
            →
          </span>
        </Link>
      </nav>
    </header>
  );
}
