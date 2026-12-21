// Textes fixes de l'interface (hors contenus éditables de content/). Un objet par langue.

export const PAGE_TITLES = {
  en: { home: 'Elicha - Backend Developer & Infrastructure Engineer', parcours: 'Journey — Elicha', realisations: 'Projects — Elicha', competences: 'Skills — Elicha', certifications: 'Certifications — Elicha', services: 'Services — Elicha', contact: 'Contact — Elicha' },
  fr: { home: 'Elicha - Développeur backend & ingénieur infrastructure', parcours: 'Parcours — Elicha', realisations: 'Réalisations — Elicha', competences: 'Compétences — Elicha', certifications: 'Certifications — Elicha', services: 'Services — Elicha', contact: 'Contact — Elicha' },
};

export const STRINGS = {
  en: {
    nav: { home: 'Home', parcours: 'Journey', realisations: 'Projects', competences: 'Skills', certifications: 'Certifications', services: 'Services', contact: 'Contact' },
    hero: {
    badges: ['API', 'DevOps', 'Security'],
      liveMany: n => `${n} visitors live`,
      liveOne: '1 visitor live',
      liveNone: 'no one online right now',
      offline: 'offline',
      viewProjects: 'View my projects',
      contactMe: 'Contact me',
      downloadCV: 'Download CV',
    },
    stats: { projects: 'Projects built', infra: 'Infrastructure deployments', certs: 'Certifications', based: 'Based in Lomé — open to remote work', remote: 'Open to remote work', city: 'Lomé' },
    parcours: { title: 'Journey', sub: 'Learning, building and growing along the way.', show: 'View my journey', hide: 'Hide my journey' },
    competences: { title: 'Skills', sub: "Each level is backed by a real project, not a percentage.", principlesTitle: 'How I work' },
    services: { title: 'Services', note: "This list isn't exhaustive — I learn something new every day.", cta: "Let's talk about your project" },
    certifications: { title: 'Certifications', addLink: 'Link coming soon' },
    realisations: { title: 'Projects', viewOnline: 'View online', noDemo: 'No public demo', all: 'All', prev: 'Previous project', next: 'Next project', hint: 'Drag, swipe or use the arrow keys', app: 'Mobile app' },
    contact: {
      title: 'Contact', name: 'Name', email: 'Email', budget: 'Estimated budget (optional)', message: 'Your message',
      send: 'Send', sending: 'Sending…', sent: 'Thanks, message sent!', copyEmail: 'Copy email', copied: 'Copied',
      channels: 'Direct channels', networkError: 'Network error.', cvHint: '',
      types: ['API / business application', 'Secure infrastructure', 'Digitization', 'Other'],
    },
    eli: { greet: "Hi, I'm ELI, Elicha's assistant. What would you like to know?", q1: 'What can you do?', q2: 'Tell me about your projects', q3: 'How can I reach you?', placeholder: 'Ask a question…' },
    palette: { goto: 'Go to: ', theme: 'Toggle theme', chat: 'Open ELI chat', cv: 'Download CV', lang: 'Passer en français' },
    privacyTitle: 'Your privacy',
    privacy: 'This site measures its audience without cookies; IP addresses are hashed.',
  },
  fr: {
    nav: { home: 'Accueil', parcours: 'Parcours', realisations: 'Réalisations', competences: 'Compétences', certifications: 'Certifications', services: 'Services', contact: 'Contact' },
    hero: {
    badges: ['API', 'DevOps', 'Sécurité'],
      liveMany: n => `${n} visiteurs en direct`,
      liveOne: '1 visiteur en direct',
      liveNone: 'aucun visiteur en ce moment',
      offline: 'hors ligne',
      viewProjects: 'Voir mes réalisations',
      contactMe: 'Me contacter',
      downloadCV: 'Télécharger le CV',
    },
    stats: { projects: 'Projets réalisés', infra: "Déploiements d'infrastructure", certs: 'Certifications', based: 'Basé à Lomé — ouvert au remote', remote: 'Ouvert au télétravail', city: 'Lomé' },
    parcours: { title: 'Parcours', sub: 'Apprendre, construire et progresser en chemin.', show: 'Voir mon parcours', hide: 'Masquer mon parcours' },
    competences: { title: 'Compétences', sub: "Chaque niveau s'appuie sur un vrai projet, pas sur un pourcentage.", principlesTitle: 'Ma façon de travailler' },
    services: { title: 'Services', note: "Cette liste n'est pas exhaustive : j'apprends chaque jour.", cta: 'Parlons de votre projet' },
    certifications: { title: 'Certifications', addLink: 'Lien à venir' },
    realisations: { title: 'Réalisations', viewOnline: 'Voir en ligne', noDemo: 'Pas de démo publique', all: 'Tous', prev: 'Projet précédent', next: 'Projet suivant', hint: 'Glissez, balayez ou utilisez les flèches', app: 'Application mobile' },
    contact: {
      title: 'Contact', name: 'Nom', email: 'Email', budget: 'Budget indicatif (optionnel)', message: 'Votre message',
      send: 'Envoyer', sending: 'Envoi…', sent: 'Merci, message envoyé !', copyEmail: "Copier l'email", copied: 'Copié',
      channels: 'Canaux directs', networkError: 'Erreur réseau.', cvHint: "",
      types: ['API / application métier', 'Infrastructure sécurisée', 'Digitalisation', 'Autre'],
    },
    eli: { greet: "Bonjour, je suis ELI, l'assistant d'Elicha. Que voulez-vous savoir ?", q1: 'Que sais-tu faire ?', q2: 'Parle-moi de tes projets', q3: 'Comment te contacter ?', placeholder: 'Posez une question…' },
    palette: { goto: 'Aller à : ', theme: 'Changer de thème', chat: 'Ouvrir le chat ELI', cv: 'Télécharger le CV', lang: 'Switch to English' },
    privacyTitle: 'Votre vie privée',
    privacy: 'Ce site mesure son audience sans cookie ; les adresses IP sont hachées.',
  },
};