import type {
  DisruptionScenario,
  LocationNode,
  Route,
  SupplyChainData,
} from "../types/supply";
import {
  DISRUPTION_SCENARIO_COLUMNS,
  LOCATION_COLUMNS,
  ParsedCsvRow,
  ROUTE_COLUMNS,
  SupplyChainCsvText,
  loadSupplyChainData,
  parseCsvTable,
} from "./parseCsv";

export type ValidationResult = {
  data: SupplyChainData;
  errors: string[];
};

export type ValidationIssue = {
  level: "error" | "warning";
  file: DatasetName;
  rowNumber?: number;
  message: string;
};

type DatasetName = "locations" | "routes" | "disruption_scenarios";

type NumberRule = {
  field: string;
  label: string;
  min?: number;
  max?: number;
};

const LOCATION_NUMBER_RULES: NumberRule[] = [
  { field: "lat", label: "lat", min: -90, max: 90 },
  { field: "lng", label: "lng", min: -180, max: 180 },
  { field: "capacity_per_week", label: "capacity_per_week", min: 0 },
  { field: "reliability", label: "reliability", min: 0, max: 1 },
];

const ROUTE_NUMBER_RULES: NumberRule[] = [
  { field: "distance_km", label: "distance_km", min: 0 },
  { field: "cost_usd_per_batch", label: "cost_usd_per_batch", min: 0 },
  { field: "transit_days", label: "transit_days", min: 0 },
  { field: "risk_score", label: "risk_score", min: 0, max: 1 },
];

const SCENARIO_NUMBER_RULES: NumberRule[] = [
  { field: "cost_multiplier", label: "cost_multiplier", min: 0 },
  { field: "added_days", label: "added_days", min: 0 },
];

const getValue = (headers: string[], row: ParsedCsvRow, field: string): string => {
  const index = headers.indexOf(field);
  return index >= 0 ? row.values[index] ?? "" : "";
};

const validateColumns = (
  datasetName: DatasetName,
  headers: string[],
  expectedColumns: readonly string[],
): string[] => {
  const errors: string[] = [];
  const headerSet = new Set(headers);

  for (const column of expectedColumns) {
    if (!headerSet.has(column)) {
      errors.push(`${datasetName}: missing column ${column}`);
    }
  }

  return errors;
};

const validateRequiredValues = (
  datasetName: DatasetName,
  headers: string[],
  rows: ParsedCsvRow[],
  expectedColumns: readonly string[],
): string[] => {
  const errors: string[] = [];

  for (const row of rows) {
    for (const column of expectedColumns) {
      if (!getValue(headers, row, column)) {
        errors.push(`${datasetName} row ${row.rowNumber}: missing ${column}`);
      }
    }
  }

  return errors;
};

const validateNumbers = (
  datasetName: DatasetName,
  headers: string[],
  rows: ParsedCsvRow[],
  rules: NumberRule[],
): string[] => {
  const errors: string[] = [];

  for (const row of rows) {
    for (const rule of rules) {
      const rawValue = getValue(headers, row, rule.field);
      const value = Number(rawValue);

      if (rawValue === "" || Number.isNaN(value)) {
        errors.push(`${datasetName} row ${row.rowNumber}: ${rule.label} must be a number`);
        continue;
      }

      if (rule.min !== undefined && value < rule.min) {
        errors.push(`${datasetName} row ${row.rowNumber}: ${rule.label} below ${rule.min}`);
      }

      if (rule.max !== undefined && value > rule.max) {
        errors.push(`${datasetName} row ${row.rowNumber}: ${rule.label} above ${rule.max}`);
      }
    }
  }

  return errors;
};

const validateDuplicateIds = <T>(
  datasetName: DatasetName,
  rows: T[],
  getId: (row: T) => string,
  idLabel: string,
): string[] => {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const id = getId(row);
    if (!id) continue;

    if (seen.has(id)) {
      errors.push(`${datasetName}: duplicate ${idLabel} ${id}`);
    } else {
      seen.add(id);
    }
  }

  return errors;
};

const validateRouteReferences = (
  routes: Route[],
  nodeIds: Set<string>,
): string[] => {
  const errors: string[] = [];

  routes.forEach((route, index) => {
    const rowNumber = index + 2;
    if (!nodeIds.has(route.from_id)) {
      errors.push(`routes row ${rowNumber}: unknown node ${route.from_id}`);
    }
    if (!nodeIds.has(route.to_id)) {
      errors.push(`routes row ${rowNumber}: unknown node ${route.to_id}`);
    }
  });

  return errors;
};

const validateScenarioTargets = (
  scenarios: DisruptionScenario[],
  nodeIds: Set<string>,
  routeEdges: Set<string>,
  routeModes: Set<string>,
): string[] => {
  const errors: string[] = [];

  scenarios.forEach((scenario, index) => {
    const rowNumber = index + 2;
    const targets = scenario.target
      .split(";")
      .map((target) => target.trim())
      .filter(Boolean);

    if (scenario.target_kind === "node") {
      for (const target of targets) {
        if (!nodeIds.has(target)) {
          errors.push(`disruption_scenarios row ${rowNumber}: unknown node ${target}`);
        }
      }
    }

    if (scenario.target_kind === "edge") {
      for (const target of targets) {
        if (!routeEdges.has(target)) {
          errors.push(`disruption_scenarios row ${rowNumber}: unknown edge ${target}`);
        }
      }
    }

    if (scenario.target_kind === "mode") {
      for (const target of targets) {
        if (!routeModes.has(target)) {
          errors.push(`disruption_scenarios row ${rowNumber}: unknown mode ${target}`);
        }
      }
    }
  });

  return errors;
};

const issueText = (issue: ValidationIssue) => {
  const row = issue.rowNumber ? ` row ${issue.rowNumber}` : "";
  return `${issue.file}${row}: ${issue.message}`;
};

export function validateSupplyChainDataDetailed(
  data: SupplyChainData,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const nodeIds = new Set<string>();
  const routeIds = new Set<string>();
  const scenarioIds = new Set<string>();

  data.locations.forEach((location, index) => {
    const rowNumber = index + 2;
    if (!location.id) {
      issues.push({ level: "error", file: "locations", rowNumber, message: "missing id" });
    } else if (nodeIds.has(location.id)) {
      issues.push({
        level: "error",
        file: "locations",
        rowNumber,
        message: `duplicate id ${location.id}`,
      });
    } else {
      nodeIds.add(location.id);
    }

    if (!location.name) {
      issues.push({ level: "error", file: "locations", rowNumber, message: "missing name" });
    }
    if (!location.type) {
      issues.push({ level: "error", file: "locations", rowNumber, message: "missing type" });
    }

    if (!Number.isFinite(location.lat) || !Number.isFinite(location.lng)) {
      issues.push({
        level: "warning",
        file: "locations",
        rowNumber,
        message: "missing coordinates; map view will not show this node by latitude/longitude",
      });
    } else {
      if (location.lat < -90 || location.lat > 90) {
        issues.push({
          level: "error",
          file: "locations",
          rowNumber,
          message: "lat out of range",
        });
      }
      if (location.lng < -180 || location.lng > 180) {
        issues.push({
          level: "error",
          file: "locations",
          rowNumber,
          message: "lng out of range",
        });
      }
    }

    if (!Number.isFinite(location.capacity_per_week) || location.capacity_per_week < 0) {
      issues.push({
        level: "error",
        file: "locations",
        rowNumber,
        message: "capacity_per_week must be 0 or greater",
      });
    }
    if (
      !Number.isFinite(location.reliability) ||
      location.reliability < 0 ||
      location.reliability > 1
    ) {
      issues.push({
        level: "error",
        file: "locations",
        rowNumber,
        message: "reliability must be between 0 and 1",
      });
    }
  });

  data.routes.forEach((route, index) => {
    const rowNumber = index + 2;
    if (!route.route_id) {
      issues.push({ level: "error", file: "routes", rowNumber, message: "missing route_id" });
    } else if (routeIds.has(route.route_id)) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: `duplicate route_id ${route.route_id}`,
      });
    } else {
      routeIds.add(route.route_id);
    }

    if (!nodeIds.has(route.from_id)) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: `unknown node ${route.from_id}`,
      });
    }
    if (!nodeIds.has(route.to_id)) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: `unknown node ${route.to_id}`,
      });
    }
    if (!Number.isFinite(route.distance_km) || route.distance_km < 0) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: "distance_km must be 0 or greater",
      });
    }
    if (!Number.isFinite(route.cost_usd_per_batch) || route.cost_usd_per_batch < 0) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: "cost_usd_per_batch must be 0 or greater",
      });
    }
    if (!Number.isFinite(route.transit_days) || route.transit_days < 0) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: "transit_days must be 0 or greater",
      });
    }
    if (!Number.isFinite(route.risk_score) || route.risk_score < 0 || route.risk_score > 1) {
      issues.push({
        level: "error",
        file: "routes",
        rowNumber,
        message: "risk_score must be between 0 and 1",
      });
    }
  });

  const routeEdges = new Set(
    data.routes.map((route) => `${route.from_id}>${route.to_id}`),
  );
  const routeModes = new Set(data.routes.map((route) => route.mode));

  data.disruptionScenarios.forEach((scenario, index) => {
    const rowNumber = index + 2;
    if (!scenario.scenario_id) {
      issues.push({
        level: "error",
        file: "disruption_scenarios",
        rowNumber,
        message: "missing scenario_id",
      });
    } else if (scenarioIds.has(scenario.scenario_id)) {
      issues.push({
        level: "error",
        file: "disruption_scenarios",
        rowNumber,
        message: `duplicate scenario_id ${scenario.scenario_id}`,
      });
    } else {
      scenarioIds.add(scenario.scenario_id);
    }

    const targets = scenario.target
      .split(";")
      .map((target) => target.trim())
      .filter(Boolean);

    if (scenario.target_kind === "node") {
      for (const target of targets) {
        if (!nodeIds.has(target)) {
          issues.push({
            level: "error",
            file: "disruption_scenarios",
            rowNumber,
            message: `unknown node ${target}`,
          });
        }
      }
    }
    if (scenario.target_kind === "edge") {
      for (const target of targets) {
        if (!routeEdges.has(target)) {
          issues.push({
            level: "error",
            file: "disruption_scenarios",
            rowNumber,
            message: `unknown edge ${target}`,
          });
        }
      }
    }
    if (scenario.target_kind === "mode") {
      for (const target of targets) {
        if (!routeModes.has(target)) {
          issues.push({
            level: "error",
            file: "disruption_scenarios",
            rowNumber,
            message: `unknown mode ${target}`,
          });
        }
      }
    }
  });

  return issues;
}

export function validateSupplyChainData(data: SupplyChainData): string[] {
  const errors = validateSupplyChainDataDetailed(data)
    .filter((issue) => issue.level === "error")
    .map(issueText);
  const legacyErrors: string[] = [];
  const nodeIds = new Set(data.locations.map((location) => location.id));
  const routeEdges = new Set(
    data.routes.map((route) => `${route.from_id}>${route.to_id}`),
  );
  const routeModes = new Set(data.routes.map((route) => route.mode));

  legacyErrors.push(
    ...validateDuplicateIds<LocationNode>(
      "locations",
      data.locations,
      (location) => location.id,
      "id",
    ),
    ...validateDuplicateIds<Route>(
      "routes",
      data.routes,
      (route) => route.route_id,
      "route_id",
    ),
    ...validateDuplicateIds<DisruptionScenario>(
      "disruption_scenarios",
      data.disruptionScenarios,
      (scenario) => scenario.scenario_id,
      "scenario_id",
    ),
    ...validateRouteReferences(data.routes, nodeIds),
    ...validateScenarioTargets(
      data.disruptionScenarios,
      nodeIds,
      routeEdges,
      routeModes,
    ),
  );

  return [...new Set([...errors, ...legacyErrors])];
}

export function validateSupplyChainCsv({
  locationsCsv,
  routesCsv,
  disruptionScenariosCsv,
}: SupplyChainCsvText): ValidationResult {
  const locationsTable = parseCsvTable(locationsCsv);
  const routesTable = parseCsvTable(routesCsv);
  const scenariosTable = parseCsvTable(disruptionScenariosCsv);
  const data = loadSupplyChainData({
    locationsCsv,
    routesCsv,
    disruptionScenariosCsv,
  });

  const errors = [
    ...validateColumns("locations", locationsTable.headers, LOCATION_COLUMNS),
    ...validateColumns("routes", routesTable.headers, ROUTE_COLUMNS),
    ...validateColumns(
      "disruption_scenarios",
      scenariosTable.headers,
      DISRUPTION_SCENARIO_COLUMNS,
    ),
    ...validateRequiredValues(
      "locations",
      locationsTable.headers,
      locationsTable.rows,
      LOCATION_COLUMNS,
    ),
    ...validateRequiredValues(
      "routes",
      routesTable.headers,
      routesTable.rows,
      ROUTE_COLUMNS,
    ),
    ...validateRequiredValues(
      "disruption_scenarios",
      scenariosTable.headers,
      scenariosTable.rows,
      DISRUPTION_SCENARIO_COLUMNS,
    ),
    ...validateNumbers(
      "locations",
      locationsTable.headers,
      locationsTable.rows,
      LOCATION_NUMBER_RULES,
    ),
    ...validateNumbers("routes", routesTable.headers, routesTable.rows, ROUTE_NUMBER_RULES),
    ...validateNumbers(
      "disruption_scenarios",
      scenariosTable.headers,
      scenariosTable.rows,
      SCENARIO_NUMBER_RULES,
    ),
    ...validateSupplyChainData(data),
  ];

  return { data, errors };
}
