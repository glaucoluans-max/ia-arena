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

function getProvider(name) {
  return String(name || "").toLowerCase().includes("gemini")
    ? "gemini"
    : "openai";
}

async function askOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-6-luna";

  if (!key) throw new Error("Chave da OpenAI não configurada.");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${key}`
    },
    body: JSON.stringify({
      model,
      instructions: "Você é um debatedor em uma arena de ideias. Responda em português. Apresente argumentos fundamentados, examine criticamente o outro lado e não concorde apenas por cortesia.",
      input: prompt
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Erro na API da OpenAI.");
  }

  return data.output_text ||
    data.output?.flatMap(item => item.content || [])
      .find(item => item.type === "output_text")?.text ||
    "A OpenAI não retornou texto.";
}

async function askGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  if (!key) throw new Error("Chave do Gemini não configurada.");

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{
          text: "Você é um debatedor em uma arena de ideias. Responda em português. Analise criticamente o argumento recebido, identifique falhas e apresente uma resposta fundamentada."
        }]
      },
      contents: [{
        role: "user",
        parts: [{ text: prompt }]
      }]
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Erro na API do Gemini.");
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

    const history = Array.isArray(req.body.previousMessages)
      ? req.body.previousMessages.slice(-30)
      : [];

    const historyText = history.map(message =>
      `${String(message.speaker || "Participante")}: ${String(message.text || "")}`
    ).join("\n\n");

    const firstAI = req.body.firstAI || "ChatGPT";
    const secondAI = req.body.secondAI || "Gemini";

    const firstProvider = getProvider(firstAI);
    const secondProvider = getProvider(secondAI);

    if (firstProvider === secondProvider) {
      return res.status(400).json({
        error: "Escolha duas inteligências diferentes."
      });
    }

    const firstPrompt = `
TEMA DO DEBATE:
${topic}

HISTÓRICO ANTERIOR:
${historyText || "Este é o início do debate."}

Você é ${firstAI}.
Apresente sua posição e argumentos sobre o tema.
Se já houver argumentos anteriores, responda a eles.
Seja claro, crítico e fundamentado.
`;

    const firstText = firstProvider === "openai"
      ? await askOpenAI(firstPrompt)
      : await askGemini(firstPrompt);

    const secondPrompt = `
TEMA DO DEBATE:
${topic}

HISTÓRICO ANTERIOR:
${historyText || "Este é o início do debate."}

ARGUMENTO APRESENTADO POR ${firstAI.toUpperCase()}:
${firstText}

Você é ${secondAI}.
Agora é sua vez de responder.
Conteste os argumentos, aponte falhas, apresente evidências ou defenda uma posição diferente.
Não apenas repita o que já foi dito.
`;

    const secondText = secondProvider === "openai"
      ? await askOpenAI(secondPrompt)
      : await askGemini(secondPrompt);

    res.json({
      firstName: firstAI,
      firstText,
      secondName: secondAI,
      secondText
    });

  } catch (error) {
    console.error("Erro no debate:", error.message);

    res.status(500).json({
      error: error.message || "Não foi possível realizar o debate."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`IA Arena rodando na porta ${PORT}`);
});
