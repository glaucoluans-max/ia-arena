
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json({
    app: "IA Arena",
    status: "online",
    openai: Boolean(process.env.OPENAI_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY)
  });
});

app.post("/api/debate", async (req, res) => {
  console.log("========== NOVO DEBATE ==========");

  try {
    const { topic, previousMessages = [] } = req.body;

    if (!topic || typeof topic !== "string") {
      return res.status(400).json({
        error: "Informe um tema para o debate."
      });
    }

    const history = Array.isArray(previousMessages)
      ? previousMessages.slice(-10)
      : [];

    const prompt = [
      "Você participa de um debate entre inteligências artificiais.",
      "Responda em português.",
      "Tema: " + topic,
      "Apresente argumentos fundamentados e considere criticamente as opiniões anteriores.",
      "Histórico:",
      ...history.map(m => `${m.speaker}: ${m.text}`)
    ].join("\n");

    const results = {};

    console.log("Tema recebido:", topic);

    if (process.env.OPENAI_API_KEY) {
      console.log("Consultando OpenAI...");

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-5.5",
            input: prompt
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error("OpenAI: " + JSON.stringify(data));
      }

      results.chatgpt =
        data.output_text ||
        data.output?.flatMap(item => item.content || [])
          .find(item => item.type === "output_text")?.text ||
        "";

      if (!results.chatgpt) {
        throw new Error("OpenAI retornou resposta vazia.");
      }

      console.log("OpenAI respondeu com sucesso.");
    }

    if (process.env.GEMINI_API_KEY) {
      console.log("Consultando Gemini...");

      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: prompt }]
            }]
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error("Gemini: " + JSON.stringify(data));
      }

      results.gemini =
        data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("\n") || "";

      if (!results.gemini) {
        throw new Error("Gemini retornou resposta vazia.");
      }

      console.log("Gemini respondeu com sucesso.");
    }

    if (!results.chatgpt || !results.gemini) {
      throw new Error("Uma ou ambas as inteligências não responderam.");
    }

    console.log("Enviando respostas ao aplicativo.");

    res.json({
      topic,
      results
    });

    console.log("Debate concluído com sucesso.");

  } catch (error) {
    console.error("ERRO NO DEBATE:", error.message);

    res.status(500).json({
      error: "Falha no debate.",
      details: error.message
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`IA Arena rodando na porta ${PORT}`);
});
