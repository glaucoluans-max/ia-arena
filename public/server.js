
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
let totalRounds = 0;
let debateTopic = "";
let debateActive = false;
let waitingNext = false;
let loading = false;
let history = [];

function addMessage(name, content, type = "") {
  const message = document.createElement("div");
  message.className = "message " + type;

  const title = document.createElement("strong");
  title.textContent = name;

  const text = document.createElement("div");
  text.textContent = content;

  message.appendChild(title);
  message.appendChild(text);
  messages.appendChild(message);

  messages.scrollTop = messages.scrollHeight;
}

async function runRound() {
  if (!debateActive || loading) return;

  loading = true;
  waitingNext = false;
  currentRound++;

  startButton.disabled = true;
  startButton.textContent = "Aguarde...";

  addMessage("RODADA " + currentRound, "Consultando as duas inteligências...");
  statusText.textContent = "As inteligências estão debatendo.";

  try {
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
      throw new Error(data.details || data.error || "Erro na API.");
    }

    const results = data.results || {};
    const chatgptText = results.chatgpt;
    const geminiText = results.gemini;

    if (!chatgptText || !geminiText) {
      throw new Error("Não chegaram respostas das duas inteligências.");
    }

    const responses = [
      { name: "ChatGPT", text: chatgptText },
      { name: "Gemini", text: geminiText }
    ];

    if (ai1Input.value.toLowerCase().includes("gemini")) {
      responses.reverse();
    }

    for (const item of responses) {
      addMessage(item.name, item.text);
      history.push({
        speaker: item.name,
        text: item.text
      });
    }

    if (currentRound >= totalRounds) {
      debateActive = false;
      waitingNext = false;
      statusText.textContent = "Debate finalizado!";
      startButton.textContent = "Novo debate";
    } else {
      waitingNext = true;
      statusText.textContent =
        "Rodada concluída. Você pode participar ou avançar.";
      startButton.textContent = "Próxima rodada";
    }

  } catch (error) {
    currentRound--;
    waitingNext = true;
    statusText.textContent = "Erro: " + error.message;
    addMessage("ERRO", error.message);
    startButton.textContent = "Tentar novamente";
  } finally {
    loading = false;
    startButton.disabled = false;
  }
}

function startDebate() {
  if (loading) return;

  if (debateActive && waitingNext) {
    runRound();
    return;
  }

  const topic = topicInput.value.trim();
  const rounds = Number(roundsInput.value);

  if (!topic) {
    alert("Digite um tema!");
    return;
  }

  if (ai1Input.value === ai2Input.value) {
    alert("Escolha duas inteligências diferentes!");
    return;
  }

  if (!Number.isInteger(rounds) || rounds < 1) {
    alert("Escolha pelo menos uma rodada.");
    return;
  }

  debateTopic = topic;
  totalRounds = rounds;
  currentRound = 0;
  history = [];
  debateActive = true;
  waitingNext = false;

  messages.innerHTML = "";

  addMessage("IA ARENA", "Tema: " + debateTopic);
  addMessage("IA ARENA", "ChatGPT versus Gemini");

  runRound();
}

function sendUserMessage() {
  const content = userMessage.value.trim();

  if (!content) {
    alert("Escreva sua participação primeiro.");
    return;
  }

  if (!debateActive) {
    alert("Inicie um debate primeiro.");
    return;
  }

  addMessage("VOCÊ", content, "user");

  history.push({
    speaker: "Você",
    text: content
  });

  userMessage.value = "";

  statusText.textContent =
    "Sua participação será considerada na próxima rodada.";
}

startButton.addEventListener("click", startDebate);
sendButton.addEventListener("click", sendUserMessage);

console.log("IA Arena carregada!");
