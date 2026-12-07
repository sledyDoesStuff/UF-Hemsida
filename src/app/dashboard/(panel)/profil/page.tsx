import { Suspense } from "react";
import type { Metadata } from "next";

import { AnnouncementCard } from "@/components/dashboard/announcement-card";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";

export const metadata: Metadata = { title: "Profil & team" };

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

function ProfileSkeleton() {
  return (
    <div className="grid gap-6" role="status" aria-label="Laddar profilen…">
      <Skeleton className="h-10 w-64" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-72 rounded-3xl" />
      ))}
    </div>
  );
}
