import { getLang } from './lang.js';
import { STRINGS } from './i18n.js';

const lang = getLang();
const t = STRINGS[lang].eli;
const SUGGESTED_QUESTIONS = [t.q1, t.q2, t.q3];

// Ces éléments sont créés dynamiquement par renderSharedLayout() : on ne les cherche
// qu'au moment de initChat(), jamais au chargement du module (ils n'existeraient pas encore).
let chatPanel, messagesEl, suggestionsEl, inputEl;

const conversationHistory = [];

function addMessage(text, isFromUser) {
  const bubble = document.createElement('div');
  bubble.className = 'm' + (isFromUser ? ' u' : '');
  bubble.textContent = text;
  messagesEl.append(bubble);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return bubble;
}

/** Lit le flux SSE renvoyé par /api/chat et met à jour la bulle de réponse au fur et à mesure. */
async function streamAssistantReply(replyBubble) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: conversationHistory, lang }),
  });

  if (!response.ok) {
    const { error } = await response.json();
    replyBubble.textContent = error || 'Erreur';
    return null;
  }

  replyBubble.textContent = '';
  let fullText = '';
  let buffer = '';

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // dernière ligne potentiellement incomplète, à conserver pour le prochain tour

    for (const line of lines) {
      if (!line.startsWith('data: ') || line.includes('[DONE]')) continue;
      try {
        const delta = JSON.parse(line.slice(6)).choices[0].delta.content || '';
        fullText += delta;
        replyBubble.textContent = fullText;
        messagesEl.scrollTop = messagesEl.scrollHeight;
      } catch {
        // fragment JSON incomplet ou événement non pertinent : on l'ignore
      }
    }
  }

  return fullText;
}

async function askEli(question) {
  addMessage(question, true);
  conversationHistory.push({ role: 'user', content: question });

  const replyBubble = addMessage('…', false);
  try {
    const fullReply = await streamAssistantReply(replyBubble);
    if (fullReply != null) conversationHistory.push({ role: 'assistant', content: fullReply });
  } catch {
    replyBubble.textContent = 'Connexion impossible.';
  }
}

function showWelcomeMessage() {
  addMessage(t.greet, false);
  SUGGESTED_QUESTIONS.forEach(question => {
    const button = document.createElement('button');
    button.className = 'btn';
    button.style.cssText = 'padding:.3em .7em;font-size:.8rem';
    button.textContent = question;
    button.onclick = () => {
      suggestionsEl.remove();
      askEli(question);
    };
    suggestionsEl.append(button);
  });
}

export function initChat() {
  chatPanel = document.querySelector('#chat');
  messagesEl = document.querySelector('#msgs');
  suggestionsEl = document.querySelector('#sg');
  inputEl = document.querySelector('#ci');

  document.querySelector('#eli').onclick = () => {
    chatPanel.classList.toggle('on');
    if (!messagesEl.children.length) showWelcomeMessage();
  };

  inputEl.onkeydown = event => {
    if (event.key === 'Enter' && event.target.value.trim()) {
      askEli(event.target.value);
      event.target.value = '';
    }
  };
}
