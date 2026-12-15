# PlayForge 2.2 — Tidebreak

Tidebreak is a **Medium** game and Emberbound is **Mini**. The visual refinement and the complete [Iron Caravan proposal](docs/IRON_CARAVAN_PROPOSAL.md) are included in this update.

The new Three.js adventure and release validation are documented in [docs/TIDEBREAK.md](docs/TIDEBREAK.md). Run `npm run games` to package it, or `node scripts/export-tidebreak.mjs` for the standalone playable file.

# PlayForge 2.1

Play 25 games across the web hub and offline mobile library. Emberbound includes 60 trails in six illustrated realms, three difficulty settings and six unlockable coats. Run `node scripts/export-ember.mjs` to generate a self-contained offline Emberbound.html. Open it in a browser that allows local storage for file URLs.

## Arena

- Signed-in players can sync campaign stars across web devices. Each difficulty has separate progress. Guest, offline and native saves stay on their device. A failed cloud write requires replaying the trail online.
- The daily board changes at midnight UTC. The weekly cup starts Monday UTC and counts each player's best result each day. Players can race a recorded route from today's board. The server checks legal moves and the finish condition. Paths are public for ghost playback. This is a casual competition and allows replaying known solutions.
- Profiles at `/players/<username>` show the bio, account level, XP, campaign progress and approved titles. Avoid personal information in public bios.
- Submit a hosted HTTPS link in Arena. Administrators review titles there before they appear as external links in Discover. Verify ownership and destination before publishing. The hub does not run submitted code on its origin.
- For local multiplayer, open Hex Merge and choose 2 Players. Alternate swipes for 30 moves on a shared board.

## Database upgrade

The additive migration `20261214000000_arena` creates Trail and Pitch. On an existing 2.0 database, use the normal catalog sync below, which applies the checked-in, idempotent DDL before importing games. If the runtime database user lacks schema privileges, have a migration role apply the migration first. For preview or self-hosted environments, point DATABASE_URL at the appropriate database and run `npm run db:arcade`. Keep production data separate from previews.

## Game checks

Run `node scripts/test-ember.mjs` for deterministic solvability and replay checks. With Playwright Chromium installed and the web server running, run `node scripts/check-studio.mjs` for touch menu launches, the 12-stage pattern puzzle, platformer bounds and first shooter wave. STUDIO_URL sets the server address. CHROME_PATH overrides Chromium. Use the other browser tests below against a clean catalog database.

## Game assets and rollout

Use Node 22, npm and tar. Development, web builds and mobile sync bundle the public playforge-games commit pinned in `scripts/games.mjs`. To build offline after installing dependencies, set `GAME_SOURCE=../playforge-games` to a local checkout at that revision. Covers ship in this repository.

On Vercel production, `npm run build` runs a catalog transaction after compilation and before deployment. Set `PLAYFORGE_SYNC=off` to skip it. A cancelled deployment after this step may still have updated the catalog. For other hosts, run `npm run db:arcade` with the target DATABASE_URL exported and the schema installed. This adds missing games and updates known placeholders while preserving IDs, visibility and player data. The web player uses bundled builds and covers for recognized studio slugs even when their database URLs are older.

## Android and iOS

[Mobile launcher in 2.0](docs/mobile-v2.webp)

Run `npm ci` then `npm run mobile:sync`. This generates local Capacitor projects with app ID `com.playforge.indiehub`, icons, and all 25 games. The offline library keeps its own saves and recent games. Web accounts and online community features remain on the website.

- Open `npx cap open android` in Android Studio or run `cd android && ./gradlew assembleDebug` with the Android SDK and JDK installed.
- On macOS, use `npx cap open ios` with Xcode and select your signing team.
- Re-run sync after content changes. Generated projects are ignored by Git. Keep signing keys outside the repository and persist any custom native configuration before regenerating.

## Verification

Run `npm run test:run` and `npm run lint`. For browser tests use a disposable PostgreSQL database, run `npx prisma db push`, `npm run db:arcade`, and `npx playwright test` with Chromium installed.

## Features

### Core
- **Game Catalog**: Browse and search indie games with advanced filtering
- **Multiple Game Types**: Web-embed, external links, and downloads
- **User Accounts**: Register, login, OAuth (Google, GitHub, Discord)
- **Personal Library**: Favorites and recent games in local storage

### Social
- **Comments**: Threaded comments with likes and replies
- **Reviews**: Rate and review games
- **Leaderboards**: XP, level, games played, achievements rankings
- **Achievements**: Unlock badges and earn XP
- **Notifications**: Real-time notification system

### Admin
- **Dashboard**: Analytics with charts and stats
- **Game Management**: CRUD operations for games
- **User Management**: Manage users and roles
- **Moderation**: Handle reports and moderate content

### Security
- **Two-Factor Auth**: TOTP-based 2FA with backup codes
- **OAuth Login**: Google, GitHub, Discord integration
- **Email Verification**: Verify user emails
- **Session-based Auth**: Secure HTTP-only cookies

### UX
- **Dark/Light Theme**: Toggle between themes
- **Mobile Responsive**: Responsive game cards and expandable filters
- **Screenshot Gallery**: Lightbox with keyboard navigation
- **PWA Ready**: Installable as progressive web app

## Tech Stack

| Technology   | Purpose                |
| ------------ | ---------------------- |
| Next.js 16   | React framework        |
| TypeScript   | Type safety            |
| Tailwind CSS | Styling                |
| Prisma       | Database ORM           |
| PostgreSQL   | Neon cloud database    |
| bcryptjs     | Password hashing       |
| Vercel       | Deployment             |

## Quick Start

### Prerequisites

- Node.js 22 and tar
- npm
- Neon account (for PostgreSQL)

### Development

```bash
# Install dependencies
npm ci

# Setup environment
cp .env.production.example .env
# Add your DATABASE_URL from Neon

# Setup database
npx prisma db push
npx prisma db seed

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Administration and email

The seed creates an administrator only when SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (at least 16 characters) are provided. Disable or rotate any old development administrator before launch. Existing accounts are never promoted by this seed.

For verification and password recovery, set RESEND_API_KEY, EMAIL_FROM and the HTTPS NEXT_PUBLIC_APP_URL. Use a verified sender.

## Environment Variables

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"

# Session
SESSION_SECRET="your-secret-key"

# App URL (for OAuth callbacks)
NEXT_PUBLIC_APP_URL="https://your-domain.com"

# OAuth (optional)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
DISCORD_CLIENT_ID=""
DISCORD_CLIENT_SECRET=""
```

## Project Structure

```text
src/
├── app/              # Next.js App Router pages
│   ├── admin/        # Admin panel
│   ├── api/          # API routes
│   ├── games/        # Game pages
│   └── ...
├── components/       # React components
│   ├── achievements/ # Achievement badges
│   ├── admin/        # Admin components
│   ├── auth/         # Auth components
│   ├── comments/     # Comment system
│   ├── notifications/# Notification dropdown
│   └── ui/           # Generic UI
├── features/         # Feature modules
│   ├── auth/         # Auth context
│   ├── library/      # Library context
│   └── theme/        # Theme context
├── lib/              # Utilities
│   ├── auth.ts       # Session management
│   ├── oauth.ts      # OAuth utilities
│   ├── totp.ts       # 2FA utilities
│   ├── achievements.ts # Achievement system
│   └── prisma.ts     # Database client
└── types/            # TypeScript definitions
```

## API Routes

### Authentication
| Route | Method | Description |
|-------|--------|-------------|
| `/api/auth/register` | POST | Create account |
| `/api/auth/login` | POST | Login |
| `/api/auth/logout` | POST | Logout |
| `/api/auth/me` | GET | Current user |
| `/api/auth/oauth/[provider]` | GET | OAuth initiate |
| `/api/auth/2fa/enable` | POST | Enable 2FA |

### Games
| Route | Method | Description |
|-------|--------|-------------|
| `/api/games` | GET | List games |
| `/api/games/[id]` | GET/PUT/DELETE | Game CRUD |
| `/api/games/[id]/comments` | GET/POST | Comments |

### Social
| Route | Method | Description |
|-------|--------|-------------|
| `/api/leaderboard` | GET | Leaderboards |
| `/api/achievements` | GET | User achievements |
| `/api/notifications` | GET/POST | Notifications |
| `/api/reports` | GET/POST/PATCH | Moderation |

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy

### Docker

```bash
docker-compose up --build
```

Note: For Docker, use an external PostgreSQL database.

## Documentation

- [PRD](./docs/PRD.md) - Product Requirements
- [Tasks](./docs/TASKS.md) - Implementation Tasks
- [Memory Bank](./memory-bank/) - Project Context

## Core Principle

> *"The launcher is not the game. The launcher is a catalog, navigator, and launcher - nothing else."*

## License

MIT
