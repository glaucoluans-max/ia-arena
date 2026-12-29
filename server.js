const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json({
    openai: Boolean(process.env.OPENAI_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
    status: "online"
  });
});

async function askOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-5.5";

  if (!key) throw new Error("Chave da OpenAI não configurada.");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${key}`
    },
    body: JSON.stringify({
      model,
      instructions: "Você participa de um debate entre inteligências artificiais. Responda em português, argumente com clareza e analise criticamente as ideias anteriores.",
      input: prompt
    }),
    signal: AbortSignal.timeout(60000)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Erro na OpenAI.");
  }

  return data.output_text ||
    data.output?.flatMap(item => item.content || [])
      .find(item => item.type === "output_text")?.text ||
    "A OpenAI não retornou texto.";
}

async function askGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3-flash-preview";

  if (!key) throw new Error("Chave do Gemini não configurada.");

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [{
        role: "user",
        parts: [{ text: prompt }]
      }],
      systemInstruction: {
        parts: [{
          text: "Você participa de um debate entre inteligências artificiais. Responda em português, argumente com clareza e analise criticamente as ideias anteriores."
        }]
      }
    }),
    signal: AbortSignal.timeout(60000)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Erro no Gemini.");
  }

  return data.candidates?.[0]?.content?.parts
    ?.map(part => part.text || "")
    .join("\n") || "O Gemini não retornou texto.";
}

app.post("/api/debate", async (req, res) => {
  try {
    const topic = String(req.body.topic || "").trim();

    if (!topic) {
      return res.status(400).json({
        error: "Informe um tema para o debate."
      });
    }

    const previousMessages = Array.isArray(req.body.previousMessages)
      ? req.body.previousMessages.slice(-20)
      : [];

    const history = previousMessages.map(message =>
      `${String(message.speaker || message.role || "Participante")}: ${String(message.text || message.content || "")}`
    ).join("\n\n");

    const prompt = `
TEMA DO DEBATE:
${topic}

HISTÓRICO:
${history || "Este é o início do debate."}

Apresente sua contribuição ao debate.
Considere os argumentos anteriores, questione pontos fracos e apresente argumentos próprios.
Seja respeitoso, objetivo e fundamentado.
`;

    const results = await Promise.allSettled([
      askOpenAI(prompt),
      askGemini(prompt)
    ]);

    const openai = results[0].status === "fulfilled"
      ? results[0].value
      : `Erro: ${results[0].reason.message}`;

    const gemini = results[1].status === "fulfilled"
      ? results[1].value
      : `Erro: ${results[1].reason.message}`;

    res.json({
      openai,
      gemini
    });

  } catch (error) {
    console.error("Erro no debate:", error.message);
    res.status(500).json({
      error: "Não foi possível realizar o debate.",
      details: error.message
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`IA Arena rodando na porta ${PORT}`);
});
