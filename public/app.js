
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

if (ai1Input.value.toLowerCase().includes("gemini")) {
  responses.reverse();
}

responses.forEach(item => {
  addMessage(item.name, item.text);

  history.push({
    speaker: item.name,
    text: item.text
  });
});
