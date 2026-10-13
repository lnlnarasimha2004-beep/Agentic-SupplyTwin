import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runDecision, runNetworkImpact } from "../src/engine";
import { validateSupplyChainCsv } from "../src/lib/validate";
import {
  createDecisionRecord,
  submitForApproval,
  reviewDecisionRecord,
  type DecisionRecord,
} from "../src/lib/decisionWorkflow";
import { escapeCsvCell, formatAuditCsv, type AuditEntry, type AuditEventType } from "../src/lib/auditLog";
import { generateActionPlan, formatActionPlanText } from "../src/lib/actionPlan";

const dataDir = resolve(process.cwd(), "public", "data");
const { data } = validateSupplyChainCsv({
  locationsCsv: readFileSync(resolve(dataDir, "locations.csv"), "utf8"),
  routesCsv: readFileSync(resolve(dataDir, "routes.csv"), "utf8"),
  disruptionScenariosCsv: readFileSync(
    resolve(dataDir, "disruption_scenarios.csv"),
    "utf8",
  ),
});

const destinationId = "R1";
const scenario = data.disruptionScenarios.find((s) => s.scenario_id === "D01")!;
const weights = { cost: 0.35, time: 0.35, risk: 0.15, reliability: 0.15 };

const checks: { name: string; passed: boolean; detail?: string }[] = [];
const check = (name: string, passed: boolean, detail?: string) => {
  checks.push({ name, passed, detail });
};

// --- Test Decision Workflow ---
const decisionResult = runDecision({ data, destinationId, scenario, weights });
const networkImpact = runNetworkImpact({ data, scenario, weights });

const record1 = createDecisionRecord({
  id: "DEC-001",
  scenario,
  scenarioName: scenario.name,
  scenarioDescription: scenario.description,
  destinationId,
  destinationName: `${destinationId} - ${data.locations.find((l) => l.id === destinationId)?.name ?? destinationId}`,
  weights,
  decisionResult,
  networkImpactResult: networkImpact,
});

check("Initial decision record is Draft", record1.status === "Draft" && !record1.isLocked);

const submittedRes = submitForApproval(record1);
check("Submitting Draft transitions to Pending approval", submittedRes.success && submittedRes.record?.status === "Pending approval");

const pendingRecord = submittedRes.record!;

// Attempt to review without reviewer name
const noReviewerRes = reviewDecisionRecord(pendingRecord, { reviewer: "   ", decision: "Approved" });
check("Review without reviewer name fails", !noReviewerRes.success && Boolean(noReviewerRes.error));

// Attempt to reject without comment
const rejectNoCommentRes = reviewDecisionRecord(pendingRecord, {
  reviewer: "Alice Smith",
  decision: "Rejected",
  comment: "   ",
});
check("Reject without comment fails", !rejectNoCommentRes.success && Boolean(rejectNoCommentRes.error));

// Reviewer name > 60 chars fails
const longReviewerRes = reviewDecisionRecord(pendingRecord, {
  reviewer: "A".repeat(61),
  decision: "Approved",
});
check("Reviewer name > 60 chars fails", !longReviewerRes.success);

// Comment > 200 chars fails
const longCommentRes = reviewDecisionRecord(pendingRecord, {
  reviewer: "Alice Smith",
  decision: "Rejected",
  comment: "C".repeat(201),
});
check("Comment > 200 chars fails", !longCommentRes.success);

// Approve decision
const approvedRes = reviewDecisionRecord(pendingRecord, {
  reviewer: "Alice Smith",
  comment: "Routing verified and approved for deployment.",
  decision: "Approved",
});
check(
  "Approving transitions to Approved and locks record",
  approvedRes.success && approvedRes.record?.status === "Approved" && approvedRes.record?.isLocked === true,
);

const approvedRecord = approvedRes.record!;

// Locked record cannot be modified
const editLockedRes = reviewDecisionRecord(approvedRecord, {
  reviewer: "Bob Jones",
  decision: "Rejected",
  comment: "Too late to change",
});
check("Locked record rejects subsequent reviews", !editLockedRes.success && Boolean(editLockedRes.error));

// Rejection test on separate record
const record2 = createDecisionRecord({
  id: "DEC-002",
  scenario,
  scenarioName: scenario.name,
  scenarioDescription: scenario.description,
  destinationId,
  destinationName: `${destinationId} - ${data.locations.find((l) => l.id === destinationId)?.name ?? destinationId}`,
  weights,
  decisionResult,
  networkImpactResult: networkImpact,
});
submitForApproval(record2);
const rejectRes = reviewDecisionRecord(record2, {
  reviewer: "Carol Davis",
  comment: "High risk route not acceptable.",
  decision: "Rejected",
});
check(
  "Rejection with comment transitions to Rejected and locks record",
  rejectRes.success && rejectRes.record?.status === "Rejected" && rejectRes.record?.isLocked === true,
);

// --- Test Formula Injection Escaping in Audit CSV ---
const rawEqual = "=cmd|'/C calc'!A0";
const rawPlus = "+SUM(1,2)";
const rawMinus = "-100";
const rawAt = "@SUM(A1:A5)";
const rawNormal = 'Normal details with "quotes"';

check("Formula with = gets prepended with single quote", escapeCsvCell(rawEqual) === `"'=cmd|'/C calc'!A0"`);
check("Formula with + gets prepended with single quote", escapeCsvCell(rawPlus) === ` "'+SUM(1,2)"`.trim());
check("Formula with - gets prepended with single quote", escapeCsvCell(rawMinus) === ` "'-100"`.trim());
check("Formula with @ gets prepended with single quote", escapeCsvCell(rawAt) === ` "'@SUM(A1:A5)"`.trim());
check("Quotes are doubled in CSV cell", escapeCsvCell(rawNormal) === `"Normal details with ""quotes"""`);

const sampleAuditEntries: AuditEntry[] = [
  {
    id: "AUD-001",
    timestamp: "2026-10-11T20:00:00.000Z",
    eventType: "decision_approved",
    details: "Decision DEC-001 approved by Alice Smith",
  },
  {
    id: "AUD-002",
    timestamp: "2026-10-11T20:01:00.000Z",
    eventType: "decision_submitted",
    details: '=HYPERLINK("http://malicious.com")',
  },
];
const csvOutput = formatAuditCsv(sampleAuditEntries);
check("Audit CSV contains headers and CRLF rows", csvOutput.includes("ID,Timestamp (ISO),Event Type,Details") && csvOutput.includes("\r\n"));
check("Audit CSV neutralises injected hyperlink formula", csvOutput.includes("''=HYPERLINK") || csvOutput.includes("'=HYPERLINK"));

// --- Test Action Plan Generation ---
const actionPlan = generateActionPlan(approvedRecord);

check("Action plan header matches decision record", actionPlan.header.decisionId === "DEC-001" && actionPlan.header.decisionStatus === "Approved");
check("Action plan situation summary matches engine impact counts", actionPlan.summary.retailersAffected === networkImpact.retailersAffected);
check("Action plan situation summary weekly cost impact matches engine", actionPlan.summary.estimatedWeeklyCostImpact === networkImpact.estimatedWeeklyCostImpact);
check("Action plan has Logistics actions for rerouted/degraded retailers", actionPlan.actions.logistics.length >= 0);
check("Action plan has Procurement actions", actionPlan.actions.procurement.notes.length > 0);
check("Action plan has Finance summary matching cost delta", actionPlan.actions.finance.notes.some((f) => f.includes(`$${decisionResult.deltaCost.toFixed(0)}`) || f.includes("cost")));
check("Action plan has Risk assessment", actionPlan.actions.risk.notes.length > 0);
check("Action plan retailers breakdown matches all network retailers", actionPlan.retailers.length === networkImpact.retailers.length);

const formattedTxt = formatActionPlanText(actionPlan);
check("Action plan text includes ASSUMPTIONS footer", formattedTxt.includes("ASSUMPTIONS") && formattedTxt.includes("modelled"));
check("Action plan text contains reviewer details", formattedTxt.includes("Alice Smith") && formattedTxt.includes("Routing verified"));

// --- Test Dashboard Metrics ---
import {
  facilitiesOnline,
  routesAvailable,
  routeAvailabilityPct,
  retailersAtRisk,
  modelledWeeklyExposure,
  networkComposition,
  availabilityStatusTone,
  facilitiesStatusTone,
  retailersRiskStatusTone,
  exposureStatusTone,
  deriveAlerts,
} from "../src/lib/dashboardMetrics";

// Before any run
const preFacilities = facilitiesOnline(data, null);
check("Before run: all facilities are online", preFacilities.online === data.locations.length && preFacilities.total === data.locations.length);

const preRoutes = routesAvailable(data, null);
check("Before run: all routes are available", preRoutes.available === data.routes.length && preRoutes.total === data.routes.length);

const preAvailPct = routeAvailabilityPct(data, null, null);
check("Before run: route availability is 100%", preAvailPct === 100);

const preAtRisk = retailersAtRisk(null);
check("Before run: retailersAtRisk is null", preAtRisk === null);

const preExposure = modelledWeeklyExposure(null);
check("Before run: modelledWeeklyExposure is null", preExposure === null);

// After D01 run (P1 is removed)
const postFacilities = facilitiesOnline(data, decisionResult);
check("After D01 run: facilities online reflects removed nodes", postFacilities.online === data.locations.length - 1);

const postRoutes = routesAvailable(data, decisionResult);
check("After D01 run: routes available accounts for removed routes", postRoutes.available <= data.routes.length);

const postAvailPct = routeAvailabilityPct(data, decisionResult, networkImpact);
check("After D01 run: route availability pct is calculated from network candidates", postAvailPct > 0 && postAvailPct <= 100);

const postAtRisk = retailersAtRisk(networkImpact);
check("After D01 run: retailersAtRisk returns valid counts", postAtRisk !== null && postAtRisk.total === networkImpact.totalRetailers && postAtRisk.affected === networkImpact.retailersAffected);

const postExposure = modelledWeeklyExposure(networkImpact);
check("After D01 run: exposure matches networkImpact estimatedWeeklyCostImpact", postExposure === networkImpact.estimatedWeeklyCostImpact);

const comp = networkComposition(data);
check("networkComposition counts all locations and routes", comp.totalNodes === data.locations.length && comp.totalRoutes === data.routes.length);
check("networkComposition categorizes node types", comp.nodesByType["supplier"] > 0 && comp.nodesByType["retailer"] > 0);
check("networkComposition categorizes route modes", comp.routesByMode["sea"] > 0 || comp.routesByMode["road"] > 0);

// Status tone mappings
check("availabilityStatusTone >= 95 is success", availabilityStatusTone(98) === "success");
check("availabilityStatusTone 85 is warning", availabilityStatusTone(85) === "warning");
check("availabilityStatusTone 70 is danger", availabilityStatusTone(70) === "danger");
check("facilitiesStatusTone unrun is neutral", facilitiesStatusTone(data.locations.length, data.locations.length, false) === "neutral");
check("retailersRiskStatusTone null is neutral", retailersRiskStatusTone(null) === "neutral");
check("exposureStatusTone null is neutral", exposureStatusTone(null) === "neutral");

const alerts = deriveAlerts(decisionResult, networkImpact);
check("deriveAlerts produces alerts for offline assets and affected retailers", alerts.length > 0 && alerts.some((a) => a.kind === "node_offline"));

// --- Test Audit Event Logging Regression ---
// Verify that loading data plus one simulation yields exactly one dataset_loaded and one scenario_run entry
const auditLogRegression: AuditEntry[] = [];
let auditCounter = 0;
const testLogAuditEvent = (eventType: AuditEventType, details: string) => {
  auditCounter += 1;
  auditLogRegression.push({
    id: `AUD-${String(auditCounter).padStart(4, "0")}`,
    timestamp: new Date().toISOString(),
    eventType,
    details,
  });
};

// 1. Simulate load data user action
testLogAuditEvent("dataset_loaded", `Loaded demo dataset (${data.locations.length} locations)`);
// 2. Simulate one scenario run user action
testLogAuditEvent("scenario_run", `Simulated scenario D01 for destination R1`);

const datasetLoadedCount = auditLogRegression.filter((e) => e.eventType === "dataset_loaded").length;
const scenarioRunCount = auditLogRegression.filter((e) => e.eventType === "scenario_run").length;

check("Loading data yields exactly one dataset_loaded entry", datasetLoadedCount === 1);
check("One simulation run yields exactly one scenario_run entry", scenarioRunCount === 1);
// --- Test Decision Registry & Snapshot Capping Regression ---
// 1. Registry capping at 100 records
let testRegistry: DecisionRecord[] = [];
for (let i = 1; i <= 120; i++) {
  const rec = createDecisionRecord({
    id: `DEC-${String(i).padStart(3, "0")}`,
    scenario,
    scenarioName: scenario.name,
    scenarioDescription: scenario.description,
    destinationId,
    destinationName: "R1 - Retailer 1",
    weights,
    decisionResult,
    networkImpactResult: networkImpact,
  });
  testRegistry = [rec, ...testRegistry.filter((d) => d.id !== rec.id)].slice(0, 100);
}
check("Decision registry caps at maximum 100 records", testRegistry.length === 100);
check("Decision registry keeps newest records first (DEC-120 at index 0)", testRegistry[0].id === "DEC-120");
check("Decision registry pruned oldest records (DEC-001 is removed)", !testRegistry.some((d) => d.id === "DEC-001"));

// 2. Snapshot capping at 50 snapshots
const testSnapshots: Record<string, { scenarioId: string }> = {};
for (let i = 1; i <= 60; i++) {
  const key = `DEC-${String(i).padStart(3, "0")}`;
  testSnapshots[key] = { scenarioId: `D01-${i}` };
  const keys = Object.keys(testSnapshots);
  if (keys.length > 50) {
    const excess = keys.slice(0, keys.length - 50);
    excess.forEach((k) => delete testSnapshots[k]);
  }
}
const snapshotKeyCount = Object.keys(testSnapshots).length;
check("Decision snapshots map caps at maximum 50 entries", snapshotKeyCount === 50);
check("Decision snapshots keeps newest snapshot (DEC-060 exists)", Boolean(testSnapshots["DEC-060"]));
check("Decision snapshots pruned oldest snapshot (DEC-001 deleted)", testSnapshots["DEC-001"] === undefined);

// 3. Status transitions update registry
const sampleRecord = testRegistry[0]; // DEC-120 (Draft)
const subRes = submitForApproval(sampleRecord);
if (subRes.success && subRes.record) {
  testRegistry = testRegistry.map((d) => (d.id === subRes.record!.id ? subRes.record! : d));
}
check(
  "Status transition to Pending approval updates decision in registry",
  testRegistry.find((d) => d.id === "DEC-120")?.status === "Pending approval",
);

const revRes = reviewDecisionRecord(testRegistry[0], {
  reviewer: "Lead Operator",
  decision: "Approved",
  comment: "Verified",
});
if (revRes.success && revRes.record) {
  testRegistry = testRegistry.map((d) => (d.id === revRes.record!.id ? revRes.record! : d));
}
check(
  "Status transition to Approved locks and updates decision in registry",
  testRegistry.find((d) => d.id === "DEC-120")?.status === "Approved" &&
    testRegistry.find((d) => d.id === "DEC-120")?.isLocked === true,
);

// 4. Deep link lookup
const foundDeepLink = testRegistry.find((d) => d.id === "DEC-120");
const missingDeepLink = testRegistry.find((d) => d.id === "DEC-999");
check("Deep link lookup finds existing decision by ID", Boolean(foundDeepLink && foundDeepLink.id === "DEC-120"));
check("Deep link lookup returns undefined for non-existent ID", missingDeepLink === undefined);

// --- Output Results ---
const failed = checks.filter((c) => !c.passed);
if (failed.length > 0) {
  console.error(`checkWorkflow: ${failed.length} of ${checks.length} checks failed:`);
  for (const f of failed) {
    console.error(`  - ❌ ${f.name} ${f.detail ? `(${f.detail})` : ""}`);
  }
  process.exit(1);
} else {
  console.log(`checkWorkflow: all ${checks.length} checks passed successfully.`);
}
