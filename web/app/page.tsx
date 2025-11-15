"use client";

import React, { useState, useRef } from "react";

type Parsed = {
  raw?: string;
  skills?: string[];
  experience?: string[];
  education?: string[];
};

export default function HomePage() {
  const [jobText, setJobText] = useState<string>(
`- Strong knowledge of Python
- Experience with ML libraries such as Scikit-Learn, PyTorch or TensorFlow
- Understanding of supervised and unsupervised learning
- Familiarity with FastAPI for serving models
- Good understanding of SQL`
  );
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [scores, setScores] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function doUploadAndAnalyze(file: File) {
    setError(null);
    setLoading(true);
    setParsed(null);
    setScores(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("job_text", jobText);

      // Note: backend runs on port 8000 (uvicorn). Adjust if needed.
      const res = await fetch("http://127.0.0.1:8000/analyze", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Server error");
      }
      const json = await res.json();
      setParsed(json.parsed);
      setScores(json.scores);
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) {
      setFileName(f.name);
      doUploadAndAnalyze(f);
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) {
      setFileName(f.name);
      doUploadAndAnalyze(f);
    }
  }

  function onReset() {
    setFileName(null);
    setParsed(null);
    setScores(null);
    setError(null);
  }

  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(circle at 10% 10%, #0b1020 0%, #02030a 45%, #001026 100%)", color: "#eaf6ff", padding: 28, fontFamily: "Inter, system-ui, sans-serif" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <header style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ fontSize: 36 }}>✨</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 28 }}>Resume ATS Analysis</h1>
            <div style={{ color: "#a9c5ff" }}>Upload your resume (PDF/TXT) → Paste JD → Get ATS score + suggestions</div>
          </div>
        </header>

        <section style={{ marginTop: 22 }}>
          <div
            onDrop={onDrop}
            onDragOver={(e) => e.preventDefault()}
            style={{
              border: "2px dashed rgba(255,255,255,0.12)",
              borderRadius: 12,
              padding: 26,
              display: "flex",
              alignItems: "center",
              gap: 18,
              background: "linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Upload Resume</div>
              <div style={{ color: "#bcd8ff", marginBottom: 8 }}>Drag & drop a PDF or TXT here, or click to choose</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  style={{ padding: "8px 14px", borderRadius: 8, border: "none", cursor: "pointer", background: "#3b82f6", color: "#fff" }}
                >
                  Choose File
                </button>
                <button
                  onClick={() => { if (fileInputRef.current) { fileInputRef.current.value = ""; setFileName(null); setParsed(null); setScores(null); } }}
                  style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)", cursor: "pointer", background: "transparent", color: "#cfe1ff" }}
                >
                  Reset
                </button>
              </div>
              <div style={{ marginTop: 10, color: "#cfe1ff" }}>{fileName ? <strong>Selected:</strong> : "No file selected" } {fileName ? <span style={{ marginLeft: 8 }}>{fileName}</span> : null}</div>
              <input ref={fileInputRef} type="file" accept=".pdf,.txt" onChange={onFileSelected} style={{ display: "none" }} />
            </div>

            <div style={{ width: 140, height: 140, borderRadius: 999, background: "radial-gradient(circle at 30% 30%, #3357ff, #7a3bff)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 40px rgba(55,65,255,0.25)" }}>
              <div style={{ fontSize: 14, textAlign: "center" }}>Cosmic Upload</div>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <label style={{ display: "block", fontWeight: 700 }}>Job Description (paste here)</label>
            <textarea
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Paste JD here..."
              style={{ width: "100%", minHeight: 120, padding: 12, borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)", marginTop: 8, background: "rgba(255,255,255,0.02)", color: "#dbeafe" }}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button
                onClick={() => {
                  // If file is already selected, re-run with same file
                  const el = fileInputRef.current;
                  if (el && el.files && el.files[0]) doUploadAndAnalyze(el.files[0]);
                }}
                style={{ padding: "10px 16px", borderRadius: 8, background: "#06b6d4", color: "#002", border: "none", cursor: "pointer", fontWeight: 700 }}
              >
                Analyze Resume
              </button>
              <button onClick={onReset} style={{ padding: "10px 16px", borderRadius: 8, background: "transparent", border: "1px solid rgba(255,255,255,0.06)", color: "#dbeafe", cursor: "pointer" }}>
                Clear
              </button>
            </div>
            {loading && <div style={{ marginTop: 12, color: "#cfe1ff" }}>Analyzing — hang on...</div>}
            {error && <div style={{ marginTop: 12, color: "#ffbaba", background: "rgba(255,0,0,0.06)", padding: 8, borderRadius: 6 }}>{error}</div>}
          </div>
        </section>

        {/* Results */}
        {parsed && (
          <section style={{ marginTop: 26, background: "linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))", padding: 18, borderRadius: 12 }}>
            <div style={{ display: "flex", gap: 24 }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ marginTop: 0, color: "#cfe1ff" }}>Raw:</h3>
                <div style={{ background: "#fff", color: "#111", padding: 12, borderRadius: 8, maxHeight: 300, overflow: "auto" }}>{parsed.raw}</div>

                <div style={{ marginTop: 18, display: "flex", gap: 24 }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ marginBottom: 8 }}>Skills</h4>
                    {parsed.skills && parsed.skills.length ? (
                      <ul style={{ color: "#dbeafe" }}>{parsed.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>
                    ) : <div style={{ color: "#9fb7ff" }}>No skills found</div>}
                  </div>

                  <div style={{ flex: 1 }}>
                    <h4 style={{ marginBottom: 8 }}>Experience</h4>
                    {parsed.experience && parsed.experience.length ? (
                      <ul style={{ color: "#dbeafe" }}>{parsed.experience.map((e, i) => <li key={i}>{e}</li>)}</ul>
                    ) : <div style={{ color: "#9fb7ff" }}>No experience found</div>}

                    <h4 style={{ marginTop: 14 }}>Education</h4>
                    {parsed.education && parsed.education.length ? (
                      <ul style={{ color: "#dbeafe" }}>{parsed.education.map((ed, i) => <li key={i}>{ed}</li>)}</ul>
                    ) : <div style={{ color: "#9fb7ff" }}>No education detected</div>}
                  </div>
                </div>
              </div>

              <div style={{ width: 300, textAlign: "center", padding: 12 }}>
                <div style={{ fontSize: 18, color: "#fff", marginBottom: 8 }}>Similarity</div>
                <div style={{ width: 160, height: 160, margin: "0 auto", borderRadius: 999, background: "conic-gradient(#60a5fa " + (scores?.total_score || 0) + "%, rgba(255,255,255,0.06) 0%)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 40px rgba(0,0,0,0.2)" }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "#fff" }}>{scores?.total_score ?? "0"}%</div>
                </div>

                {scores && (
                  <div style={{ marginTop: 12, color: "#cfe1ff", textAlign: "left" }}>
                    <div>Skill match: {scores.skill_score}%</div>
                    <div>Keyword match: {scores.keyword_score}%</div>
                    <div>Experience: {scores.experience_score}%</div>
                    <div>Education: {scores.education_score}%</div>
                  </div>
                )}

                <div style={{ marginTop: 18, textAlign: "left" }}>
                  <h4 style={{ color: "#cfe1ff" }}>AI Suggestions</h4>
                  <ul style={{ color: "#dbeafe" }}>
                    {scores && scores.suggestions && scores.suggestions.length ? (
                      scores.suggestions.map((s: string, i: number) => <li key={i}>{s}</li>)
                    ) : <li>No suggestions</li>}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}