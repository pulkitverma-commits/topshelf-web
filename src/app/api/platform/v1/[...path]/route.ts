import { handlePlatformRequest } from "@/lib/platform/router";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handlePlatformRequest(request, (await context.params).path);
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE, handle as OPTIONS };
