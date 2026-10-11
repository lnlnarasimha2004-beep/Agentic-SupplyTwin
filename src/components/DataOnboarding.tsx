import { Download, FileUp, PlayCircle, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { useAppContext } from "../context/AppContext";
import { validateSupplyChainCsv } from "../lib/validate";
import UploadDataFlow from "./onboarding/UploadDataFlow";

const downloadCsv = (filename: string, content: string) => {
  const element = document.createElement("a");
  const file = new Blob([content], { type: "text/csv;charset=utf-8" });
  element.href = URL.createObjectURL(file);
  element.download = filename;
  document.body.appendChild(element);
  element.click();
  element.remove();
  URL.revokeObjectURL(element.href);
};

const downloadTemplates = () => {
  downloadCsv(
    "locations_template.csv",
    [
      "id,name,type,city,country,lat,lng,capacity_per_week,reliability",
      "S1,Primary Supplier,supplier,Shenzhen,China,22.54,114.06,100,0.95",
      "F1,Main Factory,factory,Chennai,India,13.08,80.27,80,0.92",
    ].join("\n"),
  );
  downloadCsv(
    "routes_template.csv",
    [
      "route_id,from_id,to_id,mode,distance_km,cost_usd_per_batch,transit_days,risk_score",
      "R1,S1,F1,sea,5000,1800,12,0.2",
      "R2,F1,S1,road,350,300,2,0.12",
    ].join("\n"),
  );
  toast.success("Blank templates downloaded.");
};

function OptionCard({
  icon,
  title,
  description,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="glass text-left p-5 rounded-2xl border border-white/10 hover:border-brand-blue/50 hover:bg-white/[0.04] transition-all active:scale-[0.99]"
    >
      <div className="w-11 h-11 rounded-xl bg-brand-blue/10 border border-brand-blue/20 flex items-center justify-center text-brand-blue mb-4">
        {icon}
      </div>
      <h3 className="text-base font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-gray-400 leading-relaxed">{description}</p>
    </button>
  );
}

export default function DataOnboarding() {
  const { loadSupplyData } = useAppContext();
  const [mode, setMode] = useState<"options" | "upload">("options");
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);

  const loadDemo = async () => {
    setIsLoadingDemo(true);
    try {
      const [locationsCsv, routesCsv, disruptionScenariosCsv] = await Promise.all([
        fetch("/data/locations.csv").then((response) => response.text()),
        fetch("/data/routes.csv").then((response) => response.text()),
        fetch("/data/disruption_scenarios.csv").then((response) => response.text()),
      ]);
      const result = validateSupplyChainCsv({
        locationsCsv,
        routesCsv,
        disruptionScenariosCsv,
      });

      if (result.errors.length > 0) {
        toast.error("Demo dataset failed validation.");
        return;
      }

      loadSupplyData(result.data, "demo");
      toast.success("Demo dataset loaded.");
    } catch (error) {
      toast.error("Could not load the demo dataset.");
      console.error(error);
    } finally {
      setIsLoadingDemo(false);
    }
  };

  return (
    <section className="flex-grow min-w-0 overflow-y-auto custom-scrollbar p-4 sm:p-6">
      <div className="max-w-6xl mx-auto min-h-full flex flex-col justify-center gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-green-500/10 border border-green-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-green-400">
            <ShieldCheck className="w-3 h-3" />
            Browser-only processing
          </div>
          <h2 className="text-[clamp(1.5rem,5vw,2.5rem)] font-black tracking-tight text-white">
            Load a supply chain dataset
          </h2>
          <p className="text-sm sm:text-base text-gray-400 max-w-2xl leading-relaxed">
            Your files are processed entirely in your browser and are never uploaded to any server.
          </p>
        </div>

        {mode === "options" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <OptionCard
              icon={<FileUp className="w-5 h-5" />}
              title="Upload your data"
              description="Map your locations and routes CSV columns into the dashboard schema."
              onClick={() => setMode("upload")}
            />
            <OptionCard
              icon={<PlayCircle className="w-5 h-5" />}
              title="Load demo dataset (VoltEdge Electronics, modelled case study)"
              description={isLoadingDemo ? "Loading sample CSV files..." : "Use the bundled modelled case study to explore the dashboard."}
              onClick={loadDemo}
            />
            <OptionCard
              icon={<Download className="w-5 h-5" />}
              title="Download blank templates"
              description="Get locations and routes CSV templates with headers and example rows."
              onClick={downloadTemplates}
            />
          </div>
        ) : (
          <UploadDataFlow onBack={() => setMode("options")} />
        )}
      </div>
    </section>
  );
}
