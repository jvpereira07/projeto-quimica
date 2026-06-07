"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Badge, Button } from '@/components/ui';

const links = [
  { href: '/dashboard', label: 'Painel' },
  { href: '/modules', label: 'Módulos' },
  { href: '/contents', label: 'Conteúdos' },
  { href: '/exercises', label: 'Exercícios' },
  { href: '/lists', label: 'Listas' },
  { href: '/notes', label: 'Notas' },
  { href: '/me', label: 'Meu perfil' }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { session, logout, isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-ink-50 to-white text-ink-900">
      <header className="sticky top-0 z-50 w-full border-b border-ink-200 bg-white/80 backdrop-blur-md shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-sm font-semibold text-white">Q1</div>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-ink-900 leading-none">Q01</p>
              <p className="text-[10px] text-ink-500 mt-1">Plataforma acadêmica</p>
            </div>
          </div>

          <nav className="flex flex-nowrap gap-1.5 justify-between flex-1 overflow-x-auto py-1 mx-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {links.map((link) => {
              if (link.href === '/me' && !session) {
                return null;
              }

              if ((link.href === '/contents' || link.href === '/exercises') && !isAdmin) {
                return null;
              }

              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`shrink-0 flex-grow text-center rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium transition ${active ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'}`}
                >
                  {link.label}
                </Link>
              );
            })}
            {isAdmin ? (
              <Link
                href="/admin/users"
                className={`shrink-0 flex-grow text-center rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium transition ${pathname === '/admin/users' ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'}`}
              >
                Usuários
              </Link>
            ) : null}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {session ? <Badge className="hidden sm:inline-flex">{session.type}</Badge> : null}
            <div className="hidden lg:block min-w-0 text-right">
              <p className="truncate text-xs font-semibold text-ink-900 leading-tight">{session?.username || 'Visitante'}</p>
              <p className="truncate text-[10px] text-ink-500">{session?.email || 'Entrar'}</p>
            </div>
            {session ? (
              <Button onClick={() => void logout()} className="px-3.5 py-1.5 text-xs font-semibold">
                Sair
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
