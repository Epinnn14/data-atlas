// Every lesson visual, by the name used in <!-- viz: name --> markers. Each part of the course is
// its own chunk, loaded the first time one of its visuals is shown.
import { lazy, type ComponentType } from "react";

type Loader = () => Promise<Record<string, ComponentType<Record<string, string>>>>;
const data: Loader = () => import("./data.tsx") as never;
const analysis: Loader = () => import("./analysis.tsx") as never;
const engineering: Loader = () => import("./engineering.tsx") as never;
const systems: Loader = () => import("./systems.tsx") as never;

const TABLE: Record<string, [Loader, string]> = {
  "data-lifecycle": [data, "DataLifecycle"],
  "tidy-data": [data, "TidyData"],
  "kopi-erd": [data, "KopiErd"],
  "query-order": [data, "QueryOrder"],
  "null-logic": [data, "NullLogic"],
  "group-by": [data, "GroupBy"],
  "join-types": [data, "JoinTypes"],
  "window-frame": [data, "WindowFrame"],
  "date-trunc": [data, "DateTrunc"],
  "sql-pandas": [analysis, "SqlPandas"],
  "distribution": [analysis, "Distribution"],
  "ci-sampling": [analysis, "CiSampling"],
  "ab-test": [analysis, "AbTest"],
  "cohort-grid": [analysis, "CohortGrid"],
  "chart-choice": [analysis, "ChartChoice"],
  "missing-values": [analysis, "MissingValues"],
  "chart-makeover": [analysis, "ChartMakeover"],
  "dashboard-sketch": [analysis, "DashboardSketch"],
  "normal-forms": [engineering, "NormalForms"],
  "star-schema": [engineering, "StarSchema"],
  "scd": [engineering, "Scd"],
  "row-column": [engineering, "RowColumn"],
  "pipeline-dag": [engineering, "PipelineDag"],
  "stream-windows": [engineering, "StreamWindows"],
  "quality-checks": [engineering, "QualityChecks"],
  "is-pyramid": [systems, "IsPyramid"],
  "integration": [systems, "Integration"],
  "process-flow": [systems, "ProcessFlow"],
  "sdlc": [systems, "Sdlc"],
  "lineage": [systems, "Lineage"],
  "pseudonymise": [systems, "Pseudonymise"],
  "rbac-matrix": [systems, "RbacMatrix"],
};

const cache = new Map<string, ComponentType<Record<string, string>>>();
/** The component for a visual, or null for an unknown name. */
export function vizComponent(name: string): ComponentType<Record<string, string>> | null {
  const entry = TABLE[name];
  if (!entry) return null;
  if (!cache.has(name)) cache.set(name, lazy(() => entry[0]().then((m) => ({ default: m[entry[1]] }))));
  return cache.get(name)!;
}
