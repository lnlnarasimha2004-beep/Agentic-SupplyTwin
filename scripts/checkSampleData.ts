import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateSupplyChainCsv } from "../src/lib/validate";

const dataDir = resolve(process.cwd(), "public", "data");

const result = validateSupplyChainCsv({
  locationsCsv: readFileSync(resolve(dataDir, "locations.csv"), "utf8"),
  routesCsv: readFileSync(resolve(dataDir, "routes.csv"), "utf8"),
  disruptionScenariosCsv: readFileSync(
    resolve(dataDir, "disruption_scenarios.csv"),
    "utf8",
  ),
});

console.log(
  `Loaded ${result.data.locations.length} locations, ${result.data.routes.length} routes, ${result.data.disruptionScenarios.length} disruption scenarios.`,
);
console.log(`Validation errors: ${result.errors.length}`);

if (
  result.data.locations.length !== 23 ||
  result.data.routes.length !== 48 ||
  result.data.disruptionScenarios.length !== 8
) {
  console.error(
    `Expected 23 locations, 48 routes, 8 scenarios; got ${result.data.locations.length}, ${result.data.routes.length}, ${result.data.disruptionScenarios.length}`,
  );
  process.exitCode = 1;
}

if (result.errors.length > 0) {
  for (const error of result.errors) {
    console.error(`- ${error}`);
  }
  process.exitCode = 1;
}
