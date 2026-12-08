// Let browsers keep pictures, videos and fonts instead of re-checking them on every visit.
// A week, then refreshed in the background: replaced files still reach returning visitors.
const media = { headers: { "cache-control": "public, max-age=604800, stale-while-revalidate=2592000" } };

const files = [
  "/about/drives-bg.mp4", "/about/drives-bg.webp", "/about/values-bg.mp4", "/about/values-bg.webp",
  "/about/hero.avif", "/about/sphere.avif", "/about/butterfly.avif",
  "/work/intro-bg.mp4", "/work/intro-bg.webp", "/work/work-bg.mp4", "/work/work-bg.webp", "/work/work-audio.m4a",
  "/logo.png", "/logo-mark.png",
];
const folders = ["work-images", "work-showcase/Portfolio_videos", "services-media", "hero-frames", "home", "industries", "capabilities"];

export default {
  routeRules: Object.fromEntries([...files, ...folders.map((dir) => `/${dir}/**`)].map((path) => [path, media])),
};
