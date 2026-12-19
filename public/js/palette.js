// Ces éléments sont créés dynamiquement par renderSharedLayout() : on ne les cherche
// qu'au moment de initPalette(), jamais au chargement du module.
let overlay, input, list;

function renderMatches(commands, query) {
  list.innerHTML = '';
  commands
    .filter(([label]) => label.toLowerCase().includes(query.toLowerCase()))
    .forEach(([label, run]) => {
      const item = document.createElement('div');
      item.textContent = label;
      item.onclick = () => {
        overlay.classList.remove('on');
        run();
      };
      list.append(item);
    });
}

/** Construit et branche la palette de commandes. `commands` : liste de [libellé, action]. */
export function initPalette(commands) {
  overlay = document.querySelector('#ov');
  input = document.querySelector('#pin');
  list = document.querySelector('#pl');

  function open(shouldOpen) {
    overlay.classList.toggle('on', shouldOpen);
    if (shouldOpen) {
      input.value = '';
      renderMatches(commands, '');
      input.focus();
    }
  }

  document.querySelector('#pk').onclick = () => open(true);
  input.oninput = event => renderMatches(commands, event.target.value);
  input.onkeydown = event => {
    if (event.key === 'Enter') list.querySelector('div')?.click();
  };
  overlay.onclick = event => {
    if (event.target === overlay) open(false);
  };

  addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      open(true);
    }
    if (event.key === 'Escape') {
      open(false);
      document.querySelector('#zm').classList.remove('on');
      document.querySelector('#chat').classList.remove('on');
    }
  });
}
