'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Image,
  FlaskConical,
  Globe,
  Lock,
  Loader2,
  LogOut,
} from 'lucide-react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const navLinks = [
  {
    label: 'Cards overview',
    description: 'Browse generated images, prompts, and metadata.',
    href: '/admin/cards',
    icon: Image,
  },
  {
    label: 'Prompt lab',
    description: 'Test custom prompts and upload reference images.',
    href: '/admin/prompts',
    icon: FlaskConical,
  },
  {
    label: 'Facebook',
    description: 'Manage Facebook-specific assets and previews.',
    href: '/admin/facebook',
    icon: Globe,
  },
] as const;

function AdminDashboard() {
  const {
    isVerifying,
    authError,
    isAuthenticated,
    login,
    logout,
    credentials,
  } = useAdminAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    await login(username, password);
    setPassword('');
    setIsLoggingIn(false);
  };

  return (
    <div className="space-y-6">
      {/* Authentication card */}
      <Card>
        <CardHeader>
          <CardTitle>Admin access</CardTitle>
          <CardDescription>
            Sign in to unlock the administrative tools for generated cards and
            prompts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isVerifying || isLoggingIn ? (
            <div className="flex items-center gap-3 text-gray-600">
              <Loader2 className="size-5 animate-spin" />
              <span>Verifying credentials…</span>
            </div>
          ) : !isAuthenticated ? (
            <>
              {authError && (
                <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {authError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-6">
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter admin username"
                      autoComplete="username"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      autoComplete="current-password"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="submit">
                    <Lock />
                    Sign in
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm text-gray-500">Signed in as</p>
                <p className="text-base font-medium text-gray-900">
                  {credentials?.username}
                </p>
              </div>
              <Button variant="outline" onClick={logout}>
                <LogOut />
                Sign out
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nav links card */}
      <Card>
        <CardHeader>
          <CardTitle>Admin tools</CardTitle>
          <CardDescription>
            Choose where you&apos;d like to go next in the admin experience.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const content = (
                <div className="flex items-start gap-4 rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-purple-200 hover:bg-purple-50">
                  <div className="flex size-10 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {link.label}
                    </p>
                    <p className="text-sm text-gray-500">{link.description}</p>
                  </div>
                </div>
              );

              if (!isAuthenticated) {
                return (
                  <div
                    key={link.href}
                    className="pointer-events-none opacity-60"
                  >
                    {content}
                  </div>
                );
              }

              return (
                <Link key={link.href} href={link.href}>
                  {content}
                </Link>
              );
            })}
          </div>

          {!isAuthenticated && (
            <p className="mt-6 text-sm text-gray-500">
              Sign in above to access these administrative tools.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminDashboard;
