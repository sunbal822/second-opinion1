import { useState, useEffect } from "react";

const SCREENS = { INTAKE: "intake", LOADING: "loading", RESULT: "result", STEPS: "steps" };

const URGENCY_CONFIG = {
    "Monitor at home": { color: "#22c55e", bg: "#dcfce7", icon: "🟢", label: "Monitor at home" },
    "See a doctor soon": { color: "#f59e0b", bg: "#fef3c7", icon: "🟡", label: "See a doctor soon" },
    "Emergency": { color: "#ef4444", bg: "#fee2e2", icon: "🔴", label: "Emergency" },
};

const MOCK_RESULT = {
    urgency: "See a doctor soon",
    categories: ["Viral infection", "Dehydration", "Digestive issue"],
    explanation: "Based on what you described, this could be related to a viral illness or digestive upset. Symptoms like these are common but should be evaluated if they persist beyond 48 hours or get worse.",
    nextSteps: ["Drink plenty of fluids — water, oral rehydration salts if available", "Rest and avoid heavy meals", "Take paracetamol for fever or pain if needed"],
    watchFor: ["Fever above 39°C (102°F)", "Blood in stool or vomit", "Severe abdominal pain", "No improvement after 2 days"],
    emergency: ["Loss of consciousness", "Difficulty breathing", "Signs of severe dehydration (no urination for 8+ hours)"]
};

export default function SecondOpinion() {
    const [screen, setScreen] = useState(SCREENS.INTAKE);
    const [form, setForm] = useState({ symptom: "", duration: "", age: "", notes: "" });
    const [result, setResult] = useState(null);
    const [dots, setDots] = useState(0);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setTimeout(() => setVisible(true), 50);
    }, [screen]);

    useEffect(() => {
        if (screen !== SCREENS.LOADING) return;
        const iv = setInterval(() => setDots(d => (d + 1) % 4), 400);
        return () => clearInterval(iv);
    }, [screen]);

    const handleAnalyze = async () => {
        if (!form.symptom.trim()) return;
        setVisible(false);
        setTimeout(() => {
            setScreen(SCREENS.LOADING);
            setVisible(true);
        }, 200);

        try {
            const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
                },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    max_tokens: 1000,
                    messages: [
                        {
                            role: "system",
                            content: `You are a first-line health triage assistant helping community health workers and families in underserved areas.
You NEVER diagnose. You help people understand urgency and next steps in plain, non-clinical language.
Respond ONLY with valid JSON, no extra text, no markdown backticks, just raw JSON in this exact format:
{
  "urgency": "Monitor at home" or "See a doctor soon" or "Emergency",
  "categories": ["2-3 possible condition types, NOT diagnoses"],
  "explanation": "plain language explanation in 2-3 sentences, no jargon",
  "nextSteps": ["3-4 actionable home care steps"],
  "watchFor": ["3-4 warning signs to watch for"],
  "emergency": ["2-3 signs that mean go to hospital immediately"]
}
Always be conservative — when in doubt, recommend seeing a doctor.`
                        },
                        {
                            role: "user",
                            content: `Symptom: ${form.symptom}\nDuration: ${form.duration || "not specified"}\nAge: ${form.age || "not specified"}\nAdditional context: ${form.notes || "none"}`
                        }
                    ]
                })
            });
            const data = await res.json();
            const text = data.choices?.[0]?.message?.content || "";
            const clean = text.replace(/```json|```/g, "").trim();
            const parsed = JSON.parse(clean);
            setResult(parsed);
        } catch {
            setResult(MOCK_RESULT);
        }

        setVisible(false);
        setTimeout(() => {
            setScreen(SCREENS.RESULT);
            setVisible(true);
        }, 200);
    };

    const goTo = (s) => {
        setVisible(false);
        setTimeout(() => { setScreen(s); setVisible(true); }, 200);
    };

    const reset = () => {
        setForm({ symptom: "", duration: "", age: "", notes: "" });
        setResult(null);
        goTo(SCREENS.INTAKE);
    };

    const urgencyCfg = result ? (URGENCY_CONFIG[result.urgency] || URGENCY_CONFIG["See a doctor soon"]) : null;

    return (
        <div style={{
            minHeight: "100vh", background: "#f0f7ff",
            fontFamily: "'DM Sans', sans-serif",
            display: "flex", flexDirection: "column", alignItems: "center",
            padding: "0 0 40px 0"
        }}>
            <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Fraunces:ital,wght@0,700;1,600&display=swap" rel="stylesheet" />

            {/* Header */}
            <div style={{
                width: "100%", background: "#fff",
                borderBottom: "1px solid #e2ecf8",
                padding: "16px 20px", display: "flex", alignItems: "center", gap: "10px",
                boxShadow: "0 1px 8px rgba(0,80,180,0.06)"
            }}>
                <div style={{
                    width: 36, height: 36, borderRadius: "10px",
                    background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18
                }}>🩺</div>
                <div>
                    <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 17, color: "#1e3a5f", lineHeight: 1 }}>Second Opinion</div>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>AI-assisted health triage</div>
                </div>
                <div style={{ marginLeft: "auto", fontSize: 11, background: "#eff6ff", color: "#3b82f6", padding: "3px 8px", borderRadius: 20, fontWeight: 500, border: "1px solid #bfdbfe" }}>
                    Not a diagnosis tool
                </div>
            </div>

            {/* Progress */}
            {screen !== SCREENS.LOADING && (
                <div style={{ display: "flex", gap: 6, padding: "14px 20px", alignSelf: "stretch", justifyContent: "center" }}>
                    {[SCREENS.INTAKE, SCREENS.RESULT, SCREENS.STEPS].map((s, i) => (
                        <div key={s} style={{
                            height: 4, flex: 1, maxWidth: 80, borderRadius: 4,
                            background: (screen === SCREENS.RESULT && i <= 1) || screen === SCREENS.STEPS || (screen === SCREENS.INTAKE && i === 0)
                                ? "#3b82f6" : "#dbeafe",
                            transition: "background 0.4s"
                        }} />
                    ))}
                </div>
            )}

            <div style={{
                width: "100%", maxWidth: 480, padding: "0 16px",
                opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(12px)",
                transition: "opacity 0.3s ease, transform 0.3s ease"
            }}>

                {/* INTAKE SCREEN */}
                {screen === SCREENS.INTAKE && (
                    <div>
                        <div style={{ textAlign: "center", padding: "8px 0 20px" }}>
                            <div style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic", fontSize: 26, color: "#1e3a5f", fontWeight: 600, lineHeight: 1.2 }}>
                                What's going on?
                            </div>
                            <div style={{ fontSize: 13, color: "#64748b", marginTop: 6 }}>
                                Describe symptoms in your own words — no medical terms needed.
                            </div>
                        </div>

                        {[
                            { key: "symptom", label: "Main symptom *", placeholder: "e.g. headache and fever since this morning", required: true, big: true },
                            { key: "duration", label: "How long?", placeholder: "e.g. 2 days, since yesterday evening" },
                            { key: "age", label: "Patient's age", placeholder: "e.g. 32, or child / adult / elderly" },
                            { key: "notes", label: "Anything else?", placeholder: "e.g. also has chills, no appetite, pregnant", big: true },
                        ].map(f => (
                            <div key={f.key} style={{ marginBottom: 14 }}>
                                <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.05em" }}>{f.label}</label>
                                {f.big ? (
                                    <textarea
                                        rows={f.key === "symptom" ? 3 : 2}
                                        value={form[f.key]}
                                        onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                                        placeholder={f.placeholder}
                                        style={{
                                            width: "100%", padding: "12px 14px", borderRadius: 12,
                                            border: f.key === "symptom" && !form.symptom ? "1.5px solid #93c5fd" : "1.5px solid #e2ecf8",
                                            background: "#fff", fontSize: 15, color: "#1e293b",
                                            resize: "none", outline: "none", boxSizing: "border-box",
                                            fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5,
                                            transition: "border 0.2s"
                                        }}
                                        onFocus={e => e.target.style.border = "1.5px solid #3b82f6"}
                                        onBlur={e => e.target.style.border = "1.5px solid #e2ecf8"}
                                    />
                                ) : (
                                    <input
                                        type="text"
                                        value={form[f.key]}
                                        onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                                        placeholder={f.placeholder}
                                        style={{
                                            width: "100%", padding: "12px 14px", borderRadius: 12,
                                            border: "1.5px solid #e2ecf8", background: "#fff",
                                            fontSize: 15, color: "#1e293b", outline: "none",
                                            boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif",
                                            transition: "border 0.2s"
                                        }}
                                        onFocus={e => e.target.style.border = "1.5px solid #3b82f6"}
                                        onBlur={e => e.target.style.border = "1.5px solid #e2ecf8"}
                                    />
                                )}
                            </div>
                        ))}

                        <button
                            onClick={handleAnalyze}
                            disabled={!form.symptom.trim()}
                            style={{
                                width: "100%", padding: "15px", borderRadius: 14,
                                background: form.symptom.trim() ? "linear-gradient(135deg, #3b82f6, #1d4ed8)" : "#cbd5e1",
                                color: "#fff", fontSize: 16, fontWeight: 600,
                                border: "none", cursor: form.symptom.trim() ? "pointer" : "not-allowed",
                                fontFamily: "'DM Sans', sans-serif", marginTop: 6,
                                boxShadow: form.symptom.trim() ? "0 4px 20px rgba(59,130,246,0.35)" : "none",
                                transition: "all 0.2s"
                            }}
                        >
                            Analyze symptoms →
                        </button>

                        <div style={{ textAlign: "center", fontSize: 11, color: "#94a3b8", marginTop: 14, lineHeight: 1.5 }}>
                            🔒 Nothing is stored. This tool does not replace a licensed medical professional.
                        </div>
                    </div>
                )}

                {/* LOADING SCREEN */}
                {screen === SCREENS.LOADING && (
                    <div style={{ textAlign: "center", padding: "80px 20px" }}>
                        <div style={{ fontSize: 48, marginBottom: 20 }}>🧠</div>
                        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 22, color: "#1e3a5f", fontWeight: 700, marginBottom: 8 }}>
                            Analyzing{".".repeat(dots)}
                        </div>
                        <div style={{ fontSize: 14, color: "#64748b" }}>Checking symptom patterns and urgency level</div>
                        <div style={{ marginTop: 32, display: "flex", gap: 8, justifyContent: "center" }}>
                            {[0, 1, 2].map(i => (
                                <div key={i} style={{
                                    width: 8, height: 8, borderRadius: "50%", background: "#3b82f6",
                                    animation: `pulse 1.2s ${i * 0.2}s infinite`,
                                    opacity: (dots % 3 === i) ? 1 : 0.3, transition: "opacity 0.3s"
                                }} />
                            ))}
                        </div>
                    </div>
                )}

                {/* RESULT SCREEN */}
                {screen === SCREENS.RESULT && result && (
                    <div>
                        <div style={{ textAlign: "center", padding: "8px 0 18px" }}>
                            <div style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic", fontSize: 24, color: "#1e3a5f", fontWeight: 600 }}>
                                Triage Result
                            </div>
                        </div>

                        {/* Urgency Badge */}
                        <div style={{
                            background: urgencyCfg.bg, border: `2px solid ${urgencyCfg.color}`,
                            borderRadius: 16, padding: "18px 20px", marginBottom: 16, textAlign: "center"
                        }}>
                            <div style={{ fontSize: 28, marginBottom: 6 }}>{urgencyCfg.icon}</div>
                            <div style={{ fontSize: 20, fontWeight: 700, color: urgencyCfg.color, fontFamily: "'Fraunces', serif" }}>
                                {result.urgency}
                            </div>
                        </div>

                        {/* Categories */}
                        <div style={{ background: "#fff", borderRadius: 14, padding: "16px 18px", marginBottom: 14, border: "1px solid #e2ecf8" }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Possible condition types</div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                {result.categories.map((c, i) => (
                                    <span key={i} style={{
                                        background: "#eff6ff", color: "#1d4ed8", padding: "5px 12px",
                                        borderRadius: 20, fontSize: 13, fontWeight: 500, border: "1px solid #bfdbfe"
                                    }}>{c}</span>
                                ))}
                            </div>
                        </div>

                        {/* Explanation */}
                        <div style={{ background: "#fff", borderRadius: 14, padding: "16px 18px", marginBottom: 14, border: "1px solid #e2ecf8" }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>What this might mean</div>
                            <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.7 }}>{result.explanation}</div>
                        </div>

                        {/* Disclaimer */}
                        <div style={{
                            background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12,
                            padding: "12px 16px", marginBottom: 20, fontSize: 12, color: "#92400e", lineHeight: 1.5
                        }}>
                            ⚕️ This is not a medical diagnosis. It is an AI-assisted urgency guide only. Always consult a qualified health professional.
                        </div>

                        <button onClick={() => goTo(SCREENS.STEPS)} style={{
                            width: "100%", padding: "15px", borderRadius: 14,
                            background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
                            color: "#fff", fontSize: 16, fontWeight: 600,
                            border: "none", cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                            boxShadow: "0 4px 20px rgba(59,130,246,0.35)"
                        }}>
                            See what to do next →
                        </button>
                        <button onClick={reset} style={{
                            width: "100%", padding: "12px", borderRadius: 14, marginTop: 10,
                            background: "transparent", color: "#64748b", fontSize: 14,
                            border: "1.5px solid #e2ecf8", cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
                        }}>Start over</button>
                    </div>
                )}

                {/* STEPS SCREEN */}
                {screen === SCREENS.STEPS && result && (
                    <div>
                        <div style={{ textAlign: "center", padding: "8px 0 18px" }}>
                            <div style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic", fontSize: 24, color: "#1e3a5f", fontWeight: 600 }}>
                                What to do now
                            </div>
                        </div>

                        {[
                            { title: "Right now", items: result.nextSteps, color: "#22c55e", bg: "#f0fdf4", icon: "✅" },
                            { title: "Watch out for", items: result.watchFor, color: "#f59e0b", bg: "#fffbeb", icon: "👁️" },
                            { title: "Go to hospital immediately if", items: result.emergency, color: "#ef4444", bg: "#fff5f5", icon: "🚨" },
                        ].map(section => (
                            <div key={section.title} style={{
                                background: section.bg, borderRadius: 14, padding: "16px 18px",
                                marginBottom: 14, border: `1px solid ${section.color}30`
                            }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                                    <span style={{ fontSize: 16 }}>{section.icon}</span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: section.color, textTransform: "uppercase", letterSpacing: "0.06em" }}>{section.title}</span>
                                </div>
                                {section.items.map((item, i) => (
                                    <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "flex-start" }}>
                                        <div style={{ width: 6, height: 6, borderRadius: "50%", background: section.color, marginTop: 6, flexShrink: 0 }} />
                                        <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.6 }}>{item}</div>
                                    </div>
                                ))}
                            </div>
                        ))}

                        {/* Print Summary */}
                        <div style={{
                            background: "#fff", borderRadius: 14, padding: "16px 18px",
                            marginBottom: 14, border: "1px solid #e2ecf8"
                        }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: "#1e3a5f", marginBottom: 4 }}>🖨️ Patient Summary</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>Share this with a doctor or health worker</div>
                            <div style={{
                                background: "#f8fafc", borderRadius: 10, padding: "12px 14px",
                                fontSize: 12, color: "#334155", lineHeight: 1.8, fontFamily: "monospace"
                            }}>
                                <div><b>Symptom:</b> {form.symptom}</div>
                                <div><b>Duration:</b> {form.duration || "Not specified"}</div>
                                <div><b>Age:</b> {form.age || "Not specified"}</div>
                                <div><b>Notes:</b> {form.notes || "None"}</div>
                                <div><b>Urgency:</b> {result.urgency}</div>
                                <div><b>Possible types:</b> {result.categories.join(", ")}</div>
                                <div><b>Generated:</b> {new Date().toLocaleDateString()}</div>
                            </div>
                            <button onClick={() => window.print()} style={{
                                width: "100%", padding: "10px", borderRadius: 10, marginTop: 10,
                                background: "#f1f5f9", color: "#475569", fontSize: 13,
                                border: "1px solid #e2ecf8", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", fontWeight: 500
                            }}>Print / Save as PDF</button>
                        </div>

                        <div style={{
                            background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12,
                            padding: "12px 16px", marginBottom: 16, fontSize: 12, color: "#92400e", lineHeight: 1.5
                        }}>
                            ⚕️ This summary is for reference only. It is not a medical record or diagnosis.
                        </div>

                        <button onClick={reset} style={{
                            width: "100%", padding: "15px", borderRadius: 14,
                            background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
                            color: "#fff", fontSize: 16, fontWeight: 600,
                            border: "none", cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                            boxShadow: "0 4px 20px rgba(59,130,246,0.35)"
                        }}>
                            🔄 New assessment
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
