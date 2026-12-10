import { lazy } from "react";
import { APP_ID } from "../config";
import { FleetPage } from "../fleet/page";

// Keep unrelated portal views and their map assets out of the Fleet entry point.
export const PortalPage =
  APP_ID === "fleet" ? FleetPage : lazy(() => import("./shared-page"));
