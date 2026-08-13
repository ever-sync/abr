document.documentElement.classList.add('motion-ready');

const loaderStarted = window.__abrLoaderStarted || performance.now();
const pageLoader = document.querySelector('[data-loader]');
const loaderCount = document.querySelector('[data-loader-count]');
const loaderElapsed = performance.now() - loaderStarted;
const loaderDuration = 4000;
const loaderExitAt = 3300;
let heroIntroDelay = 0;

if (pageLoader) {
  heroIntroDelay = Math.max(0, loaderDuration - loaderElapsed - 180);
  const updateLoaderCount = (now) => {
    const progress = Math.min((now - loaderStarted) / loaderExitAt, 1);
    loaderCount.textContent = String(Math.round(progress * 100)).padStart(2, '0');
    if (progress < 1) requestAnimationFrame(updateLoaderCount);
  };
  requestAnimationFrame(updateLoaderCount);
  setTimeout(() => pageLoader.classList.add('is-leaving'), Math.max(0, loaderExitAt - loaderElapsed));
  setTimeout(() => {
    pageLoader.remove();
    document.documentElement.classList.remove('has-loader');
  }, Math.max(100, loaderDuration - loaderElapsed));
} else {
  document.documentElement.classList.remove('has-loader');
}

const header = document.querySelector('[data-header]');
const toggle = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('[data-nav]');

const setHeader = () => header.classList.toggle('scrolled', window.scrollY > 24);
setHeader();
window.addEventListener('scroll', setHeader, { passive: true });

toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Narrativa de scroll: o conteúdo acompanha a direção da leitura.
   A seção mais próxima do centro assume o foco; as vizinhas recuam. */
if (!reduceMotion) {
  const scrollScenes = [...document.querySelectorAll('main > section:not(.hero)')];
  if (scrollScenes.length) {
    document.documentElement.classList.add('scroll-scenes');
    for (const scene of scrollScenes) {
      const sceneItems = scene.querySelectorAll('.container > :not(.section-index)');
      for (let index = 0; index < sceneItems.length; index++) {
        sceneItems[index].classList.add('scene-item');
        sceneItems[index].style.setProperty('--scene-delay', `${Math.min(index, 5) * 55}ms`);
      }
    }
    let lastScrollY = window.scrollY;
    let scrollDirection = 'down';
    let activeScene = -1;
    let sceneFrame = 0;

    const updateScrollScenes = () => {
      const viewportFocus = window.innerHeight * 0.46;
      const currentScrollY = window.scrollY;
      if (Math.abs(currentScrollY - lastScrollY) > 3) {
        scrollDirection = currentScrollY > lastScrollY ? 'down' : 'up';
        lastScrollY = currentScrollY;
      }

      let closestIndex = 0;
      let closestDistance = Infinity;
      for (let index = 0; index < scrollScenes.length; index++) {
        const rect = scrollScenes[index].getBoundingClientRect();
        const sceneFocus = Math.min(Math.max(viewportFocus, rect.top), rect.bottom);
        const distance = Math.abs(sceneFocus - viewportFocus);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      }

      if (closestIndex !== activeScene) {
        activeScene = closestIndex;
        document.documentElement.dataset.scrollDirection = scrollDirection;
        for (let index = 0; index < scrollScenes.length; index++) {
          const scene = scrollScenes[index];
          scene.classList.toggle('scene-active', index === activeScene);
          scene.classList.toggle('scene-before', index < activeScene);
          scene.classList.toggle('scene-after', index > activeScene);
        }
      }
      sceneFrame = 0;
    };

    const requestSceneUpdate = () => {
      if (!sceneFrame) sceneFrame = requestAnimationFrame(updateScrollScenes);
    };

    updateScrollScenes();
    window.addEventListener('scroll', requestSceneUpdate, { passive: true });
    window.addEventListener('resize', requestSceneUpdate, { passive: true });
  }
}

const heroVideo = document.querySelector('[data-hero-video]');
if (heroVideo) {
  if (reduceMotion) {
    heroVideo.pause();
    heroVideo.removeAttribute('autoplay');
  } else {
    const showHeroVideo = () => heroVideo.classList.add('is-playing');
    heroVideo.addEventListener('playing', showHeroVideo, { once: true });
    heroVideo.play().catch(() => heroVideo.classList.remove('is-playing'));
  }
}

const preventOrphan = (element) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
  });
  let lastTextNode = null;
  while (walker.nextNode()) lastTextNode = walker.currentNode;
  if (!lastTextNode) return;
  lastTextNode.textContent = lastTextNode.textContent.replace(/\s+(\S+[.!?…,:;]?)\s*$/, '\u00A0$1');
};

for (const element of document.querySelectorAll('h1, h2, h3, p, blockquote, li')) {
  preventOrphan(element);
}

const hero = document.querySelector('.hero');
const heroTitle = hero?.querySelector('h1');
if (heroTitle) {
  const accessibleTitle = heroTitle.textContent.trim();
  let wordIndex = 0;
  const wrapWords = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        const parts = child.textContent.split(/(\s+)/);
        for (const part of parts) {
          if (!part.trim()) {
            fragment.append(document.createTextNode(part));
            continue;
          }
          const mask = document.createElement('span');
          const word = document.createElement('span');
          mask.className = 'word-mask';
          mask.setAttribute('aria-hidden', 'true');
          word.className = 'word';
          word.style.setProperty('--word-index', wordIndex++);
          word.textContent = part;
          mask.append(word);
          fragment.append(mask);
        }
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        wrapWords(child);
      }
    }
  };
  heroTitle.setAttribute('aria-label', accessibleTitle);
  wrapWords(heroTitle);
  setTimeout(() => requestAnimationFrame(() => hero.classList.add('hero-intro')), heroIntroDelay);
}

if (!reduceMotion && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -45px' });
  for (const element of document.querySelectorAll('.reveal')) observer.observe(element);
} else {
  for (const element of document.querySelectorAll('.reveal')) element.classList.add('is-visible');
}

if (!reduceMotion && hero && matchMedia('(pointer:fine)').matches) {
  let pointerX = 0;
  let pointerY = 0;
  let pointerFrame = 0;
  hero.addEventListener('pointermove', (event) => {
    const rect = hero.getBoundingClientRect();
    pointerX = (event.clientX / rect.width - 0.5);
    pointerY = (event.clientY / rect.height - 0.5);
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      hero.style.setProperty('--hero-x', `${pointerX * -12}px`);
      hero.style.setProperty('--hero-y', `${pointerY * -8}px`);
      hero.style.setProperty('--grid-x', `${pointerX * 9}px`);
      hero.style.setProperty('--grid-y', `${pointerY * 7}px`);
      pointerFrame = 0;
    });
  }, { passive: true });
}

const methodList = document.querySelector('[data-method-list]');
if (methodList && 'IntersectionObserver' in window) {
  const methodSteps = [...methodList.children];
  const methodObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const activeIndex = methodSteps.indexOf(entry.target);
      for (let index = 0; index < methodSteps.length; index++) {
        methodSteps[index].classList.toggle('method-active', index <= activeIndex);
      }
      methodList.style.setProperty('--method-progress', String((activeIndex + 1) / methodSteps.length));
    }
  }, { threshold: 0.62, rootMargin: '-12% 0px -28%' });
  for (const step of methodSteps) methodObserver.observe(step);
}

if (!reduceMotion && matchMedia('(pointer:fine)').matches) {
  const spotlightCards = document.querySelectorAll('.differential-grid article, .solution-card, .journey-grid article');
  for (const card of spotlightCards) {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    }, { passive: true });
  }

  for (const button of document.querySelectorAll('.button')) {
    button.addEventListener('pointermove', (event) => {
      const rect = button.getBoundingClientRect();
      button.style.setProperty('--mag-x', `${(event.clientX - rect.left - rect.width / 2) * 0.08}px`);
      button.style.setProperty('--mag-y', `${(event.clientY - rect.top - rect.height / 2) * 0.12}px`);
    }, { passive: true });
    button.addEventListener('pointerleave', () => {
      button.style.setProperty('--mag-x', '0px');
      button.style.setProperty('--mag-y', '0px');
    });
  }
}

const counters = document.querySelectorAll('[data-counter]');
if (counters.length && 'IntersectionObserver' in window) {
  const counterObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const counter = entry.target;
      const target = Number(counter.dataset.counter);
      const suffix = counter.dataset.suffix || '';
      if (reduceMotion) {
        counter.textContent = `${target}${suffix}`;
      } else {
        const startedAt = performance.now();
        const duration = 1050;
        const updateCounter = (now) => {
          const progress = Math.min((now - startedAt) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 4);
          counter.textContent = `${Math.round(target * eased)}${suffix}`;
          if (progress < 1) requestAnimationFrame(updateCounter);
        };
        requestAnimationFrame(updateCounter);
      }
      counterObserver.unobserve(counter);
    }
  }, { threshold: 0.7 });
  for (const counter of counters) counterObserver.observe(counter);
}

document.querySelector('[data-year]').textContent = new Date().getFullYear();

const form = document.querySelector('[data-form]');
const status = document.querySelector('[data-form-status]');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  sessionStorage.setItem('abrGlobalLead', JSON.stringify(data));
  status.textContent = 'Recebemos suas informações. Nossa equipe analisará o momento da sua empresa e entrará em contato para orientar os próximos passos.';
  form.reset();
});

const legal = {
  privacidade: ['Política de Privacidade', 'Os dados informados neste site são utilizados para analisar sua solicitação e permitir o contato da equipe ABR GLOBAL. Eles não devem ser compartilhados com terceiros fora da operação necessária ao atendimento, salvo obrigação legal. Para solicitar correção ou exclusão, entre em contato pelos canais oficiais da empresa.'],
  termos: ['Termos de Uso', 'O conteúdo deste site tem caráter institucional e não constitui promessa de resultado, oferta definitiva ou aconselhamento jurídico, tributário ou aduaneiro. O escopo de cada serviço, responsabilidades, prazos e valores será definido em proposta e contrato próprios.']
};
const dialog = document.querySelector('[data-dialog]');
const dialogContent = document.querySelector('[data-dialog-content]');
for (const button of document.querySelectorAll('[data-legal]')) {
  button.addEventListener('click', () => {
    const [title, copy] = legal[button.dataset.legal];
    dialogContent.innerHTML = `<h2>${title}</h2><p>${copy}</p>`;
    dialog.showModal();
  });
}
document.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
