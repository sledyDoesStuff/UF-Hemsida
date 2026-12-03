"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String((error as { digest?: string }).digest ?? "") : "";

  return (
    <div className="container-page flex flex-col items-center gap-5 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-red-50 text-red-700">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="text-3xl font-extrabold tracking-tight">Något gick snett</h1>
      <p className="max-w-md text-muted-foreground">
        Vi kunde inte ladda sidan just nu. Försök igen om en liten stund.
        {digest && <span className="mt-2 block text-xs">Felkod: {digest}</span>}
      </p>
      <Button size="lg" onClick={() => retry()}>
        <RotateCcw /> Försök igen
      </Button>
    </div>
  );
}
