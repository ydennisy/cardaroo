'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const navLinks = [
  { label: 'Cards', href: '/admin/cards' },
  { label: 'Prompt lab', href: '/admin/prompts' },
  { label: 'Facebook', href: '/admin/facebook' },
] as const;

function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (pathname === href) return true;
    return pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-sm text-gray-500 transition-colors hover:text-gray-900"
              >
                &larr; Main site
              </Link>
              <span className="text-gray-300">|</span>
              <Link
                href="/admin"
                className="text-lg font-semibold text-gray-900"
              >
                Cardaroo Admin
              </Link>
            </div>
            <nav className="flex flex-wrap gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                    isActive(link.href)
                      ? 'border-purple-200 bg-purple-100 text-purple-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        {children}
      </div>
    </div>
  );
}

export default AdminLayout;
