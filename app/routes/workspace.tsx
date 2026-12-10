import type { Route } from "./+types/workspace";
import { workspaceLoader } from "../lib/loaders.server";
import { WorkspaceShell } from "../components/shell";
import { useSearchParams } from "react-router";
import { FleetFrame } from "../fleet/frame";
import { previewScope } from "../fleet/navigation";
export const loader = ({ request }: Route.LoaderArgs) =>
  workspaceLoader(request);
export const headers = () => ({ "Cache-Control": "private, no-store" });
export default function Workspace({ loaderData }: Route.ComponentProps) {
  const [params] = useSearchParams();
  if (loaderData.portalId !== "fleet")
    return <WorkspaceShell data={loaderData} />;
  const scope = loaderData.preview ? previewScope(params) : null;
  const key = loaderData.preview
    ? "preview-" + scope?.workspaceId
    : "live-" + (loaderData.user?.id ?? "guest");
  return (
    <WorkspaceShell data={loaderData} key={key}>
      <FleetFrame scope={scope} />
    </WorkspaceShell>
  );
}
