// The running build, so open tabs can tell when Hackban has been redeployed under them.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { commit: process.env.BUILD_COMMIT ?? null, built: process.env.BUILD_TIME ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
