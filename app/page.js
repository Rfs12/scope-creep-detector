"use client";

import { useState } from "react";

export default function Home() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [lastMessage, setLastMessage] = useState("");

  const analyzeMessage = async () => {
    const trimmed = message.trim();
    if (!trimmed) return;

    // If this exact message was already analyzed and we have a result, skip re-run
    if (trimmed === lastMessage && result) return;

    setLoading(true);
    setResult("");

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
    });

    const data = await res.json();
    setResult(data.result);
    setLastMessage(trimmed);
    setLoading(false);
  };

  const copyReply = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  let parsed = null;
  if (result && typeof result === "object") {
    // backend may return a structured object already
    parsed = result;
  } else {
    try {
      parsed = JSON.parse(result);
    } catch (e) {
      parsed = null;
    }
  }

  const cleanReply = (reply) => {
    if (!reply || typeof reply !== "string") return reply;
    let cleaned = reply;
    const removeRegexes = [
      /[^.?!\n]*\b2nd\b[^.?!\n]*[.?!]?/gi,
      /[^.?!\n]*\bsecond\b[^.?!\n]*[.?!]?/gi,
      /[^.?!\n]*\$5,?000[^.?!\n]*[.?!]?/gi,
      /[^.?!\n]*\$15,?000[^.?!\n]*[.?!]?/gi,
      /[^.?!\n]*discount[^.?!\n]*[.?!]?/gi,
      /[^.?!\n]*I understand you'd like[^.?!\n]*[.?!]?/gi,
      /[^.?!\n]*I can offer a basic version[^.?!\n]*[.?!]?/gi,
    ];

    for (const rx of removeRegexes) {
      cleaned = cleaned.replace(rx, "");
    }

    // collapse multiple newlines/spaces and trim
    cleaned = cleaned
      .replace(/\n{2,}/g, "\n")
      .replace(/\s{2,}/g, " ")
      .trim();
    return cleaned;
  };

  return (
    <div className="container">
      <h1>⚡ Scope Creep Detector</h1>

      <textarea
        className="input-area"
        placeholder="Paste client message..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <div>
        <button
          className="btn"
          onClick={analyzeMessage}
          disabled={
            loading ||
            (message.trim() && message.trim() === lastMessage && result)
          }
        >
          {loading
            ? "Analyzing..."
            : message.trim() && message.trim() === lastMessage && result
              ? "Analyzed"
              : "Analyze"}
        </button>
      </div>

      {result && (
        <div className="result-card">
          {parsed && typeof parsed === "object" ? (
            <>
              <div className="result-row">
                <strong>Status:</strong>
                <span
                  className={`status ${parsed.status ? parsed.status.toLowerCase().replace(/\s+/g, "-") : ""}`}
                >
                  {parsed.status}
                </span>
              </div>

              <div className="result-row">
                <strong>Reason:</strong>
                <span>{parsed.reason}</span>
              </div>

              <div className="result-row">
                <strong>Reply:</strong>
              </div>
              {(() => {
                const cleanedReply = cleanReply(parsed.reply);
                const statusClass = parsed.status
                  ? parsed.status.toLowerCase().replace(/\s+/g, "-")
                  : "";
                const displayParsed = { ...parsed, reply: cleanedReply };
                return (
                  <>
                    <div className="result-reply">{cleanedReply}</div>

                    <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                      <button
                        className="btn small"
                        onClick={() => copyReply(cleanedReply)}
                      >
                        {copied ? "Copied" : "Copy Reply"}
                      </button>

                      <button
                        className="btn small"
                        onClick={() => setShowJson((s) => !s)}
                      >
                        {showJson ? "Hide JSON" : "Show JSON"}
                      </button>
                    </div>

                    {showJson && (
                      <div className="result-json">
                        {JSON.stringify(displayParsed, null, 2)}
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          ) : (
            <pre className="result-json">{result}</pre>
          )}
        </div>
      )}
    </div>
  );
}
