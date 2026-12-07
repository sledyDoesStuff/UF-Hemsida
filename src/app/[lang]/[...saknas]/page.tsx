import { notFound } from "next/navigation";

/** Unknown URLs render [lang]/not-found.tsx inside the root layout. */
export default function UnknownPage() {
  notFound();
}
