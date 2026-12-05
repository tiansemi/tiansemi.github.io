(function () {
  "use strict";

  const TRANSLATIONS = {
    en: {
      "Accueil": "Home",
      "Club": "Club",
      "Apprentissage": "Learning",
      "Blog": "Blog",
      "Portfolio": "Portfolio",
      "Contact": "Contact",
      "Navigation principale": "Main navigation",
      "Accueil TianSemi": "TianSemi home",
      "Ouvrir le menu": "Open menu",
      "Fermer le menu": "Close menu",
      "Langue du site": "Site language",
      "Changer de thème": "Change theme",
      "Aller au contenu principal": "Skip to main content",
      "TianSemi Corp.": "TianSemi Corp.",

      "Club Réseau & Cybersécurité · INPHB": "Network & Cybersecurity Club · INP-HB",
      "Apprendre, sécuriser, construire.": "Learn, secure, build.",
      "TianSemi rassemble des ressources pratiques, des outils interactifs et des projets pour progresser ensemble en réseau, cybersécurité et numérique.": "TianSemi brings together practical resources, interactive tools and projects to help learners progress in networking, cybersecurity and digital skills.",
      "Découvrir le club": "Discover the club",
      "Commencer à apprendre": "Start learning",
      "Commencer dès maintenant": "Start now",
      "Révisez avec les flashcards TOEIC ou testez vos connaissances avec le quiz interactif.": "Review with TOEIC flashcards or test your knowledge with the interactive quiz.",
      "outils interactifs disponibles": "interactive tools available",
      "mots à réviser dans les flashcards TOEIC": "words to review in the TOEIC flashcards",
      "catégories de vocabulaire TOEIC": "TOEIC vocabulary categories",
      "Un portail, quatre pôles": "One portal, four pillars",
      "Chaque pôle se construit progressivement. Les pages provisoires présentent déjà les accès utiles, sans promettre de contenu qui n’existe pas encore.": "Each pillar is being built progressively. Temporary pages already provide useful access points without promising content that does not exist yet.",
      "Découvrez l’histoire, la mission et la vision de TianSemi, club Réseau & Cybersécurité de l’INPHB.": "Discover the story, mission and vision of TianSemi, the INP-HB Network & Cybersecurity Club.",
      "Choisissez une filière — Réseaux, Cybersécurité, Linux, Programmation, Cloud/DevOps ou IA — puis pratiquez avec les outils disponibles.": "Choose a track — Networking, Cybersecurity, Linux, Programming, Cloud/DevOps or AI — then practice with the available tools.",
      "Découvrez les premiers articles TianSemi : introduction cybersécurité, retour Huawei ICT mondial et tutoriel réseau.": "Discover the first TianSemi articles: cybersecurity introduction, Huawei ICT world-stage feedback and a networking tutorial.",
      "Explorez prochainement les réalisations et le parcours de Moulo Oholo Jean Noël.": "Explore Moulo Oholo Jean Noël’s achievements and career path.",
      "En savoir plus": "Learn more",
      "Lire le blog": "Read the blog",
      "Envoyer": "Send",
      "Nom": "Name",
      "Téléphone": "Phone",
      "Message": "Message",

      "Réseaux": "Networking",
      "Cybersécurité": "Cybersecurity",
      "Programmation": "Programming",

      "Ressources disponibles": "Available resources",
      "Flashcards TOEIC": "TOEIC flashcards",

      "Moulo Oholo Jean Noël": "Moulo Oholo Jean Noël",
      "Réseaux": "Networking",

      "Club Réseau & Cybersécurité · INPHB": "Network & Cybersecurity Club · INP-HB",
      "Commencer à apprendre": "Start learning",
      "Découvrir le club": "Discover the club",
      "E-mail": "Email",


    }
  };

  Object.assign(TRANSLATIONS.en, {

    "Choisissez votre point d’entrée.": "Choose your entry point.",


  });

  Object.assign(TRANSLATIONS.en, {
    "Format international avec indicatif pays.": "International format with country code.",
    "Échangeons autour de votre projet ou de TianSemi.": "Let’s discuss your project or TianSemi.",
    "Utilisez le formulaire pour contacter le club. Nous répondrons dès que possible.": "Use the form to contact the club. We will reply as soon as possible.",
  });

  Object.assign(TRANSLATIONS.en, {
  });

  const SKIP_SELECTOR = "script, style, code, pre, svg, canvas, textarea, input, select";
  const ATTRS = ["title", "aria-label", "alt", "placeholder"];
  const originals = new WeakMap();
  if (window.TianSemiNetworkEngineeringTranslations) {
    Object.assign(TRANSLATIONS.en, window.TianSemiNetworkEngineeringTranslations);
  }

  const reverseEn = Object.fromEntries(Object.entries(TRANSLATIONS.en).map(([fr, en]) => [en, fr]));

  function normalize(text) {
    return text.replace(/\s+/g, " ").trim();
  }

  function getDictionary(lang) {
    return TRANSLATIONS[lang] || {};
  }

  function translateText(text, lang) {
    const compact = normalize(text);
    if (!compact) return text;
    if (lang === "fr") {
      const original = reverseEn[compact];
      if (!original) return text;
      const leadingFr = text.match(/^\s*/)?.[0] || "";
      const trailingFr = text.match(/\s*$/)?.[0] || "";
      return `${leadingFr}${original}${trailingFr}`;
    }
    const dictionary = getDictionary(lang);
    const translated = dictionary[compact];
    if (!translated) return text;
    const leading = text.match(/^\s*/)?.[0] || "";
    const trailing = text.match(/\s*$/)?.[0] || "";
    return `${leading}${translated}${trailing}`;
  }

  function shouldSkipNode(node) {
    const parent = node.parentElement;
    return !parent || Boolean(parent.closest(SKIP_SELECTOR));
  }

  function translateTextNode(node, lang) {
    if (shouldSkipNode(node)) return;
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    const original = originals.get(node);
    node.nodeValue = translateText(original, lang);
  }

  function translateAttributes(element, lang) {
    ATTRS.forEach((attr) => {
      if (!element.hasAttribute(attr)) return;
      const key = `i18nOriginal${attr.replace(/(^|-)([a-z])/g, (_, __, char) => char.toUpperCase())}`;
      if (!element.dataset[key]) {
        element.dataset[key] = element.getAttribute(attr);
      }
      element.setAttribute(attr, translateText(element.dataset[key], lang));
    });
  }

  function walk(root, lang) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return normalize(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => translateTextNode(node, lang));

    root.querySelectorAll("*").forEach((element) => {
      if (!element.closest(SKIP_SELECTOR)) translateAttributes(element, lang);
    });
  }

  function applyLanguage(lang) {
    document.documentElement.lang = lang;
    localStorage.setItem("lang", lang);
    document.querySelectorAll("#lang, .site-nav__language").forEach((select) => {
      if (select instanceof HTMLSelectElement && select.value !== lang) select.value = lang;
    });
    walk(document.body, lang);
    document.title = translateText(document.title, lang);
    document.dispatchEvent(new CustomEvent("tiansemi:i18n", { detail: { lang } }));
  }

  function bindSelectors() {
    document.querySelectorAll("#lang, .site-nav__language").forEach((select) => {
      if (!(select instanceof HTMLSelectElement) || select.dataset.i18nBound) return;
      select.dataset.i18nBound = "true";
      select.addEventListener("change", () => applyLanguage(select.value || "fr"));
    });
  }

  function init() {
    bindSelectors();
    applyLanguage(localStorage.getItem("lang") || document.documentElement.lang || "fr");

    const observer = new MutationObserver(() => {
      bindSelectors();
      walk(document.body, localStorage.getItem("lang") || document.documentElement.lang || "fr");
    });
    observer.observe(document.body, { childList: true, subtree: true });

    window.TianSemiI18n = { applyLanguage };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}());
