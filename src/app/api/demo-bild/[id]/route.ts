import { readDemoImage } from "@/lib/data/demo-store";
import { isDemoMode } from "@/lib/env";

/** Demo mode on Netlify: images uploaded in the dashboard, stored in Netlify Blobs. */
export async function GET(_request: Request, ctx: RouteContext<"/api/demo-bild/[id]">) {
  if (!isDemoMode()) return new Response(null, { status: 404 });
  const { id } = await ctx.params;
  const image = await readDemoImage(id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.bytes, {
    headers: {
      "content-type": image.contentType,
      // The id is a hash of the image, so the bytes behind a URL never change.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
