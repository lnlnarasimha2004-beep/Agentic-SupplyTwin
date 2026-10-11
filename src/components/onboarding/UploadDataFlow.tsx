import { AlertCircle, ArrowLeft, CheckCircle2, FileText } from "lucide-react";
import { ChangeEvent, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAppContext } from "../../context/AppContext";
import { parseCsvTable, ParsedCsvTable } from "../../lib/parseCsv";
import { validateSupplyChainDataDetailed, ValidationIssue } from "../../lib/validate";
import type { DisruptionScenario, LocationNode, Route, SupplyChainData } from "../../types/supply";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;
const ALLOWED_TYPES = ["supplier", "port", "factory", "warehouse", "retailer"] as const;

type FileKey = "locations" | "routes" | "scenarios";
type Mapping = Record<string, string>;
type TypeMapping = Record<string, string>;

type LoadedCsv = {
  name: string;
  table: ParsedCsvTable;
};

const LOCATION_FIELDS = [
  { key: "id", label: "id", required: true },
  { key: "name", label: "name", required: true },
  { key: "type", label: "type", required: true },
  { key: "city", label: "city", required: false },
  { key: "country", label: "country", required: false },
  { key: "lat", label: "lat", required: false },
  { key: "lng", label: "lng", required: false },
  { key: "capacity_per_week", label: "capacity_per_week", required: false },
  { key: "reliability", label: "reliability", required: false },
];

const ROUTE_FIELDS = [
  { key: "route_id", label: "route_id", required: false },
  { key: "from_id", label: "from_id", required: true },
  { key: "to_id", label: "to_id", required: true },
  { key: "mode", label: "mode", required: false },
  { key: "distance_km", label: "distance_km", required: false },
  { key: "cost_usd_per_batch", label: "cost_usd_per_batch", required: true },
  { key: "transit_days", label: "transit_days", required: true },
  { key: "risk_score", label: "risk_score", required: false },
];

const SCENARIO_FIELDS = [
  { key: "scenario_id", label: "scenario_id", required: true },
  { key: "name", label: "name", required: true },
  { key: "category", label: "category", required: true },
  { key: "target_kind", label: "target_kind", required: true },
  { key: "target", label: "target", required: true },
  { key: "effect", label: "effect", required: true },
  { key: "cost_multiplier", label: "cost_multiplier", required: true },
  { key: "added_days", label: "added_days", required: true },
  { key: "description", label: "description", required: false },
];

const SYNONYMS: Record<string, string[]> = {
  id: ["id", "nodeid", "node", "locationid", "facilityid"],
  name: ["name", "locationname", "facility", "facilityname"],
  type: ["type", "nodetype", "category", "nodecategory", "facilitytype"],
  city: ["city", "town"],
  country: ["country", "nation"],
  lat: ["lat", "latitude"],
  lng: ["lng", "lon", "long", "longitude"],
  capacity_per_week: ["capacityperweek", "capacity", "weeklycapacity"],
  reliability: ["reliability", "reliabilityscore", "uptime"],
  route_id: ["routeid", "id", "laneid", "edgeid"],
  from_id: ["fromid", "from", "origin", "source", "sourceid"],
  to_id: ["toid", "to", "destination", "dest", "destinationid", "target"],
  mode: ["mode", "transportmode", "shippingmode"],
  distance_km: ["distancekm", "distance", "kilometers", "km"],
  cost_usd_per_batch: ["costusdbatch", "costusdperbatch", "cost", "price", "freightcost", "freightprice"],
  transit_days: ["transitdays", "transit", "leadtime", "leadtimedays", "days", "duration"],
  risk_score: ["riskscore", "risk"],
  scenario_id: ["scenarioid", "id", "disruptionid"],
  category: ["category", "eventtype"],
  target_kind: ["targetkind", "targettype", "scope"],
  target: ["target", "affected", "affectedid"],
  effect: ["effect", "impact"],
  cost_multiplier: ["costmultiplier", "multiplier", "costimpact"],
  added_days: ["addeddays", "delay", "delaydays"],
  description: ["description", "notes", "details"],
};

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const valueAt = (table: ParsedCsvTable, rowIndex: number, column: string) => {
  const index = table.headers.indexOf(column);
  return index >= 0 ? table.rows[rowIndex]?.values[index] ?? "" : "";
};
const numberOr = (value: string, fallback: number) => value.trim() === "" ? fallback : Number(value);
const maybeNumber = (value: string) => value.trim() === "" ? Number.NaN : Number(value);

const guessMapping = (headers: string[], fields: { key: string }[]): Mapping => {
  const normalizedHeaders = headers.map((header) => ({ header, normalized: normalize(header) }));
  return fields.reduce<Mapping>((mapping, field) => {
    const guesses = SYNONYMS[field.key] ?? [field.key];
    const match = normalizedHeaders.find((candidate) =>
      guesses.some((guess) => candidate.normalized === normalize(guess)),
    );
    mapping[field.key] = match?.header ?? "";
    return mapping;
  }, {});
};

const issueText = (issue: ValidationIssue) => {
  const row = issue.rowNumber ? ` row ${issue.rowNumber}` : "";
  return `${issue.file}${row}: ${issue.message}`;
};

const readCsvFile = async (file: File): Promise<LoadedCsv> => {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    throw new Error(`${file.name}: CSV files only for now.`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`${file.name}: file is larger than 5 MB.`);
  }
  const text = await file.text();
  const table = parseCsvTable(text);
  if (table.rows.length > MAX_ROWS) {
    throw new Error(`${file.name}: more than 5000 rows.`);
  }
  return { name: file.name, table };
};

function MappingSection({
  title,
  file,
  fields,
  mapping,
  onChange,
}: {
  title: string;
  file: LoadedCsv;
  fields: { key: string; label: string; required: boolean }[];
  mapping: Mapping;
  onChange: (mapping: Mapping) => void;
}) {
  return (
    <section className="glass rounded-2xl p-4 border border-white/10">
      <h3 className="text-sm font-bold text-white mb-1">{title}</h3>
      <p className="text-xs text-gray-500 mb-4">{file.name}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {fields.map((field) => (
          <label key={field.key} className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              {field.label}{field.required ? " *" : ""}
            </span>
            <select
              value={mapping[field.key] ?? ""}
              onChange={(event) => onChange({ ...mapping, [field.key]: event.target.value })}
              className="w-full h-11 min-h-[44px] bg-white/5 border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-brand-blue/50"
            >
              <option className="bg-neutral-900" value="">Not mapped</option>
              {file.table.headers.map((header) => (
                <option key={header} className="bg-neutral-900" value={header}>{header}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}

function FileInput({
  label,
  required,
  file,
  onFile,
}: {
  label: string;
  required?: boolean;
  file: LoadedCsv | null;
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="glass rounded-2xl p-4 border border-white/10 hover:border-brand-blue/40 transition-colors cursor-pointer">
      <input type="file" accept=".csv" onChange={onFile} className="hidden" />
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-purple/10 border border-brand-purple/20 flex items-center justify-center text-brand-purple">
          <FileText className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white">{label}{required ? " *" : ""}</p>
          <p className="text-xs text-gray-500 truncate">{file ? file.name : "Choose CSV, max 5 MB"}</p>
        </div>
      </div>
    </label>
  );
}

export default function UploadDataFlow({ onBack }: { onBack: () => void }) {
  const { loadSupplyData } = useAppContext();
  const navigate = useNavigate();
  const [files, setFiles] = useState<Record<FileKey, LoadedCsv | null>>({
    locations: null,
    routes: null,
    scenarios: null,
  });
  const [mappings, setMappings] = useState<Record<FileKey, Mapping>>({
    locations: {},
    routes: {},
    scenarios: {},
  });
  const [typeMapping, setTypeMapping] = useState<TypeMapping>({});

  const setFile = (key: FileKey, fields: { key: string }[]) => async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const loaded = await readCsvFile(file);
      setFiles((current) => ({ ...current, [key]: loaded }));
      setMappings((current) => ({
        ...current,
        [key]: guessMapping(loaded.table.headers, fields),
      }));
      toast.success(`${file.name} loaded for mapping.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read CSV file.");
    }
  };

  const mappedData = useMemo<SupplyChainData | null>(() => {
    if (!files.locations || !files.routes) return null;

    const locations: LocationNode[] = files.locations.table.rows.map((_, index) => {
      const sourceType = valueAt(files.locations!.table, index, mappings.locations.type);
      const normalizedType = sourceType.trim().toLowerCase();
      const mappedType = typeMapping[normalizedType] ?? normalizedType;
      return {
        id: valueAt(files.locations!.table, index, mappings.locations.id),
        name: valueAt(files.locations!.table, index, mappings.locations.name),
        type: mappedType,
        city: valueAt(files.locations!.table, index, mappings.locations.city),
        country: valueAt(files.locations!.table, index, mappings.locations.country),
        lat: maybeNumber(valueAt(files.locations!.table, index, mappings.locations.lat)),
        lng: maybeNumber(valueAt(files.locations!.table, index, mappings.locations.lng)),
        capacity_per_week: numberOr(valueAt(files.locations!.table, index, mappings.locations.capacity_per_week), 0),
        reliability: numberOr(valueAt(files.locations!.table, index, mappings.locations.reliability), 0.9),
      };
    });

    const routes: Route[] = files.routes.table.rows.map((_, index) => ({
      route_id: valueAt(files.routes!.table, index, mappings.routes.route_id) || `R${index + 1}`,
      from_id: valueAt(files.routes!.table, index, mappings.routes.from_id),
      to_id: valueAt(files.routes!.table, index, mappings.routes.to_id),
      mode: valueAt(files.routes!.table, index, mappings.routes.mode) || "road",
      distance_km: numberOr(valueAt(files.routes!.table, index, mappings.routes.distance_km), 0),
      cost_usd_per_batch: maybeNumber(valueAt(files.routes!.table, index, mappings.routes.cost_usd_per_batch)),
      transit_days: maybeNumber(valueAt(files.routes!.table, index, mappings.routes.transit_days)),
      risk_score: numberOr(valueAt(files.routes!.table, index, mappings.routes.risk_score), 0.1),
    }));

    const disruptionScenarios: DisruptionScenario[] = files.scenarios
      ? files.scenarios.table.rows.map((_, index) => ({
          scenario_id: valueAt(files.scenarios!.table, index, mappings.scenarios.scenario_id),
          name: valueAt(files.scenarios!.table, index, mappings.scenarios.name),
          category: valueAt(files.scenarios!.table, index, mappings.scenarios.category),
          target_kind: valueAt(files.scenarios!.table, index, mappings.scenarios.target_kind),
          target: valueAt(files.scenarios!.table, index, mappings.scenarios.target),
          effect: valueAt(files.scenarios!.table, index, mappings.scenarios.effect),
          cost_multiplier: numberOr(valueAt(files.scenarios!.table, index, mappings.scenarios.cost_multiplier), 1),
          added_days: numberOr(valueAt(files.scenarios!.table, index, mappings.scenarios.added_days), 0),
          description: valueAt(files.scenarios!.table, index, mappings.scenarios.description),
        }))
      : [];

    return { locations, routes, disruptionScenarios };
  }, [files, mappings, typeMapping]);

  const unknownTypes = useMemo(() => {
    if (!files.locations) return [];
    const values = files.locations.table.rows
      .map((_, index) => valueAt(files.locations!.table, index, mappings.locations.type).trim().toLowerCase())
      .filter(Boolean)
      .filter((type) => !ALLOWED_TYPES.includes(type as (typeof ALLOWED_TYPES)[number]));
    return [...new Set(values)];
  }, [files.locations, mappings.locations.type]);

  const mappingErrors = useMemo<ValidationIssue[]>(() => {
    const issues: ValidationIssue[] = [];
    if (!files.locations) {
      issues.push({ level: "error", file: "locations", message: "locations file is required" });
    }
    if (!files.routes) {
      issues.push({ level: "error", file: "routes", message: "routes file is required" });
    }
    for (const field of LOCATION_FIELDS.filter((field) => field.required)) {
      if (!mappings.locations[field.key]) {
        issues.push({ level: "error", file: "locations", message: `missing mapping for ${field.key}` });
      }
    }
    for (const field of ROUTE_FIELDS.filter((field) => field.required)) {
      if (!mappings.routes[field.key]) {
        issues.push({ level: "error", file: "routes", message: `missing mapping for ${field.key}` });
      }
    }
    if (files.scenarios) {
      for (const field of SCENARIO_FIELDS.filter((field) => field.required)) {
        if (!mappings.scenarios[field.key]) {
          issues.push({ level: "error", file: "disruption_scenarios", message: `missing mapping for ${field.key}` });
        }
      }
    }
    for (const type of unknownTypes) {
      if (!typeMapping[type]) {
        issues.push({ level: "error", file: "locations", message: `map node type "${type}"` });
      }
    }
    return issues;
  }, [files, mappings, typeMapping, unknownTypes]);

  const validationIssues = mappedData ? validateSupplyChainDataDetailed(mappedData) : [];
  const allIssues = [...mappingErrors, ...validationIssues];
  const errors = allIssues.filter((issue) => issue.level === "error");
  const warnings = allIssues.filter((issue) => issue.level === "warning");

  const previewLocations = mappedData?.locations.slice(0, 5) ?? [];
  const previewRoutes = mappedData?.routes.slice(0, 5) ?? [];

  const loadData = () => {
    if (!mappedData || errors.length > 0) return;
    loadSupplyData(mappedData, "upload");
    toast.success("Uploaded dataset loaded.");
    navigate("/app");
  };

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="text-xs font-bold text-gray-400 hover:text-white flex items-center gap-2 min-h-[44px] py-2 cursor-pointer">
        <ArrowLeft className="w-4 h-4" />
        Back to options
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <FileInput label="Locations CSV" required file={files.locations} onFile={setFile("locations", LOCATION_FIELDS)} />
        <FileInput label="Routes CSV" required file={files.routes} onFile={setFile("routes", ROUTE_FIELDS)} />
        <FileInput label="Scenarios CSV" file={files.scenarios} onFile={setFile("scenarios", SCENARIO_FIELDS)} />
      </div>

      {files.locations && (
        <MappingSection title="Map locations columns" file={files.locations} fields={LOCATION_FIELDS} mapping={mappings.locations} onChange={(mapping) => setMappings((current) => ({ ...current, locations: mapping }))} />
      )}
      {files.routes && (
        <MappingSection title="Map routes columns" file={files.routes} fields={ROUTE_FIELDS} mapping={mappings.routes} onChange={(mapping) => setMappings((current) => ({ ...current, routes: mapping }))} />
      )}
      {files.scenarios && (
        <MappingSection title="Map disruption scenario columns" file={files.scenarios} fields={SCENARIO_FIELDS} mapping={mappings.scenarios} onChange={(mapping) => setMappings((current) => ({ ...current, scenarios: mapping }))} />
      )}

      {unknownTypes.length > 0 && (
        <section className="glass rounded-2xl p-4 border border-white/10">
          <h3 className="text-sm font-bold text-white mb-3">Map node type values</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unknownTypes.map((type) => (
              <label key={type} className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{type}</span>
                <select
                  value={typeMapping[type] ?? ""}
                  onChange={(event) => setTypeMapping((current) => ({ ...current, [type]: event.target.value }))}
                  className="w-full h-11 min-h-[44px] bg-white/5 border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-brand-blue/50"
                >
                  <option className="bg-neutral-900" value="">Choose type</option>
                  {ALLOWED_TYPES.map((allowedType) => (
                    <option key={allowedType} className="bg-neutral-900" value={allowedType}>{allowedType}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-4 border border-white/10">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            Errors
          </h3>
          {errors.length === 0 ? (
            <p className="text-xs text-green-400 flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> No blocking errors.</p>
          ) : (
            <ul className="space-y-2 text-xs text-red-300">
              {errors.map((issue, index) => <li key={`${issueText(issue)}-${index}`}>{issueText(issue)}</li>)}
            </ul>
          )}
        </div>
        <div className="glass rounded-2xl p-4 border border-white/10">
          <h3 className="text-sm font-bold text-white mb-3">Warnings</h3>
          {warnings.length === 0 ? (
            <p className="text-xs text-gray-400">No warnings.</p>
          ) : (
            <ul className="space-y-2 text-xs text-yellow-300">
              {warnings.map((issue, index) => <li key={`${issueText(issue)}-${index}`}>{issueText(issue)}</li>)}
            </ul>
          )}
        </div>
      </section>

      {mappedData && (
        <section className="glass rounded-2xl p-4 border border-white/10">
          <h3 className="text-sm font-bold text-white mb-3">Preview first 5 mapped rows</h3>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="min-w-[520px] w-full text-xs text-left">
                <thead className="text-gray-500 uppercase">
                  <tr><th className="p-2">id</th><th className="p-2">name</th><th className="p-2">type</th><th className="p-2">lat</th><th className="p-2">lng</th></tr>
                </thead>
                <tbody>
                  {previewLocations.map((row) => (
                    <tr key={row.id} className="border-t border-white/5">
                      <td className="p-2">{row.id}</td><td className="p-2">{row.name}</td><td className="p-2">{row.type}</td><td className="p-2">{Number.isFinite(row.lat) ? row.lat : ""}</td><td className="p-2">{Number.isFinite(row.lng) ? row.lng : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="min-w-[520px] w-full text-xs text-left">
                <thead className="text-gray-500 uppercase">
                  <tr><th className="p-2">route_id</th><th className="p-2">from</th><th className="p-2">to</th><th className="p-2">cost</th><th className="p-2">days</th></tr>
                </thead>
                <tbody>
                  {previewRoutes.map((row) => (
                    <tr key={row.route_id} className="border-t border-white/5">
                      <td className="p-2">{row.route_id}</td><td className="p-2">{row.from_id}</td><td className="p-2">{row.to_id}</td><td className="p-2">{row.cost_usd_per_batch}</td><td className="p-2">{row.transit_days}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <button
        onClick={loadData}
        disabled={!mappedData || errors.length > 0}
        className="w-full h-12 min-h-[48px] bg-brand-blue hover:bg-brand-blue/90 disabled:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-2xl font-bold transition-all cursor-pointer"
      >
        Load into dashboard
      </button>
    </div>
  );
}
