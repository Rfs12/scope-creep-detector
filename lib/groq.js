import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function analyzeScope(requirements) {
  const message = await groq.messages.create({
    messages: [
      {
        role: "user",
        content: `Analyze the following project requirements for scope creep risks:\n\n${requirements}\n\nProvide a detailed analysis including: potential risks, priority areas, and recommendations.`,
      },
    ],
    model: "mixtral-8x7b-32768",
    max_tokens: 1024,
  });

  return message.content[0].text;
}
