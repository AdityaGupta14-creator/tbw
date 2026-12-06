import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-start"; // Or "@tanstack/react-router"
import { AppShell } from "@/components/app-shell";
import { Sparkles, Upload, FileText, CheckCircle2, ChevronRight, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { verityApi } from "@/services/verity-api";
import { analyzeWithGemini } from "@/lib/ai-lab/gemini-server";

// Using react-router route definition
import { createFileRoute as createRouterFileRoute } from "@tanstack/react-router";

export const Route = createRouterFileRoute("/ai-lab")({
  component: AILab,
});

function AILab() {
  const [mode, setMode] = useState<"analyze" | "compare">("analyze");
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selectedSub1, setSelectedSub1] = useState<string>("");
  const [selectedSub2, setSelectedSub2] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("Analyzing with Gemini...");
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    verityApi.submissions.list().then((list) => {
      setSubmissions(list);
    });
  }, []);

  const handleAnalyze = async () => {
    if (!selectedSub1 || (mode === "compare" && !selectedSub2)) {
      setError("Please select the required documents.");
      return;
    }
    
    setLoading(true);
    setError(null);
    setReport(null);

    try {
      const sub1 = await verityApi.submissions.get(selectedSub1);
      const text1 = sub1?.document?.extracted_text || "No text found for document 1.";
      
      let text2 = "";
      if (mode === "compare") {
        const sub2 = await verityApi.submissions.get(selectedSub2);
        text2 = sub2?.document?.extracted_text || "No text found for document 2.";
      }

      const maxRetries = 2;
      const delays = [3000, 6000];
      let attempt = 0;

      while (attempt <= maxRetries) {
        try {
          if (attempt === 0) {
            setLoadingText("Analyzing with Gemini...");
          }
          const result = await analyzeWithGemini({
            data: {
              mode,
              text1,
              text2: mode === "compare" ? text2 : undefined
            }
          });
          setReport(result);
          break; // Success
        } catch (err: any) {
          const msg = err.message || "";
          if (msg.includes("TRANSIENT_ERROR")) {
            if (attempt < maxRetries) {
              setLoadingText("Gemini is temporarily busy. Retrying...");
              await new Promise(r => setTimeout(r, delays[attempt]));
              attempt++;
            } else {
              setError("Gemini is temporarily unavailable. Please try again in a moment.");
              break;
            }
          } else {
            console.error(err);
            setError(msg || "Failed to analyze with Gemini");
            break;
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to analyze with Gemini");
    } finally {
      setLoading(false);
      setLoadingText("Analyzing with Gemini...");
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto py-8">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-semibold mb-4">
            <Sparkles className="size-3.5" /> EXPERIMENTAL FEATURE
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground">AI Plagiarism Lab</h1>
          <p className="text-muted-foreground text-lg">
            Experimental AI multimodal academic-integrity analysis.
          </p>
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm flex gap-3">
            <AlertTriangle className="size-5 shrink-0" />
            <p>
              <strong>Important:</strong> This analysis is completely separate from the official VERITY evidence report. 
              AI-generated analysis is assistive evidence only. It does not constitute a final plagiarism determination. 
              Final academic-integrity decisions remain with faculty.
            </p>
          </div>
        </div>

        {!report && (
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm mb-8">
            <div className="flex gap-4 mb-6">
              <Button 
                variant={mode === "analyze" ? "default" : "outline"}
                className={mode === "analyze" ? "bg-brand text-white" : ""}
                onClick={() => setMode("analyze")}
              >
                Analyze Single Document
              </Button>
              <Button 
                variant={mode === "compare" ? "default" : "outline"}
                className={mode === "compare" ? "bg-brand text-white" : ""}
                onClick={() => setMode("compare")}
              >
                Compare Two Documents
              </Button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Select Student Document (Target)</label>
                <select 
                  className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
                  value={selectedSub1}
                  onChange={(e) => setSelectedSub1(e.target.value)}
                >
                  <option value="">-- Select a submission --</option>
                  {submissions.map(s => (
                    <option key={s.id} value={s.id}>{s.student_name} - {s.assignment_title}</option>
                  ))}
                </select>
              </div>

              {mode === "compare" && (
                <div>
                  <label className="block text-sm font-medium mb-2">Select Comparison Document (Source)</label>
                  <select 
                    className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
                    value={selectedSub2}
                    onChange={(e) => setSelectedSub2(e.target.value)}
                  >
                    <option value="">-- Select a submission --</option>
                    {submissions.map(s => (
                      <option key={s.id} value={s.id}>{s.student_name} - {s.assignment_title}</option>
                    ))}
                  </select>
                </div>
              )}

              {error && (
                <div className="text-red-500 text-sm font-medium">{error}</div>
              )}

              <Button 
                className="w-full bg-brand text-white hover:bg-brand/90"
                size="lg"
                onClick={handleAnalyze}
                disabled={loading}
              >
                {loading ? (loadingText.includes("Gemini") ? "AI is temporarily busy. Retrying..." : "Analyzing...") : "Run AI Analysis"}
              </Button>
            </div>
          </div>
        )}

        {report && (
          <div className="bg-card border-2 border-brand/20 rounded-xl shadow-md overflow-hidden relative">
            <div className="absolute top-0 right-0 bg-brand text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
              EXPERIMENTAL AI REPORT
            </div>
            
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Sparkles className="size-6 text-brand" /> AI PLAGIARISM ANALYSIS
              </h2>

              <div className="grid grid-cols-4 gap-4 mb-8">
                <div className="col-span-4 md:col-span-1 p-6 bg-brand/10 border border-brand/20 rounded-xl flex flex-col items-center justify-center text-center">
                  <p className="text-brand font-medium mb-1">Overall Similarity</p>
                  <p className="text-4xl font-bold text-brand">{report.overallSimilarity ?? 0}%</p>
                </div>
                <div className="col-span-4 md:col-span-3 grid grid-cols-3 gap-4">
                  <div className="p-4 bg-muted/50 rounded-lg flex flex-col justify-center">
                    <p className="text-muted-foreground text-sm mb-1">Original Content</p>
                    <p className="font-bold text-xl">{report.originalContent ?? 100}%</p>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg flex flex-col justify-center">
                    <p className="text-muted-foreground text-sm mb-1">AI Confidence</p>
                    <p className="font-bold text-xl capitalize">{report.confidence || "N/A"}</p>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg flex flex-col justify-center">
                    <p className="text-muted-foreground text-sm mb-1">Risk Level</p>
                    <p className={`font-bold text-xl capitalize ${
                      report.riskLevel?.toLowerCase() === 'high' ? 'text-red-600' : 
                      report.riskLevel?.toLowerCase() === 'moderate' ? 'text-amber-600' : 'text-green-600'
                    }`}>
                      {report.riskLevel || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                {report.executiveSummary && (
                  <section className="bg-muted/30 p-5 rounded-lg border">
                    <h3 className="text-lg font-semibold mb-2">Executive Summary</h3>
                    <p className="text-sm text-foreground/80 leading-relaxed">{report.executiveSummary}</p>
                  </section>
                )}

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Similarity Breakdown</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="bg-muted/30 p-3 rounded text-center">
                      <p className="text-xs text-muted-foreground mb-1">Text</p>
                      <p className="font-bold">{report.textSimilarity ?? 0}%</p>
                    </div>
                    <div className="bg-muted/30 p-3 rounded text-center">
                      <p className="text-xs text-muted-foreground mb-1">Paraphrase</p>
                      <p className="font-bold">{report.paraphraseSimilarity ?? 0}%</p>
                    </div>
                    <div className="bg-muted/30 p-3 rounded text-center">
                      <p className="text-xs text-muted-foreground mb-1">Semantic</p>
                      <p className="font-bold">{report.semanticSimilarity ?? 0}%</p>
                    </div>
                    <div className="bg-muted/30 p-3 rounded text-center">
                      <p className="text-xs text-muted-foreground mb-1">Structural</p>
                      <p className="font-bold">{report.structuralSimilarity ?? 0}%</p>
                    </div>
                    <div className="bg-muted/30 p-3 rounded text-center">
                      <p className="text-xs text-muted-foreground mb-1">Citation</p>
                      <p className="font-bold">{report.citationConcern ?? 0}%</p>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Flagged Passages</h3>
                  {report.flaggedPassages && report.flaggedPassages.length > 0 ? (
                    <div className="space-y-4">
                      {report.flaggedPassages.map((passage: any, i: number) => (
                        <div key={i} className="border border-red-100 bg-red-50/30 p-4 rounded-lg">
                          <p className="italic text-sm text-foreground/80 mb-3 border-l-2 border-red-200 pl-3">"{passage.text}"</p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs mb-3">
                            <div><span className="font-semibold text-muted-foreground">Similarity:</span> <span className="font-bold">{passage.similarity}%</span></div>
                            <div><span className="font-semibold text-muted-foreground">Type:</span> <span>{passage.type}</span></div>
                            <div><span className="font-semibold text-muted-foreground">Confidence:</span> <span>{passage.confidence}</span></div>
                          </div>
                          <p className="text-sm"><strong>Reason:</strong> {passage.reason}</p>
                          {passage.source && <p className="text-sm mt-1 text-muted-foreground"><strong>Source Context:</strong> {passage.source}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No significantly flagged passages detected.</p>
                  )}
                </section>

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Possible Sources</h3>
                  {report.sources && report.sources.length > 0 ? (
                    <div className="space-y-3">
                      {report.sources.map((src: any, i: number) => (
                        <div key={i} className="border p-3 rounded-lg flex justify-between items-center bg-card">
                          <div>
                            <p className="font-medium text-sm">{src.name}</p>
                            <p className="text-xs text-muted-foreground">Type: {src.matchType} | Confidence: {src.confidence}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{src.similarity}%</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No specific source identified.</p>
                  )}
                </section>

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Document & Visual Analysis</h3>
                  {report.visualFindings && report.visualFindings.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-foreground/80">
                      {report.visualFindings.map((finding: string, i: number) => <li key={i}>{finding}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No visual content detected.</p>
                  )}
                </section>

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Citation & Reference Analysis</h3>
                  {report.citationFindings && report.citationFindings.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-foreground/80">
                      {report.citationFindings.map((finding: string, i: number) => <li key={i}>{finding}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No citations or external references detected.</p>
                  )}
                </section>

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4">Writing Pattern Analysis</h3>
                  {report.writingPatterns && report.writingPatterns.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-foreground/80">
                      {report.writingPatterns.map((pattern: string, i: number) => <li key={i}>{pattern}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No unusual writing patterns detected.</p>
                  )}
                </section>

                <section>
                  <h3 className="text-lg font-semibold border-b pb-2 mb-4 text-blue-600">Suggested Faculty Questions</h3>
                  {report.facultyQuestions && report.facultyQuestions.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/80">
                      {report.facultyQuestions.map((q: string, i: number) => <li key={i}>{q}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No specific questions suggested.</p>
                  )}
                </section>
              </div>
              
              <div className="mt-10 p-6 bg-muted/20 border rounded-xl">
                 <h2 className="text-xl font-bold mb-4">AI Assessment</h2>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Risk</p>
                      <p className="font-bold">{report.riskLevel || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Confidence</p>
                      <p className="font-bold">{report.confidence || "N/A"}</p>
                    </div>
                    <div className="col-span-2 md:col-span-1">
                      <p className="text-sm text-muted-foreground mb-1">Recommendation</p>
                      <p className="font-bold text-brand">
                        {report.riskLevel?.toLowerCase() === 'high' ? 'Detailed faculty investigation recommended' : 
                         report.riskLevel?.toLowerCase() === 'moderate' ? 'Review flagged passages' : 
                         'No significant similarity detected'}
                      </p>
                    </div>
                 </div>
              </div>

              <div className="mt-8 pt-6 border-t flex justify-between items-center">
                <Button variant="outline" onClick={() => setReport(null)}>
                  New Analysis
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
