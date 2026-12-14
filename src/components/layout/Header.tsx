'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Swords, Gamepad2,
  Sun,
  Moon,
  Monitor,
  Compass,
  Library,
  Layers,
  Trophy,
} from 'lucide-react';
import { UserMenu } from '@/components/auth/UserMenu';
import { useTheme } from '@/features/theme';

const links = [
  ['/', 'Discover', Compass],
  ['/arena','Arena',Swords],
  ['/library', 'Library', Library],
  ['/collections', 'Collections', Layers],
  ['/leaderboard', 'Leaderboard', Trophy],
] as const;
export function Header() {
  const path = usePathname();
  const { theme, setTheme } = useTheme();
  const next = { light: 'system', system: 'dark', dark: 'light' } as const;
  const Icon = { light: Sun, dark: Moon, system: Monitor }[theme];
  return (
    <header className="hubHead">
      <div className="wrap">
        <Link href="/" className="brand">
          <Gamepad2 size={36} strokeWidth={2.6} />
          <span>
            Play<b>Forge</b>
          </span>
        </Link>
        <nav>
          {links.map(([href, label, Glyph]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? 'page' : undefined}
            >
              <Glyph size={17} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button
            className="p-2"
            title={'Switch to ' + next[theme] + ' theme'}
            onClick={() => setTheme(next[theme])}
          >
            <Icon size={19} />
          </button>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
