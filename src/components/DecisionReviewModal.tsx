import { useState, type FormEvent } from "react";
import { CheckCircle2, XCircle, X, AlertCircle, ShieldCheck } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import type { DecisionRecord } from "../lib/decisionWorkflow";

interface DecisionReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  decision?: DecisionRecord | null;
}

export default function DecisionReviewModal({ isOpen, onClose, decision }: DecisionReviewModalProps) {
  const { currentDecision, reviewDecision } = useAppContext();
  const [reviewer, setReviewer] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeDecision = decision ?? currentDecision;

  if (!isOpen || !activeDecision) return null;

  const handleApprove = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedReviewer = reviewer.trim();
    if (!trimmedReviewer) {
      setError("Reviewer name is required.");
      return;
    }

    const res = reviewDecision({
      reviewer: trimmedReviewer,
      comment: comment.trim() || undefined,
      decision: "Approved",
    }, activeDecision.id);

    if (!res.success) {
      setError(res.error || "Failed to approve decision.");
      return;
    }

    onClose();
    setReviewer("");
    setComment("");
  };

  const handleReject = () => {
    setError(null);

    const trimmedReviewer = reviewer.trim();
    if (!trimmedReviewer) {
      setError("Reviewer name is required.");
      return;
    }

    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setError("A comment is required when rejecting a strategy.");
      return;
    }

    const res = reviewDecision({
      reviewer: trimmedReviewer,
      comment: trimmedComment,
      decision: "Rejected",
    }, activeDecision.id);

    if (!res.success) {
      setError(res.error || "Failed to reject decision.");
      return;
    }

    onClose();
    setReviewer("");
    setComment("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-decision-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <div className="relative w-full max-w-lg glass rounded-2xl border border-white/10 p-5 sm:p-6 bg-neutral-950 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-blue/15 border border-brand-blue/30 flex items-center justify-center text-brand-blue">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 id="review-decision-title" className="text-sm font-bold text-white">
                Review Decision - {activeDecision.id}
              </h2>
              <p className="text-[11px] text-gray-400">
                Scenario: {activeDecision.scenarioName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Prototype identity note */}
        <div className="mb-4 p-3 rounded-xl bg-brand-blue/10 border border-brand-blue/20 text-[11px] text-blue-200 leading-relaxed">
          Reviewer identity is self-declared in this prototype; verified roles arrive with server authentication.
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleApprove} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Reviewer Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
              placeholder="e.g. Sarah Connor (Head of Logistics)"
              maxLength={60}
              className="w-full h-11 px-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 outline-none focus:border-brand-blue/50 transition-colors"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-300">
                Review Comment{" "}
                <span className="text-[11px] text-gray-400 font-normal">
                  (Required if rejecting)
                </span>
              </label>
              <span className={`text-[10px] ${comment.length > 200 ? "text-red-400 font-bold" : "text-gray-500"}`}>
                {comment.length}/200
              </span>
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Operational assessment, budget approvals, or reason for rejection..."
              maxLength={200}
              rows={3}
              className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 outline-none focus:border-brand-blue/50 resize-none transition-colors"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="h-11 min-h-[44px] px-4 rounded-xl border border-white/10 text-xs font-semibold text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer order-3 sm:order-1"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2.5 order-1 sm:order-2">
              <button
                type="button"
                onClick={handleReject}
                className="flex-1 sm:flex-none h-11 min-h-[44px] px-4 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-bold text-red-300 hover:text-red-200 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-none h-11 min-h-[44px] px-5 rounded-xl bg-brand-blue hover:bg-blue-500 text-xs font-bold text-white shadow-lg shadow-brand-blue/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

