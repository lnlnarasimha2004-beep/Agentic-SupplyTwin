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

if (result.errors.length > 0) {
  for (const error of result.errors) {
    console.error(`- ${error}`);
  }
  process.exitCode = 1;
}
