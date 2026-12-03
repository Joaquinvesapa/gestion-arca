import {
  artifactStorageDir,
  attachmentDisposition,
  listRunArtifacts,
  zipArtifactStream,
} from "@/lib/artifacts";
import { getSessionUser } from "@/lib/session";

/** "Descargar todo (ZIP)": the files of the session user's gestión, zipped on the fly. */
export async function GET(_request: Request, ctx: RouteContext<"/api/artifacts/runs/[runId]/zip">) {
  const user = await getSessionUser();
  if (!user) return new Response(null, { status: 401 });
  const { runId } = await ctx.params;

  const files = await listRunArtifacts(user.id, runId);
  if (!files || files.length === 0) return new Response(null, { status: 404 });

  return new Response(zipArtifactStream(artifactStorageDir(), files), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": attachmentDisposition(`mis-comprobantes_${runId.slice(-8)}.zip`),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
