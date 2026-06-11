export async function POST(req) {
  try {
    const { message } = await req.json();

    const prompt = `You are an expert freelance contract and negotiation assistant.

Task:
Detect scope creep and generate a strong, professional client reply.

Rules:
- SAFE = within scope
- RISKY = minor expansion
- HIGH RISK = clear unpaid or major scope expansion

Output format:
Return ONLY valid JSON:
{
  "status": "",
  "reason": "",
  "reply": ""
}
Pricing rules:
- Prefer ONE combined offer instead of multiple breakdowns
- Avoid detailed pricing segmentation in chat responses
- Keep pricing simple and decision-friendly
- Avoid phrases like "depending on complexity"

Reply rules:
- Chat-style message (not email)
- 3–4 short lines maximum
- Always acknowledge request briefly (1 line)
- Clearly state what is NOT included in scope
- Offer ONE paid upgrade option or additional service
- Must be firm, confident, and polite
- No weak questions (e.g., no “can we discuss?”)
- No corporate/legal language
- No multiple pricing options
- No placeholders like "$X" (use realistic estimate or range)

Tone:
Professional, confident, direct, not rude

Message:
${message}`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [
            { role: "system", content: "You are a helpful assistant." },
            { role: "user", content: prompt },
          ],
          temperature: 0.3,
        }),
      },
    );

    const data = await response.json();

    const result = data?.choices?.[0]?.message?.content ?? "";

    // Try to parse JSON returned by the model. If parsing fails, try to
    // extract a JSON object from the text. If still not possible, fall back
    // to a simple heuristic classifier so the frontend receives a stable
    // `{ status, reason, reply }` shape.
    let parsed = null;
    try {
      parsed = JSON.parse(result);
    } catch (e) {
      try {
        const match = result.match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
      } catch (e2) {
        parsed = null;
      }
    }

    const normalizeStatus = (s) => {
      if (!s) return null;
      const t = String(s).toLowerCase();
      if (t.includes("safe") || t.includes("within")) return "SAFE";
      if (
        t.includes("high") ||
        t.includes("major") ||
        t.includes("unpaid") ||
        t.includes("out of scope")
      )
        return "HIGH RISK";
      if (t.includes("risky") || t.includes("minor") || t.includes("risk"))
        return "RISKY";
      return null;
    };

    const heuristicClassify = (text) => {
      const t = String(text || "").toLowerCase();
      if (!t) return { status: "RISKY", reason: "unable to classify (empty)" };
      if (/(within scope|included in scope|no extra|no change)/.test(t))
        return { status: "SAFE", reason: "within scope" };
      if (
        /(major|out of scope|unpaid|requires additional|significant|extra cost|over budget)/.test(
          t,
        )
      )
        return {
          status: "HIGH RISK",
          reason: "major expansion or unpaid work",
        };
      if (
        /(minor|small|risky|some extra|additional pages|slight expansion)/.test(
          t,
        )
      )
        return { status: "RISKY", reason: "minor expansion" };
      if (t.includes("$") || /\bupgrade\b/.test(t) || /\bcharge(s)?\b/.test(t))
        return { status: "HIGH RISK", reason: "pricing or upgrade mentioned" };
      return { status: "RISKY", reason: "uncertain, defaulting to RISKY" };
    };

    let final = { status: null, reason: "", reply: "" };

    if (parsed && typeof parsed === "object") {
      final.status =
        normalizeStatus(parsed.status) ||
        normalizeStatus(parsed.Status) ||
        null;
      final.reason = parsed.reason ?? parsed.Reason ?? "";
      final.reply = parsed.reply ?? parsed.Reply ?? "";
    } else {
      // If not JSON, try to extract labeled fields from text
      const tryField = (label) => {
        const rx = new RegExp(
          label + "\s*[:\-]\s*([\s\S]*?)(?:\\n\\n|\\n$|$)",
          "i",
        );
        const m = result.match(rx);
        return m ? m[1].trim() : null;
      };

      final.reply = result;
      final.reason = tryField("reason") || tryField("Reason") || "";
      final.status = normalizeStatus(tryField("status") || tryField("Status"));

      if (!final.status) {
        const h = heuristicClassify(result || final.reply || final.reason);
        final.status = h.status;
        if (!final.reason) final.reason = h.reason;
      }
    }

    // Guarantee a status value
    if (!final.status) {
      const h = heuristicClassify(result || final.reply || final.reason);
      final.status = h.status;
      if (!final.reason) final.reason = h.reason;
    }

    // Return structured object plus raw model output for debugging
    return Response.json({ result: final, raw: result });
  } catch (error) {
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
