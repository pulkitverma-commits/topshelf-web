import latestBuild from "@/config/latest-build.json";

export function GET() {
  const { version, build, bundleBuild, file, sha256 } = latestBuild;
  return Response.json({ version, build, bundleBuild, file, sha256 }, {
    headers: { "Cache-Control": "no-cache" },
  });
}
