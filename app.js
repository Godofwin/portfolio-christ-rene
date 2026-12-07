const projects = [...document.querySelectorAll('.project')];
const domainButtons = [...document.querySelectorAll('.filter')];
const search = document.querySelector('#search');
const measurements = document.querySelector('#measure-only');
const proof = document.querySelector('#proof-filter');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
let selectedDomain = 'Tous';

function normalize(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr');
}

const index = new Map(projects.map((project) => [
  project, normalize(project.dataset.search + ' ' + project.textContent)
]));

function applyFilters() {
  const tokens = normalize(search.value).trim().split(/\s+/).filter(Boolean);
  let matches = 0;
  for (const project of projects) {
    const visible = (selectedDomain === 'Tous' || project.dataset.domain === selectedDomain)
      && tokens.every((token) => index.get(project).includes(token))
      && (!measurements.checked || project.dataset.measure === 'yes')
      && (proof.value === 'Tous' || proof.value === project.dataset.proof);
    project.hidden = !visible;
    matches += Number(visible);
  }
  count.textContent = matches + (matches > 1 ? ' projets' : ' projet');
  empty.hidden = matches !== 0;
}

function setDomain(domain) {
  selectedDomain = domain;
  for (const button of domainButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === domain));
  }
}

function resetFilters() {
  setDomain('Tous');
  search.value = '';
  measurements.checked = false;
  proof.value = 'Tous';
  applyFilters();
}

function reveal(hash, focus = false) {
  let target;
  try {
    target = document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return;
  }
  if (!target) return;
  if (target === search || target.id === 'titre') {
    if (focus) target.focus({preventScroll: true});
    return;
  }
  const project = target.closest('.project');
  if (!project) return;

  if (project.hidden) resetFilters();
  const details = project.querySelector('details');
  details.open = true;
  if (focus) {
    const focusTarget = target === project ? details.querySelector('summary') : target;
    if (target !== project) target.tabIndex = -1;
    focusTarget.focus({preventScroll: true});
  }
  requestAnimationFrame(() => target.scrollIntoView({block: target === project ? 'start' : 'center'}));
}

for (const button of domainButtons) {
  button.addEventListener('click', () => {
    setDomain(button.dataset.filter);
    applyFilters();
  });
}
search.addEventListener('input', applyFilters);
measurements.addEventListener('change', applyFilters);
proof.addEventListener('change', applyFilters);
document.querySelector('#reset-filters').addEventListener('click', resetFilters);
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (event.defaultPrevented || !link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  reveal(link.hash, true);
});
window.addEventListener('hashchange', () => reveal(location.hash));

let printState;
window.addEventListener('beforeprint', () => {
  if (printState) return;
  printState = projects.map((project) => {
    const details = project.querySelector('details');
    const previous = {project, details, hidden: project.hidden, open: details.open};
    project.hidden = false;
    details.open = true;
    return previous;
  });
});
window.addEventListener('afterprint', () => {
  for (const item of printState ?? []) {
    item.project.hidden = item.hidden;
    item.details.open = item.open;
  }
  printState = undefined;
});
document.querySelector('#print-portfolio').addEventListener('click', () => window.print());
applyFilters();
reveal(location.hash);

const mainNavigation = document.querySelector('.main-nav');
const navigationStops = [...mainNavigation.querySelectorAll('a[href^="#"]')].map((link) => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));
const masthead = document.querySelector('.mast');
let navigationFrame = 0;
let activeNavigation = null;

function updateNavigation() {
  navigationFrame = 0;
  const boundary = masthead.getBoundingClientRect().bottom + 28;
  let next = null;
  for (const {link, section} of navigationStops) {
    if (section.getBoundingClientRect().top <= boundary) next = link;
  }
  const atBottom = window.scrollY > 0
    && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atBottom) next = navigationStops.at(-1).link;
  if (next === activeNavigation) return;
  activeNavigation?.removeAttribute('aria-current');
  next?.setAttribute('aria-current', 'location');
  activeNavigation = next;
}

function scheduleNavigationUpdate() {
  if (!navigationFrame) navigationFrame = requestAnimationFrame(updateNavigation);
}

window.addEventListener('scroll', scheduleNavigationUpdate, {passive: true});
window.addEventListener('resize', scheduleNavigationUpdate);
updateNavigation();

const imageReader = document.querySelector('#image-reader');
const enlarged = imageReader.querySelector('img');
const caption = document.querySelector('#image-caption');
const projectLink = document.querySelector('#image-project');
document.addEventListener('click', event => {
  const link = event.target.closest('.gallery-item, .project-evidence a');
  if (event.defaultPrevented || !link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const image = link.querySelector('img');
  if (!image || !imageReader.showModal) return;
  event.preventDefault();
  const target = link.hash && document.getElementById(link.hash.slice(1));
  const project = link.closest('.project') || target?.closest?.('.project');
  projectLink.hidden = !project;
  if (project) projectLink.href = '#' + project.id;
  enlarged.src = image.currentSrc || image.src;
  enlarged.alt = image.alt;
  caption.textContent = link.querySelector('small')?.textContent || link.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
  imageReader.showModal();
}, true);
projectLink.addEventListener('click', () => imageReader.close());
imageReader.querySelector('button').addEventListener('click', () => imageReader.close());
imageReader.addEventListener('click', event => {
  if (event.target === imageReader && !imageReader.matches(':hover')) imageReader.close();
});

const studioSwitch = document.querySelector('.studio-switch');
const featuredProjects = {
  pcb: ['Sablier électronique', '91ed270667c7.jpg', 'Prototype du sablier électronique avec ses fils d’alimentation'],
  balance: ['Balance électronique', 'balance-pont-jauges.jpg', 'Pont de jauges et multimètre sur le banc de mesure'],
  mcp: ['Potentiomètre numérique MCP4261', 'mcp-cablage.jpg', 'Câblage du potentiomètre numérique pour les essais SPI']
};
if (studioSwitch) {
  const panel = document.querySelector('#studio-feature');
  const photo = panel.querySelector('img');
  studioSwitch.hidden = false;
  studioSwitch.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const project = button.dataset.project;
    const [title, file, description] = featuredProjects[project];
    photo.src = 'assets/' + file;
    photo.alt = description;
    panel.querySelector('figcaption span').textContent = title;
    for (const link of panel.querySelectorAll('a')) link.hash = project;
    for (const choice of studioSwitch.children) choice.setAttribute('aria-pressed', String(choice === button));
  });
}
