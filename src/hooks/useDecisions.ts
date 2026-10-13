import { useCallback } from "react";
import { useAppContext } from "../context/AppContext";
import type { DecisionRecord, DecisionSnapshot, ReviewDecisionInput } from "../lib/decisionWorkflow";

export function useDecisions() {
  const {
    decisions,
    currentDecision,
    getDecision,
    getSnapshot,
    submitDecisionForApproval,
    reviewDecision,
    restoreRun,
  } = useAppContext();

  const submitDecision = useCallback(
    (id?: string) => {
      submitDecisionForApproval(id);
    },
    [submitDecisionForApproval],
  );

  return {
    decisions,
    currentDecision,
    getDecision,
    getSnapshot,
    submitDecision,
    reviewDecision,
    restoreRun,
  };
}

export type { DecisionRecord, DecisionSnapshot, ReviewDecisionInput };

