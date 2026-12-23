import './styles/switcher.css';
import './styles/drainage.css';
import './styles/hand.css';
import { createDrainageView } from './drainage/index.js';
import { createHandView } from './hand/index.js';

const VIEW_META = {
  drainage: {
    title: '4WD Tethered Drainage Robot | Nain 3D Views',
    themeColor: '#111719',
    swapLabel: 'Sign Glove',
    swapAria: 'Swap 3D model to Sign Language Glove',
  },
  hand: {
    title: 'Signa — Sign Language Glove | Nain 3D Views',
    themeColor: '#f2f0e9',
    swapLabel: 'Drainage Bot',
    swapAria: 'Swap 3D model to Drainage Inspection Robot',
  },
};

const swapButton = document.querySelector('#model-swap-btn');
const swapLabel = document.querySelector('#swap-label');
const themeMeta = document.querySelector('meta[name="theme-color"]');

const viewElements = {
  drainage: document.querySelector('#view-drainage'),
  hand: document.querySelector('#view-hand'),
};

const viewFactories = {
  drainage: createDrainageView,
  hand: createHandView,
};

const instances = {
  drainage: null,
  hand: null,
};

let activeView = null;

function ensureInstance(name) {
  if (!instances[name]) {
    instances[name] = viewFactories[name](viewElements[name]);
  }
  return instances[name];
}

function setActiveView(nextView, { updateHash = true } = {}) {
  if (!VIEW_META[nextView] || nextView === activeView) return;

  if (activeView && instances[activeView]) {
    instances[activeView].deactivate();
  }

  for (const [name, element] of Object.entries(viewElements)) {
    const isTarget = name === nextView;
    element.hidden = !isTarget;
    element.classList.toggle('is-active', isTarget);
  }

  const meta = VIEW_META[nextView];
  document.body.dataset.activeView = nextView;
  document.title = meta.title;
  if (themeMeta) themeMeta.setAttribute('content', meta.themeColor);
  swapLabel.textContent = meta.swapLabel;
  swapButton.setAttribute('aria-label', meta.swapAria);

  if (updateHash && window.location.hash !== `#${nextView}`) {
    history.replaceState(null, '', `#${nextView}`);
  }

  activeView = nextView;
  const instance = ensureInstance(nextView);
  instance.activate();
  requestAnimationFrame(() => {
    instance.resize();
  });
}

swapButton.addEventListener('click', () => {
  const next = activeView === 'drainage' ? 'hand' : 'drainage';
  setActiveView(next);
  swapButton.blur();
});

window.addEventListener('hashchange', () => {
  const hashView = window.location.hash.replace('#', '').toLowerCase();
  if (VIEW_META[hashView]) {
    setActiveView(hashView, { updateHash: false });
  }
});

window.addEventListener('beforeunload', () => {
  for (const instance of Object.values(instances)) {
    instance?.dispose();
  }
});

const initialHash = window.location.hash.replace('#', '').toLowerCase();
const initialView = VIEW_META[initialHash] ? initialHash : 'drainage';
setActiveView(initialView, { updateHash: false });
