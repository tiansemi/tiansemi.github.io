"use strict";

const elemToggleFunc = function (elem) { 
  elem.classList.toggle("active"); 
};

const header = document.querySelector("[data-header]");
const goTopBtn = document.querySelector("[data-go-top]");

window.addEventListener("scroll", function () {
  if (!header || !goTopBtn) return;
  if (window.scrollY >= 10) {
    header.classList.add("active");
    goTopBtn.classList.add("active");
  } else {
    header.classList.remove("active");
    goTopBtn.classList.remove("active");
  }
});

const toggleBtnBox = document.querySelector("[data-toggle-box]");
const toggleBtns = document.querySelectorAll("[data-toggle-btn]");
const skillsBox = document.querySelector("[data-skills-box]");

for (let i = 0; i < toggleBtns.length; i++) {
  toggleBtns[i].addEventListener("click", function () {
    elemToggleFunc(toggleBtnBox);
    for (let i = 0; i < toggleBtns.length; i++) { 
      elemToggleFunc(toggleBtns[i]); 
    }
    elemToggleFunc(skillsBox);
  });
}

// Navigation and theme state are handled by assets/js/navigation.js.

// Language switcher
const langSelector = document.querySelector("#lang");

// Language translations
const translations = {
  en: {
    "hero-title": "I build practical web experiences",
    "contact-title": "Have You Any Project? Please Drop a Message",
    "btn-send": "Send",
    "phone-format": "Use international format with country code, e.g. +2250777366687.",
    "copyright": "All rights reserved",
  },
  fr: {
    "hero-title": "Je crée des expériences web utiles",
    "contact-title": "Vous Avez un Projet ? Envoyez-moi un Message",
    "btn-send": "Envoyer",
    "phone-format": "Utilisez le format international avec indicatif pays, ex. +2250777366687.",
    "copyright": "Tous droits réservés",
  }
};

// Update text content based on selected language
// Apply translations based on data-i18n attributes
function applyTranslations(lang) {
  const nodes = document.querySelectorAll('[data-i18n]');
  nodes.forEach((node) => {
    const key = node.getAttribute('data-i18n');
    if (!key) return;
    const text = translations[lang] && translations[lang][key];
    if (text === undefined) return;

    // Skip welcome-user as it's handled by Firebase auth system
    if (key === 'welcome-user') return;

    // If the node is an input or textarea, set placeholder
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
      node.placeholder = text;
      return;
    }

    // If the node has data-i18n-attr, set that attribute instead of textContent
    const attr = node.getAttribute('data-i18n-attr');
    if (attr) {
      node.setAttribute(attr, text);
      return;
    }

    // Handle buttons with icons - preserve HTML structure
    if (node.querySelector('ion-icon')) {
      const icon = node.querySelector('ion-icon');
      const span = node.querySelector('span') || document.createElement('span');
      span.textContent = text;
      node.innerHTML = '';
      node.appendChild(icon);
      node.appendChild(span);
      return;
    }

    // Default: set textContent
    node.textContent = text;
  });

  // Keep the footer year current without requiring a yearly content update.
  const copyright = document.querySelector('.copyright');
  if (copyright) {
    copyright.textContent = `© ${new Date().getFullYear()} TianSemi Corp.`;
  }
}

// Update language and persist
function updateLanguage(lang) {
  document.documentElement.lang = lang;
  localStorage.setItem('lang', lang);
  if (langSelector) langSelector.value = lang;
  applyTranslations(lang);
}

// (Removed duplicate event listener: see DOMContentLoaded block for correct handler)

// Initialize with current language
// Language detection helper
function detectLanguage() {
  return localStorage.getItem('lang') || document.documentElement.lang || 'en';
}

// Initialize translations and watchers after DOM content is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Set initial language selection
  const initialLang = detectLanguage();
  if (langSelector) langSelector.value = initialLang;

  // When user changes language via selector
  if (langSelector) {
    langSelector.addEventListener('change', (e) => {
      updateLanguage(e.target.value);
    });
  }

  // Observe changes to <html lang> (in case other scripts update it)
  const htmlElement = document.documentElement;
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'attributes' && mutation.attributeName === 'lang') {
        const newLang = detectLanguage();
        if (langSelector) langSelector.value = newLang;
        applyTranslations(newLang);
      }
    });
  });
  observer.observe(htmlElement, { attributes: true });

  // Apply initial translations
  updateLanguage(initialLang);
  
  // Restore user interface after language change
  setTimeout(() => {
    if (typeof window.restoreUserInterface === 'function') {
      window.restoreUserInterface();
    }
  }, 100);
});

// Override updateLanguage to restore user interface
const originalUpdateLanguage = updateLanguage;
updateLanguage = function(lang) {
  originalUpdateLanguage(lang);
  
  // Restore user interface after translation
  setTimeout(() => {
    if (typeof window.restoreUserInterface === 'function') {
      window.restoreUserInterface();
    }
  }, 50);
};

// Contact form: submit to Formspree without leaving the page.
const contactForm = document.querySelector('[data-contact-form]');

if (contactForm) {
  const contactSubmit = contactForm.querySelector('[data-contact-submit]');
  const contactStatus = contactForm.querySelector('[data-contact-status]');

  const getContactMessages = () => translations[detectLanguage()] || translations.en;

  const setContactStatus = (messageKey, state = '') => {
    contactStatus.textContent = getContactMessages()[messageKey];
    contactStatus.className = `contact-form-status${state ? ` is-${state}` : ''}`;
  };

  contactForm.addEventListener('invalid', () => {
    contactForm.classList.add('was-validated');
    setContactStatus('form-validation-error', 'error');
  }, true);

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!contactForm.checkValidity()) {
      contactForm.classList.add('was-validated');
      setContactStatus('form-validation-error', 'error');
      contactForm.reportValidity();
      return;
    }

    contactSubmit.disabled = true;
    contactSubmit.textContent = getContactMessages()['form-sending'];
    setContactStatus('form-sending');

    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { Accept: 'application/json' }
      });

      if (!response.ok) throw new Error('Formspree request failed');

      contactForm.reset();
      contactForm.classList.remove('was-validated');
      setContactStatus('form-success', 'success');
    } catch (error) {
      setContactStatus('form-error', 'error');
    } finally {
      contactSubmit.disabled = false;
      contactSubmit.textContent = getContactMessages()['btn-send'];
    }
  });
}
