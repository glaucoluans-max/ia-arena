
const topicInput = document.getElementById("topic");
const ai1Input = document.getElementById("ai1");
const ai2Input = document.getElementById("ai2");
const roundsInput = document.getElementById("rounds");
const messages = document.getElementById("messages");
const statusText = document.getElementById("status");
const userMessage = document.getElementById("userMessage");

let currentRound = 0;
let totalRounds = 0;
let debateTopic = "";
let debateActive = false;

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

function startDebate() {
  const topic = topicInput.value.trim();
  const ai1 = ai1Input.value;
  const ai2 = ai2Input.value;

  if (!topic) {
    alert("Digite um tema para começar o debate!");
    return;
  }

  if (ai1 === ai2) {
    alert("Escolha duas inteligências diferentes!");
    return;
  }

  debateTopic = topic;
  totalRounds = Number(roundsInput.value);
  currentRound = 0;
  debateActive = true;

  messages.innerHTML = "";

  addMessage("IA ARENA", "Tema: " + debateTopic);
  addMessage("IA ARENA", ai1 + " enfrentará " + ai2 + ".");
  addMessage("IA ARENA", "Modo demonstração: as respostas ainda não vêm das APIs reais.");

  statusText.textContent = "Debate iniciado. Preparando a primeira rodada...";

  nextRound();
}

function nextRound() {
  if (!debateActive) return;

  if (currentRound >= totalRounds) {
    debateActive = false;
    statusText.textContent = "Debate finalizado!";
    addMessage("IA ARENA", "Fim das rodadas. Obrigado por acompanhar!");
    return;
  }

  currentRound++;

  const ai1 = ai1Input.value;
  const ai2 = ai2Input.value;

  addMessage("RODADA " + currentRound, "Tema em discussão: " + debateTopic);

  addMessage(
    ai1,
    "Esta inteligência apresentará seus argumentos sobre \"" +
    debateTopic +
    "\". A conexão com a API será ativada na próxima etapa."
  );

  addMessage(
    ai2,
    "Esta inteligência terá a oportunidade de contestar e apresentar outra perspectiva sobre \"" +
    debateTopic +
    "\". A conexão com a API será ativada na próxima etapa."
  );

  statusText.textContent =
    "Rodada " + currentRound + " de " + totalRounds +
    " concluída no modo demonstração.";
}

function sendUserMessage() {
  const content = userMessage.value.trim();

  if (!content) {
    alert("Escreva sua participação primeiro.");
    return;
  }

  addMessage("VOCÊ", content, "user");

  userMessage.value = "";

  statusText.textContent =
    "Sua participação foi registrada na arena.";
}

document.getElementById("start").addEventListener("click", startDebate);

document.getElementById("send").addEventListener("click", sendUserMessage);

console.log("IA Arena carregada com sucesso!");
