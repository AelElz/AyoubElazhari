/**
 * Videos live in a Cloudflare R2 bucket, not in the repo. Set
 * NEXT_PUBLIC_MEDIA_URL to the bucket's public URL (no trailing slash), e.g.
 * https://pub-xxxx.r2.dev or https://media.example.com. Keys mirror the old
 * public/ paths, so "/media/work/editing/ocp.mp4" is <bucket>/media/work/editing/ocp.mp4.
 * Left unset, paths stay local (public/), which is handy in dev.
 */
const BASE = (process.env.NEXT_PUBLIC_MEDIA_URL ?? "").replace(/\/+$/, "");

export const media = (path: string) => BASE + path;

/** true when media comes from another origin (needs crossOrigin for WebGL) */
export const mediaIsRemote = BASE !== "";
