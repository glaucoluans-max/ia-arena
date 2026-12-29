
const topicInput = document.getElementById("topic");
const ai1Input = document.getElementById("ai1");
const ai2Input = document.getElementById("ai2");
const roundsInput = document.getElementById("rounds");
const messages = document.getElementById("messages");
const statusText = document.getElementById("status");
const userMessage = document.getElementById("userMessage");

const startButton = document.getElementById("start");
const sendButton =
  document.getElementById("send") ||
  document.getElementById("sendButton");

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
  if (statusText) {
    statusText.textContent = text;
  }
}

async function nextRound() {
  currentRound++;

  updateStatus(`Rodada ${currentRound} de ${totalRounds}: as IAs estão debatendo...`);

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

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.message || "Erro ao consultar as IAs.");
  }

  const results = data.results || {};

  const chatgptText = results.chatgpt;
  const geminiText = results.gemini;

  if (!chatgptText || !geminiText) {
    throw new Error("As respostas das duas IAs não chegaram.");
  }

  const responses = [
    { name: "ChatGPT", text: chatgptText },
    { name: "Gemini", text: geminiText }
  ];

  if (
    ai1Input &&
    ai1Input.value.toLowerCase().includes("gemini")
  ) {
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

  totalRounds = Math.max(
    1,
    Math.min(20, Number(roundsInput.value) || 3)
  );

  currentRound = 0;
  history = [];
  debateActive = true;

  messages.innerHTML = "";

  if (startButton) startButton.disabled = true;

  addMessage("IA Arena", `Debate iniciado: ${debateTopic}`);

  try {
    while (currentRound < totalRounds && debateActive) {
      await nextRound();
    }

    updateStatus("Debate concluído!");
    addMessage("IA Arena", "Fim do debate.");
  } catch (error) {
    console.error(error);
    updateStatus("Erro: " + error.message);
    addMessage("IA Arena", "Não foi possível continuar: " + error.message);
  } finally {
    debateActive = false;
    if (startButton) startButton.disabled = false;
  }
}

function sendUserMessage() {
  const text = userMessage.value.trim();

  if (!text) return;

  if (!debateActive) {
    updateStatus("Comece um debate antes de enviar uma mensagem.");
    return;
  }

  addMessage("Você", text);

  history.push({
    speaker: "Usuário",
    text: text
  });

  userMessage.value = "";
  updateStatus("Sua mensagem foi adicionada ao debate.");
}

if (startButton) {
  startButton.addEventListener("click", startDebate);
} else {
  console.error("Botão start não encontrado no HTML.");
}

if (sendButton) {
  sendButton.addEventListener("click", sendUserMessage);
}

if (userMessage) {
  userMessage.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      sendUserMessage();
    }
  });
}

updateStatus("Pronto para começar.");
