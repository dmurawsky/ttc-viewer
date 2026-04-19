"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import versesData from "@/data/verses.json";

type VersesJson = Record<string, string[][][]>;

const verses = versesData as VersesJson;

const VERSE_PARAM = "verse";

function cleanText(s: string): string {
  return s.replace(/\u0000/g, "");
}

function getStanzas(verseNum: number): string[][] {
  const key = String(verseNum);
  const entry = verses[key];
  if (!entry?.[0]) return [];
  return entry[0];
}

function parseVerseParam(value: string | null): number {
  if (value == null || value === "") return 1;
  const n = Number.parseInt(value, 10);
  if (!Number.isInteger(n) || n < 1 || n > 81) return 1;
  return n;
}

export function VerseViewer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selected = useMemo(
    () => parseVerseParam(searchParams.get(VERSE_PARAM)),
    [searchParams],
  );

  const stanzas = useMemo(() => getStanzas(selected), [selected]);

  const selectVerse = useCallback(
    (n: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(VERSE_PARAM, String(n));
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [pathname, router, searchParams],
  );

  const verseIndices = useMemo(
    () => Array.from({ length: 81 }, (_, i) => i + 1),
    [],
  );

  return (
    <div className="min-h-dvh flex flex-col bg-background text-foreground">
      <section
        className="min-h-dvh flex w-full items-center justify-center px-6 py-12 sm:px-10"
        aria-label="Selected verse"
      >
        <article className="w-full max-w-xl text-left">
          <p className="mb-8 text-5xl font-bold leading-none tracking-tight font-sans">
            {selected}.
          </p>
          <div className="space-y-8 font-serif text-lg leading-relaxed sm:text-xl">
            {stanzas.map((lines, si) => (
              <p key={si} className="whitespace-pre-line">
                {lines.map(cleanText).join("\n")}
              </p>
            ))}
          </div>
        </article>
      </section>

      <section
        className="border-t border-black/10 px-4 py-10 dark:border-white/15 sm:px-6"
        aria-label="Verse list"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-9 gap-2 sm:gap-3">
          {verseIndices.map((n) => {
            const isActive = n === selected;
            return (
              <button
                key={n}
                type="button"
                aria-label={`Verse ${n}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => selectVerse(n)}
                className={[
                  "flex h-10 items-center justify-center rounded-md text-sm font-medium transition-colors sm:h-11",
                  isActive
                    ? "bg-foreground text-background"
                    : "border border-black/15 bg-transparent hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10",
                ].join(" ")}
              >
                {n}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
