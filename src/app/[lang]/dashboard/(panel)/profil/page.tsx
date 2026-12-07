import { Suspense } from "react";
import type { Metadata } from "next";

import { AnnouncementCard } from "@/components/dashboard/announcement-card";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Profil & team") };
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const { company } = await requireOwnCompany("/dashboard/profil");
  const team = await data.getOwnTeam(company.id);
  return (
    <div className="grid gap-6">
      <ProfileForm company={company} team={team} />
      <AnnouncementCard isPlus={company.plan === "plus"} initial={company.announcement} />
    </div>
  );
}

async function ProfileSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-6" role="status" aria-label={t("Laddar profilen…")}>
      <Skeleton className="h-10 w-64" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-72 rounded-3xl" />
      ))}
    </div>
  );
}
