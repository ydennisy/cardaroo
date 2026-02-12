import Link from 'next/link';

function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-6 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href="/privacy"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Privacy Policy
        </Link>
        <Link
          href="/opt-out"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Opt out
        </Link>
        <span className="text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} Cardaroo
        </span>
      </div>
    </footer>
  );
}

export { Footer };
