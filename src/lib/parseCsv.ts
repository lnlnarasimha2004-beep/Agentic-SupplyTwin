import type {
  DisruptionScenario,
  LocationNode,
  Route,
  SupplyChainData,
} from "../types/supply";

export type CsvRecord = Record<string, string>;

export type ParsedCsvRow = {
  rowNumber: number;
  values: string[];
};

export type ParsedCsvTable = {
  headers: string[];
  rows: ParsedCsvRow[];
};

export type SupplyChainCsvText = {
  locationsCsv: string;
  routesCsv: string;
  disruptionScenariosCsv: string;
};

export const LOCATION_COLUMNS = [
  "id",
  "name",
  "type",
  "city",
  "country",
  "lat",
  "lng",
  "capacity_per_week",
  "reliability",
] as const;

export const ROUTE_COLUMNS = [
  "route_id",
  "from_id",
  "to_id",
  "mode",
  "distance_km",
  "cost_usd_per_batch",
  "transit_days",
  "risk_score",
] as const;

export const DISRUPTION_SCENARIO_COLUMNS = [
  "scenario_id",
  "name",
  "category",
  "target_kind",
  "target",
  "effect",
  "cost_multiplier",
  "added_days",
  "description",
] as const;

const toNumber = (value: string): number => Number(value);

const rowToRecord = (headers: string[], row: ParsedCsvRow): CsvRecord => {
  return headers.reduce<CsvRecord>((record, header, index) => {
    record[header] = row.values[index] ?? "";
    return record;
  }, {});
};

export function parseCsv(csvText: string): string[][] {
  return parseCsvRows(csvText).map((row) => row.values);
}

export function parseCsvRows(csvText: string): ParsedCsvRow[] {
  const rows: ParsedCsvRow[] = [];
  let currentField = "";
  let currentRow: string[] = [];
  let inQuotes = false;
  let rowNumber = 1;
  let currentRowNumber = 1;
  let rowHasContent = false;

  const pushField = () => {
    currentRow.push(currentField.trim());
    currentField = "";
  };

  const pushRow = () => {
    pushField();
    if (rowHasContent || currentRow.some((value) => value.length > 0)) {
      rows.push({ rowNumber: currentRowNumber, values: currentRow });
    }
    currentRow = [];
    rowHasContent = false;
  };

  for (let index = 0; index < csvText.length; index += 1) {
    const char = csvText[index];
    const nextChar = csvText[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      rowHasContent = true;
      continue;
    }

    if (char === "," && !inQuotes) {
      pushField();
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      pushRow();
      if (char === "\r" && nextChar === "\n") {
        index += 1;
      }
      rowNumber += 1;
      currentRowNumber = rowNumber;
      continue;
    }

    if (char === "\n" || char === "\r") {
      rowNumber += 1;
    }

    currentField += char;
    if (!/\s/.test(char)) {
      rowHasContent = true;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0 || rowHasContent) {
    pushRow();
  }

  return rows;
}

export function parseCsvTable(csvText: string): ParsedCsvTable {
  const rows = parseCsvRows(csvText);
  const [headerRow, ...dataRows] = rows;

  return {
    headers: headerRow?.values ?? [],
    rows: dataRows,
  };
}

export function parseCsvRecords(csvText: string): CsvRecord[] {
  const table = parseCsvTable(csvText);
  return table.rows.map((row) => rowToRecord(table.headers, row));
}

export function loadLocationsCsv(csvText: string): LocationNode[] {
  return parseCsvRecords(csvText).map((record) => ({
    id: record.id,
    name: record.name,
    type: record.type,
    city: record.city,
    country: record.country,
    lat: toNumber(record.lat),
    lng: toNumber(record.lng),
    capacity_per_week: toNumber(record.capacity_per_week),
    reliability: toNumber(record.reliability),
  }));
}

export function loadRoutesCsv(csvText: string): Route[] {
  return parseCsvRecords(csvText).map((record) => ({
    route_id: record.route_id,
    from_id: record.from_id,
    to_id: record.to_id,
    mode: record.mode,
    distance_km: toNumber(record.distance_km),
    cost_usd_per_batch: toNumber(record.cost_usd_per_batch),
    transit_days: toNumber(record.transit_days),
    risk_score: toNumber(record.risk_score),
  }));
}

export function loadDisruptionScenariosCsv(
  csvText: string,
): DisruptionScenario[] {
  return parseCsvRecords(csvText).map((record) => ({
    scenario_id: record.scenario_id,
    name: record.name,
    category: record.category,
    target_kind: record.target_kind,
    target: record.target,
    effect: record.effect,
    cost_multiplier: toNumber(record.cost_multiplier),
    added_days: toNumber(record.added_days),
    description: record.description,
  }));
}

export function loadSupplyChainData({
  locationsCsv,
  routesCsv,
  disruptionScenariosCsv,
}: SupplyChainCsvText): SupplyChainData {
  return {
    locations: loadLocationsCsv(locationsCsv),
    routes: loadRoutesCsv(routesCsv),
    disruptionScenarios: loadDisruptionScenariosCsv(disruptionScenariosCsv),
  };
}
