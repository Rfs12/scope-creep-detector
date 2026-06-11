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

    const result = data.choices[0].message.content;

    return Response.json({ result });
  } catch (error) {
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
