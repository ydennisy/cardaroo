'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-display text-2xl font-bold tracking-tight text-foreground">
            Cardaroo
          </span>
        </Link>

        {/* desktop nav */}
        <nav className="hidden items-center gap-6 sm:flex">
          <Link
            href="/guides/what-to-write"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Guides
          </Link>
          <Link
            href="/blog"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Blog
          </Link>
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link href="/create">Create a card</Link>
          </Button>
        </nav>

        {/* mobile nav */}
        <div className="sm:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-64">
              <nav className="mt-8 flex flex-col gap-4">
                <Link
                  href="/guides/what-to-write"
                  onClick={() => setOpen(false)}
                  className="text-lg font-medium text-foreground"
                >
                  Guides
                </Link>
                <Link
                  href="/blog"
                  onClick={() => setOpen(false)}
                  className="text-lg font-medium text-foreground"
                >
                  Blog
                </Link>
                <Button asChild className="bg-primary hover:bg-primary/90">
                  <Link href="/create" onClick={() => setOpen(false)}>
                    Create a card
                  </Link>
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export { Header };
