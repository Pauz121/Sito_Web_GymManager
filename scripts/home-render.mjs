import { desktopFeatures } from '../content/desktop-features.mjs';
import { escapeHtml as e, featureFigure } from './desktop-render.mjs';
import { siteFeatures } from './site-config.mjs';

export const homeDesktopSlugs = ['dashboard','clienti','schede-allenamento','alimentazione','progressi','agenda'];
// Existing real screenshots only. The mobile viewport reveals a focus region;
// the original remains available through the existing image dialog.
function storyVisual(html) {
  return html.replace(/(<img\b[^>]*class="screenshot-image"[^>]*>)/, '<div class="story-screen-focus">$1</div>');
}
export function renderScrollStory({ id, title, description, slides, cta, className = '', accessory = '' }) {
  return '<section class="section scroll-story ' + className + '" id="' + id + '" aria-labelledby="' + id + '-heading" data-scroll-story>' +
    '<div class="story-intro container"><header class="story-heading"><h2 id="' + id + '-heading">' + title + '</h2><p>' + description + '</p></header></div><div class="story-pin container">' +
    accessory + '<div class="story-window"><div class="story-track" data-story-track>' +
    slides.map((slide,index) => '<article class="story-slide" data-story-slide aria-label="' + e(slide.label) + '">' +
      slide.visual + '<div class="story-copy"><h3>' + e(slide.title) + '</h3><p>' + e(slide.description) + '</p></div></article>').join('') +
    '</div></div><div class="story-controls"><span class="story-counter" data-story-counter aria-hidden="true">01 / ' + String(slides.length).padStart(2,'0') +
    '</span><nav class="story-steps" aria-label="Esplora questa storia">' +
    slides.map((slide,index) => '<button type="button" data-story-go="' + index + '" aria-label="Mostra ' + e(slide.label) + '">' + String(index+1).padStart(2,'0') + '</button>').join('') +
    '</nav><a class="text-link" href="' + cta.href + '">' + cta.text + '</a></div></div></section>';
}

const SHOT = { width: 400, height: 866 };
export const allenamiIcon = 'assets/brand/allenami-icon.webp';
export const trainerScreens = [
  { key:'home', label:'Home', alt:'Home reale di Allenami per il Trainer con clienti attivi, appuntamenti di oggi, abbonamenti da rinnovare e pagamenti in ritardo', title:'La giornata, a colpo d’occhio.', text:'Clienti attivi, appuntamenti di oggi, abbonamenti da rinnovare e pagamenti in ritardo: appena apri l’app sai già cosa ti aspetta, prima ancora di entrare in studio.', feature:'Le priorità della giornata in una sola schermata.' },
  { key:'clients', label:'Clienti', alt:'Elenco clienti reale di Allenami con ricerca, filtri Attivi, In pausa e Tutti e lo stato del collegamento dell’app', title:'Ogni cliente, con il suo stato.', text:'Cerca per nome o email, filtra chi è attivo o in pausa e vedi subito chi ha già collegato la propria app e con quale obiettivo.', feature:'Dalla ricerca alla persona in un tocco.' },
  { key:'client-card', label:'Cartella', alt:'Cartella Cliente reale di Allenami con riepilogo, schede, nutrizione, progressi e pulsante per mostrare il codice di collegamento', title:'La cartella del cliente, in tasca.', text:'Riepilogo, schede, nutrizione e progressi della persona. Da qui mostri il codice monouso che collega l’app del cliente al tuo account.', feature:'Colleghi il cliente in pochi secondi, senza passaggi manuali.' },
  { key:'programs', label:'Programmi', alt:'Elenco Programmi reale di Allenami con programmi in corso, modelli e bozze', title:'Programmi, modelli e bozze.', text:'Ritrova i programmi in corso di ogni cliente, i modelli riutilizzabili e le bozze in preparazione, con la stessa logica del gestionale.', feature:'Il lavoro preparato al Desktop, sempre consultabile.' },
  { key:'agenda', label:'Agenda', alt:'Agenda reale di Allenami con lezioni e check dei clienti divisi per giorno', title:'Appuntamenti e check, giorno per giorno.', text:'Lezioni, check e valutazioni divisi per giorno, con cliente, luogo e stato. Segna un appuntamento come svolto direttamente dal telefono.', feature:'L’agenda ti segue tra una sessione e l’altra.' }
];
export const clientScreens = [
  { key:'today', label:'Oggi', alt:'Schermata Oggi reale di Allenami per il Cliente con allenamento del giorno, piano alimentare, peso e prossimo appuntamento', title:'Oggi, tutto quello che serve.', text:'L’allenamento del giorno, il piano alimentare con calorie e macro, l’andamento del peso e il prossimo appuntamento con il Trainer, in una schermata.', feature:'Si apre l’app e si sa cosa fare.' },
  { key:'workout', label:'Scheda', alt:'Scheda del Trainer reale in Allenami con settimana del programma, giornate ed esercizi con serie, ripetizioni, carico e recupero', title:'La scheda del Trainer, settimana per settimana.', text:'Esercizi, serie, ripetizioni, carichi, recuperi e note del Trainer. Durante l’allenamento il cliente registra le serie e il Trainer vede cosa è stato fatto.', feature:'Le progressioni restano chiare, settimana dopo settimana.' },
  { key:'nutrition', label:'Nutrizione', alt:'Piano nutrizionale reale in Allenami con calorie del giorno, macronutrienti e pasti con quantità', title:'La dieta, pasto per pasto.', text:'Calorie e macronutrienti del giorno rispetto all’obiettivo, pasti e quantità. Il cliente può segnare se ha seguito, variato o saltato un pasto.', feature:'Il piano alimentare sempre a portata di mano.' },
  { key:'progress', label:'Progressi', alt:'Schermata Progressi reale in Allenami con grafico del peso e storico delle rilevazioni', title:'I progressi che si vedono.', text:'Peso, circonferenze e massa grassa nel tempo, con il grafico dell’andamento e lo storico di ogni rilevazione.', feature:'Motivazione concreta, rilevazione dopo rilevazione.' },
  { key:'link', label:'Il mio Trainer', alt:'Schermata Oggi reale di Allenami per un Cliente senza Trainer con l’invito a inserire il codice del Trainer', title:'Da solo o con il tuo Trainer.', text:'Allenami funziona anche senza Trainer. Quando il Trainer consegna il codice monouso, il cliente lo inserisce e riceve schede e piani nella stessa app.', feature:'Un codice, un collegamento, nessun inoltro manuale.' }
];
const shot = (prefix,key) => 'assets/screenshots/allenami-' + prefix + '-' + key + '.webp';
export function renderAppShowcase({ id, prefix, titleHtml, intro, benefitsLabel, benefits, screens, appLabel, availability, cta }) {
  const img = (screen, extra) => '<img ' + extra + 'src="' + shot(prefix,screen.key) + '" alt="' + e(screen.alt) + '" width="' + SHOT.width + '" height="' + SHOT.height + '" loading="lazy" decoding="async">';
  const n = screens.length;
  return '<section class="section app-showcase app-showcase--' + prefix + '" id="' + id + '" aria-labelledby="' + id + '-title" data-app-showcase>' +
    '<div class="container"><header class="app-showcase__intro"><span class="app-showcase__badge"><img src="' + allenamiIcon + '" alt="Icona Allenami" width="40" height="40" loading="lazy">Allenami · ' + e(appLabel) + '</span>' +
    '<h2 id="' + id + '-title">' + titleHtml + '</h2><p>' + intro + '</p>' +
    '<ul class="app-showcase__benefits" aria-label="' + e(benefitsLabel) + '">' + benefits.map(item => '<li>' + e(item) + '</li>').join('') + '</ul>' +
    '<p class="app-showcase__hint">Scorri per esplorare l’app, oppure scegli una schermata. Immagini reali, solo dati DEMO.</p></header>' +
    '<div class="app-showcase__layout"><aside class="app-showcase__stage" aria-label="Panoramica per schermate"><figure class="app-showcase__figure">' +
    '<button class="showcase-phone" type="button" data-showcase-phone aria-label="Ingrandisci la schermata attiva" aria-haspopup="dialog">' +
    screens.map((screen,index) => img(screen, 'data-showcase-screen="' + screen.key + '" ' + (index ? 'aria-hidden="true" ' : 'class="is-active" '))).join('') +
    '</button><figcaption><span data-showcase-caption>' + e(screens[0].label) + ' · schermata reale Allenami</span><span class="app-showcase__zoom-hint">Tocca lo schermo per ingrandire</span></figcaption></figure>' +
    '<div class="app-showcase__active-copy" data-showcase-active-copy hidden></div>' +
    '<nav class="app-showcase__nav" aria-label="Scegli una schermata ' + e(appLabel) + '">' +
    screens.map((screen,index) => '<a href="#' + prefix + '-' + screen.key + '" data-showcase-link="' + screen.key + '"' + (index ? '' : ' aria-current="step"') + '>' + e(screen.label) + '</a>').join('') +
    '</nav><p class="app-showcase__media-error" role="status" hidden>Immagine non disponibile. Puoi continuare a leggere la panoramica qui accanto.</p></aside>' +
    '<div class="app-showcase__steps">' + screens.map((screen,index) => '<article class="app-showcase__step" id="' + prefix + '-' + screen.key + '" data-showcase-step="' + screen.key + '" data-showcase-label="' + e(screen.label) + '">' +
      '<div class="app-showcase__step-copy"><span class="app-showcase__index" aria-hidden="true">' + (index+1) + ' / ' + n + '</span><h3>' + e(screen.title) + '</h3><p>' + e(screen.text) + '</p><p class="app-showcase__feature">' + e(screen.feature) + '</p></div>' +
      img(screen, 'class="app-showcase__inline" ') + '</article>').join('') +
    '</div></div><p class="app-showcase__availability">' + availability + '</p><p><a class="button button--secondary" href="' + cta.href + '">' + e(cta.text) + '</a></p></div></section>';
}
export function renderHomeAllenami() {
  return '<section class="section allenami-intro" id="allenami" aria-labelledby="allenami-title"><div class="container allenami-intro__layout">' +
    '<div class="allenami-intro__brand"><img src="' + allenamiIcon + '" alt="Icona dell’app Allenami" width="256" height="256" loading="lazy" decoding="async"><p class="allenami-intro__claim" aria-hidden="true">Allena.<br>Nutri.<br><em>Gestisci.</em></p></div>' +
    '<div class="allenami-intro__copy"><span class="eyebrow">La nuova app per iPhone e Android</span><h2 id="allenami-title">Allenami. Una sola app per Trainer e Clienti.</h2>' +
    '<p>Il gestionale Allenami Desktop resta il centro del tuo lavoro. Allenami lo porta sul telefono: tu ritrovi clienti, programmi e agenda; i tuoi clienti ricevono schede, dieta e progressi. Si accede con le stesse credenziali e ognuno trova la propria area.</p>' +
    '<div class="allenami-intro__roles"><a href="#ios-trainer"><strong>Per il Trainer</strong><span>Clienti, cartelle, programmi, agenda, pagamenti e abbonamenti.</span></a>' +
    '<a href="#ios-client"><strong>Per il Cliente</strong><span>Allenamento del giorno, dieta, progressi, corsa e collegamento al Trainer.</span></a></div></div>' +
    '</div></section>';
}
export function renderHomeTrainer() {
  return renderAppShowcase({ id:'ios-trainer', prefix:'trainer', appLabel:'Trainer', titleHtml:'Allenami per il Trainer.<br>Il tuo lavoro, sempre con te.',
    intro:'Il telefono diventa l’estensione del tuo gestionale. Controlla clienti, appuntamenti, programmi e pagamenti anche fuori studio: meno interruzioni, più contesto, senza dover essere davanti al Desktop.',
    benefitsLabel:'Vantaggi dell’app per il Trainer', benefits:['Clienti a portata di mano','Impegni sotto controllo','Continuità con il Desktop'], screens:trainerScreens,
    availability:'Area Trainer dell’app Allenami: si accede con lo stesso account del gestionale Allenami Desktop. <a class="text-link" href="#ecosistema">Conosci l’ecosistema</a>',
    cta:{ href:'app-trainer/', text:'Approfondisci Allenami per il Trainer' } });
}
export function renderHomeClient() {
  return renderAppShowcase({ id:'ios-client', prefix:'client', appLabel:'Cliente', titleHtml:'Allenami per il Cliente.<br>Il percorso, dalla sua parte.',
    intro:'Tu prepari il lavoro, il cliente lo ritrova nella sua area: l’allenamento del giorno, la dieta, i progressi e gli appuntamenti con te. E può usare Allenami anche da solo, prima di collegarsi a un Trainer.',
    benefitsLabel:'Vantaggi dell’app per il Cliente', benefits:['Allenamento guidato','Dieta pasto per pasto','Progressi visibili'], screens:clientScreens,
    availability:'Area Cliente dell’app Allenami: il collegamento al Trainer avviene con un codice monouso. <a class="text-link" href="#ecosistema">Conosci l’ecosistema</a>',
    cta:{ href:'app-client/', text:'Approfondisci Allenami per il Cliente' } });
}

export function renderHomeEcosystem({ includeClient = siteFeatures.clientMarketing } = {}) {
  const workout = desktopFeatures.find(item=>item.slug==='schede-allenamento');
  const desktop = '<div class="ecosystem-visual ecosystem-visual--desktop">' + storyVisual(featureFigure(workout)) + '</div>';
  const trainer = '<figure class="ecosystem-visual"><div class="ecosystem-phone"><img data-screenshot src="assets/screenshots/allenami-trainer-client-card.webp" alt="Cartella Cliente reale nell’app Allenami per il Trainer" width="400" height="866" loading="lazy" decoding="async"></div><figcaption class="media-caption">Allenami, area Trainer: schermata reale, solo dati DEMO.</figcaption></figure>';
  const client = '<figure class="ecosystem-visual"><div class="ecosystem-phone"><img data-screenshot src="assets/screenshots/allenami-client-workout.webp" alt="Scheda del Trainer ricevuta dal Cliente nell’app Allenami" width="400" height="866" loading="lazy" decoding="async"></div><figcaption class="media-caption">Allenami, area Cliente: schermata reale, solo dati DEMO.</figcaption></figure>';
  const identities = '<div class="ecosystem-connected' + (includeClient ? '' : ' ecosystem-connected--trainer') + '"><div><img src="assets/brand/allenami-icon.webp" alt="Icona Allenami" width="48" height="48" loading="lazy"><strong>Allenami Desktop</strong><span>Prepara e assegna</span></div><div><img src="assets/brand/allenami-icon.webp" alt="Icona Allenami" width="48" height="48" loading="lazy"><strong>Allenami Trainer</strong><span>Consulta in mobilità</span></div>' + (includeClient ? '<div><img src="assets/brand/allenami-icon.webp" alt="Icona Allenami" width="48" height="48" loading="lazy"><strong>Allenami Cliente</strong><span>Segue il proprio piano</span></div>' : '') + '</div>';
  return renderScrollStory({
    id:'ecosistema',className:'ecosystem-story',title:includeClient ? 'Lo stesso programma. Tre modi di usarlo.' : 'Il tuo lavoro, dal Desktop all’iPhone.',
    description:includeClient ? 'Il Desktop è il centro operativo. Con Allenami il Trainer mantiene il contesto in mobilità e il Cliente collegato ritrova ciò che è pubblicato per lui. Accessi e ruoli distinti, non un inoltro manuale da telefono a telefono.' : 'Prepara e organizza il lavoro nel Desktop. Con l’app Allenami ritrovi il contesto dei tuoi clienti anche quando sei fuori studio, con lo stesso account del gestionale.',
    accessory:'<div class="ecosystem-transfer" aria-hidden="true"><div class="ecosystem-transfer__nodes"><span>Desktop</span><span>Allenami Trainer</span>' + (includeClient ? '<span>Allenami Cliente</span>' : '') + '</div><div class="ecosystem-transfer__tile">Scheda assegnata</div></div>',
    slides:[
      {label:'Desktop: prepara e assegna',visual:desktop,title:'Il programma nasce nel Desktop.',description:'Organizza sessioni, esercizi e indicazioni, poi assegna la copia al cliente. Il modello riutilizzabile rimane distinto dal suo piano.'},
      {label:'Trainer: consulta in mobilità',visual:trainer,title:'Il contesto ti segue, anche fuori studio.',description:'L’area Trainer di Allenami permette di consultare la scheda e le indicazioni del cliente senza essere davanti al computer.'},
      ...(includeClient ? [{label:'Cliente: segue il piano pubblicato',visual:client,title:'Al cliente, il piano che gli è dedicato.',description:'L’account collegato accede ai propri contenuti pubblicati e validi per il periodo previsto. Non alle schede degli altri clienti.'}] : []),
      {label:'Ecosistema: strumenti collegati',visual:'<div class="ecosystem-final">'+identities+'<p>' + (includeClient ? 'Desktop e app Allenami: un programma assegnato, accessi distinti.' : 'Desktop e app Trainer, lo stesso account.') + '</p></div>',title:'Il percorso resta uno. Gli strumenti cambiano.',description:includeClient ? 'Il Desktop resta il centro operativo; Allenami accompagna Trainer e Cliente sul telefono. La rappresentazione racconta i ruoli del prodotto, non una sincronizzazione istantanea garantita di ogni dato.' : 'Il Desktop resta il centro operativo; l’app Trainer ne accompagna l’uso in mobilità. La disponibilità dei contenuti dipende dalle funzioni utilizzate: non è una promessa di sincronizzazione istantanea di ogni dato.'}
    ],cta:{href:'desktop/',text:'Scopri il centro operativo'}
  });
}
export function renderHomeDesktopStory() {
  return renderScrollStory({
    id:'desktop', title:'Il tuo lavoro prende forma.', description:'Dalla prima visione della giornata al percorso della persona. Scorri per entrare nel gestionale: schermate reali, con dati inventati.',
    slides:homeDesktopSlugs.map(slug => {
      const feature=desktopFeatures.find(item=>item.slug===slug);
      const ratio=feature.heroImage.width/feature.heroImage.height;
      const visual=storyVisual(featureFigure(feature)).replace('<figure ', '<figure style="--story-aspect: ' + ratio + '" ');
      return { label:feature.title, visual, title:feature.subtitle, description:feature.shortDescription };
    }),
    cta:{href:'desktop/',text:'Approfondisci il Desktop'}
  });
}
