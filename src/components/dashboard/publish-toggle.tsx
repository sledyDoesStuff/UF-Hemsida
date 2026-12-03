"use client";

import * as React from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { setPublishedAction } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";

export function PublishToggle({ published, size = "default" }: { published: boolean; size?: "default" | "sm" }) {
  const [pending, startTransition] = React.useTransition();
  const toggle = () =>
    startTransition(async () => {
      const result = await setPublishedAction(!published);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });
  return (
    <Button variant={published ? "outline" : "default"} size={size} onClick={toggle} disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" /> : published ? <EyeOff /> : <Eye />}
      {published ? "Avpublicera" : "Publicera butiken"}
    </Button>
  );
}
