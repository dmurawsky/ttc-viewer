import { Suspense } from "react";
import { VerseViewer } from "./verse-viewer";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
          <p className="text-sm text-black/60 dark:text-white/60">Loading…</p>
        </div>
      }
    >
      <VerseViewer />
    </Suspense>
  );
}
