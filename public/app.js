
const topicInput = document.getElementById("topic");
const ai1Input = document.getElementById("ai1");
const ai2Input = document.getElementById("ai2");
const roundsInput = document.getElementById("rounds");
const messages = document.getElementById("messages");
const statusText = document.getElementById("status");
const userMessage = document.getElementById("userMessage");
const startButton = document.getElementById("start");
const sendButton = document.getElementById("send");

let currentRound = 0;
let totalRounds = 3;
let debateTopic = "";
let debateActive = false;
let history = [];

function addMessage(speaker, text) {
  const message = document.createElement("div");
  message.className = "message";

  const name = document.createElement("strong");
  name.textContent = speaker;

  const content = document.createElement("p");
  content.textContent = text;

  message.appendChild(name);
  message.appendChild(content);
  messages.appendChild(message);

  messages.scrollTop = messages.scrollHeight;
}

function updateStatus(text) {
  statusText.textContent = text;
}

async function nextRound() {
  currentRound++;

  updateStatus(
    `Rodada ${currentRound} de ${totalRounds}: as IAs estão debatendo...`
  );

  console.log("Iniciando rodada:", currentRound);

  const response = await fetch("/api/debate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      topic: debateTopic,
      previousMessages: history
    })
  });

  let data;

  try {
    data = await response.json();
  } catch (error) {
    throw new Error(
      "O servidor não retornou uma resposta JSON válida. HTTP " +
      response.status
    );
  }

  console.log("RESPOSTA COMPLETA DO SERVIDOR:", data);
  console.log("STATUS HTTP:", response.status);

  if (!response.ok) {
    throw new Error(
      "Erro do servidor: " +
      (data.details || data.error || JSON.stringify(data))
    );
  }

  const results = data.results || {};

  const chatgptText = results.chatgpt;
  const geminiText = results.gemini;

  if (!chatgptText || !geminiText) {
    throw new Error(
      "Retorno inesperado do servidor: " +
      JSON.stringify(data)
    );
  }

  const responses = [
    {
      name: "ChatGPT",
      text: chatgptText
    },
    {
      name: "Gemini",
      text: geminiText
    }
  ];

  if (ai1Input.value === "Gemini") {
    responses.reverse();
  }

  responses.forEach(item => {
    addMessage(item.name, item.text);

    history.push({
      speaker: item.name,
      text: item.text
    });
  });

  updateStatus(`Rodada ${currentRound} concluída.`);
}

async function startDebate() {
  if (debateActive) return;

  debateTopic = topicInput.value.trim();

  if (!debateTopic) {
    updateStatus("Digite um tema para começar.");
    return;
  }

  if (ai1Input.value === ai2Input.value) {
    updateStatus("Escolha duas inteligências diferentes.");
    return;
  }

  totalRounds = Math.max(
    1,
    Math.min(20, Number(roundsInput.value) || 3)
  );

  currentRound = 0;
  history = [];
  debateActive = true;

  messages.innerHTML = "";
  startButton.disabled = true;

  addMessage("IA Arena", `Debate iniciado: ${debateTopic}`);

  try {
    while (currentRound < totalRounds && debateActive) {
      await nextRound();
    }

    updateStatus("Debate concluído!");
    addMessage("IA Arena", "Fim do debate.");

  } catch (error) {
    console.error("ERRO COMPLETO:", error);

    updateStatus("Falha: " + error.message);

    addMessage(
      "Diagnóstico",
      error.message
    );

  } finally {
    debateActive = false;
    startButton.disabled = false;
  }
}

function sendUserMessage() {
  const text = userMessage.value.trim();

  if (!text) return;

  if (!debateActive) {
    updateStatus("Comece um debate antes de participar.");
    return;
  }

  addMessage("Você", text);

  history.push({
    speaker: "Usuário",
    text: text
  });

  userMessage.value = "";
  updateStatus("Sua participação foi adicionada ao histórico.");
}

startButton.addEventListener("click", startDebate);
sendButton.addEventListener("click", sendUserMessage);

userMessage.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendUserMessage();
  }
});

updateStatus("Pronto para começar.");
