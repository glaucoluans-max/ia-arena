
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

  addMessage("RODADA " + currentRound, "As inteligências estão debatendo...");
  statusText.textContent =
    "Rodada " + currentRound + " de " + totalRounds + " em andamento.";

  try {
    const response = await fetch("/api/debate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        topic: debateTopic,
        previousMessages: history,
        firstAI: ai1Input.value,
        secondAI: ai2Input.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Erro ao consultar as APIs.");
    }

    addMessage(data.firstName, data.firstText);
    addMessage(data.secondName, data.secondText);

    history.push(
      { speaker: data.firstName, text: data.firstText },
      { speaker: data.secondName, text: data.secondText }
    );

    if (currentRound >= totalRounds) {
      debateActive = false;
      waitingNext = false;
      statusText.textContent = "Debate finalizado!";
      startButton.textContent = "Novo debate";
    } else {
      waitingNext = true;
      statusText.textContent =
        "Rodada " + currentRound + " concluída. Você pode participar ou avançar.";
      startButton.textContent = "Próxima rodada";
    }

  } catch (error) {
    currentRound--;
    waitingNext = true;
    statusText.textContent = "Falha no debate: " + error.message;
    addMessage("ERRO", error.message, "error");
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
  const ai1 = ai1Input.value;
  const ai2 = ai2Input.value;
  const rounds = Number(roundsInput.value);

  if (!topic) {
    alert("Digite um tema para começar!");
    return;
  }

  if (ai1 === ai2) {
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
  addMessage("IA ARENA", ai1 + " versus " + ai2);
  addMessage("IA ARENA", "Debate conectado às APIs.");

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

console.log("IA Arena conectada ao servidor!");
