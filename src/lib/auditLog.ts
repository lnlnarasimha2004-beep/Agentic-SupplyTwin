export type AuditEventType =
  | "dataset_loaded"
  | "dataset_cleared"
  | "scenario_run"
  | "custom_incident_created"
  | "decision_submitted"
  | "decision_approved"
  | "decision_rejected"
  | "report_exported"
  | "action_plan_generated"
  | "history_cleared";

export interface AuditEntry {
  id: string;
  timestamp: string;
  eventType: AuditEventType;
  details: string;
}

export function escapeCsvCell(raw: string): string {
  let val = raw ?? "";
  // Formula injection neutralisation (CWE-1236):
  // Prepend single quote if cell begins with =, +, -, or @
  if (/^[=+\-@]/.test(val)) {
    val = "'" + val;
  }
  return `"${val.replace(/"/g, '""')}"`;
}

export function formatAuditCsv(entries: AuditEntry[]): string {
  const headers = ["ID", "Timestamp (ISO)", "Event Type", "Details"];
  const rows = entries.map((entry) =>
    [
      escapeCsvCell(entry.id),
      escapeCsvCell(entry.timestamp),
      escapeCsvCell(entry.eventType),
      escapeCsvCell(entry.details),
    ].join(","),
  );
  return [headers.join(","), ...rows].join("\r\n");
}

