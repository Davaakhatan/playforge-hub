"use client";

import { useEffect, useState, useRef } from "react";
import studio from "../../../../catalog/studio.json";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { GameEntry } from "@/types";
import { useLibrary } from "@/features/library/LibraryContext";
import {
  Maximize,
  Minimize,
  RotateCcw,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";

export function GamePlayer({ game }: { game: GameEntry }) {
  const query = useSearchParams();
  const studioGame = studio.find((g) => g.slug === game.slug);
  const builtIn = game.url === "/arcade/index.html#" + game.slug;
  const local = !!studioGame || builtIn;
  const source =
    game.slug === "emberbound"
      ? "/ember/index.html?hub=1" +
        (query.has("race")
          ? "&race=1&rival=" + encodeURIComponent(query.get("rival") || "")
          : "")
      : studioGame?.url ||
        (builtIn
          ? "/arcade/index.html?game=" +
            encodeURIComponent(game.id) +
            "#" +
            game.slug
          : game.url);
  const playable = local || /^https:\/\//i.test(source);
  const [theater, setTheater] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false),
    [attempt, retry] = useState(0),
    [header, setHeader] = useState(76);
  const frame = useRef<HTMLIFrameElement>(null),
    container = useRef<HTMLDivElement>(null),
    recorded = useRef("");
  const { recordPlay } = useLibrary();

  useEffect(() => {
    if (!playable || recorded.current === game.id) return;
    recorded.current = game.id;
    recordPlay(game.id);
    fetch("/api/games/" + game.id + "/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "play" }),
    }).catch(() => {});
  }, [game.id, playable, recordPlay]);
  useEffect(() => {
    const node = document.querySelector("header");
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setHeader(node.getBoundingClientRect().height),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    setLoading(true);
    setError(false);
    const controller = new AbortController();
    if (local)
      fetch(source.split("#")[0], { method: "HEAD", signal: controller.signal })
        .then((r) => {
          if (!r.ok) {
            setError(true);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setError(true);
            setLoading(false);
          }
        });
    // A cached iframe can finish before React hydrates its load handler.
    // Check only our bundled same-origin frames; never inspect external games.
    const ready = local ? setInterval(() => {
      try {
        const doc = frame.current?.contentDocument;
        if (doc?.readyState === 'complete' && doc.URL !== 'about:blank') {
          setLoading(false);
          clearInterval(ready);
        }
      } catch { /* External frames remain isolated. */ }
    }, 100) : undefined;
    const timer = setTimeout(() => {
      setLoading(false);
    }, 20000);
    return () => {
      controller.abort();
      clearTimeout(timer);
      clearInterval(ready);
    };
  }, [source, attempt, local]);
  useEffect(() => {
    const changed = () => setTheater(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  async function full() {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setTheater(false);
      return;
    }
    if (theater) {
      setTheater(false);
      return;
    }
    if (container.current?.requestFullscreen)
      try {
        await container.current.requestFullscreen();
        setTheater(true);
        return;
      } catch {}
    setTheater(true);
  }
  function restart() {
    setLoading(true);
    setError(false);
    retry((v) => v + 1);
  }
  if (!playable)
    return (
      <p className="p-6" role="alert">
        This game has no supported launch address.{" "}
        <Link href={"/games/" + game.slug}>Return to details</Link>
      </p>
    );
  return (
    <div
      ref={container}
      className={
        (theater ? "fixed inset-0 z-50" : "relative") +
        " flex flex-col bg-[#081923]"
      }
      style={{
        height: theater ? "100dvh" : `calc(100dvh - ${header}px)`,
        minHeight: 300,
      }}
    >
      <div className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 text-sm text-white">
        <Link
          href={"/games/" + game.slug}
          className="flex min-w-0 items-center gap-2"
        >
          <ArrowLeft size={17} />
          <span className="truncate">{game.title}</span>
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={restart}
            className="rounded-lg p-3 hover:bg-white/10"
            aria-label="Restart game"
            title="Restart game"
          >
            <RotateCcw size={17} />
          </button>
          {local && (
            <a
              href={source}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-3 hover:bg-white/10"
              title="Open game in its own tab"
              aria-label="Open game in its own tab"
            >
              <ExternalLink size={17} />
            </a>
          )}
          <button
            onClick={full}
            className="rounded-lg p-3 hover:bg-white/10"
            aria-label={theater ? "Exit fullscreen" : "Toggle fullscreen"}
          >
            {theater ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
        </div>
      </div>
      <div id="game-container" className="relative min-h-0 flex-1">
        {loading && !error && (
          <div
            className="absolute inset-0 z-10 grid place-content-center bg-[#081923] text-center text-white"
            role="status"
          >
            <p>Opening {game.title}…</p>
            <button
              className="mt-5 underline"
              onClick={() => setLoading(false)}
            >
              Show game
            </button>
          </div>
        )}
        {error ? (
          <div className="grid h-full place-content-center gap-4 text-center text-white">
            <p role="alert">The game could not be loaded.</p>
            <button onClick={restart}>Try again</button>
            <Link href={"/games/" + game.slug}>Return to details</Link>
          </div>
        ) : (
          <iframe
            key={game.id + ":" + attempt}
            ref={frame}
            src={source}
            title={game.title}
            className="h-full w-full border-0"
            allow="gamepad; autoplay; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox={
              local
                ? "allow-scripts allow-same-origin allow-pointer-lock"
                : "allow-scripts allow-pointer-lock"
            }
            onLoad={() => {
              setLoading(false);
              frame.current?.focus();
            }}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
          />
        )}
      </div>
    </div>
  );
}
