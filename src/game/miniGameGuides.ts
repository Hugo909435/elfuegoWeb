import type { MiniGameType } from '../types/game';

interface MiniGameGuide {
  goal: string;
  duration: string;
  steps: [string, string, string];
  example: string;
  warning: string;
  preparation: string;
}

export const MINI_GAME_GUIDES: Record<MiniGameType, MiniGameGuide> = {
  quick_math: {
    goal: 'Marquez le plus de points en répondant aux additions.',
    duration: '10 secondes',
    steps: ['Lisez le calcul au centre de l’écran.', 'Touchez la bonne réponse parmi les quatre boutons.', 'Un nouveau calcul apparaît aussitôt : continuez jusqu’à la fin du chrono.'],
    example: '4 + 5 → touchez 9 → vous gagnez 15 points.',
    warning: 'Une mauvaise réponse ne rapporte rien et passe au calcul suivant.',
    preparation: 'Repérez les quatre réponses. Touchez la bonne dès le GO.',
  },
  perfect_stop: {
    goal: 'Obtenez le plus petit écart total avec les trois temps cibles.',
    duration: '3 manches : 5 s, 10 s, 15 s',
    steps: ['Lisez le temps cible de la manche avant le départ.', 'Au GO, comptez les secondes dans votre tête. Le chrono finit par se cacher.', 'Touchez STOP quand vous pensez avoir atteint la cible. Répétez sur les trois manches.'],
    example: 'Cible 5 s, arrêt à 5,20 s → 0,20 s d’écart. Les trois écarts s’additionnent.',
    warning: 'Trop tôt et trop tard comptent autant. Le chrono se cache à 2,5 s, puis à 5 s sur les manches suivantes.',
    preparation: 'Lisez la cible. Commencez à compter uniquement au signal de départ.',
  },
  memory_ritual: {
    goal: 'Survivez plus longtemps que les autres en mémorisant les éléments.',
    duration: 'Une séquence de plus en plus longue',
    steps: ['Regardez les éléments s’allumer et retenez leur ordre.', 'Attendez votre tour, puis touchez les mêmes éléments dans le même ordre.', 'Chaque nouvelle ronde ajoute un élément : recommencez depuis le début de la séquence.'],
    example: 'Feu → Eau → Terre : touchez Feu, puis Eau, puis Terre.',
    warning: 'La première erreur vous élimine. Regardez toute la séquence avant de répondre.',
    preparation: 'Repérez les quatre éléments. Observez avant de toucher.',
  },
  basket_duel: {
    goal: 'Marquez plus de points que votre adversaire en tirant au panier.',
    duration: '30 secondes',
    steps: ['Posez le doigt sur le ballon et gardez-le appuyé.', 'Tirez vers l’arrière comme une fronde : la trajectoire vous aide à viser le panier.', 'Relâchez pour lancer. Reprenez un ballon et recommencez.'],
    example: 'Un panier direct rapporte 1 point ; un tir longue distance ou avec la planche en rapporte 2.',
    warning: 'Un geste plus long donne plus de puissance. Ajustez votre tir plutôt que de relâcher au hasard.',
    preparation: 'Repérez le ballon et le panier. Au GO, tirez le ballon vers l’arrière.',
  },
  pong_duel: {
    goal: 'Soyez le premier à marquer deux points.',
    duration: 'Premier à 2 points',
    steps: ['Glissez verticalement sur le terrain pour déplacer votre raquette.', 'Placez la raquette devant la balle pour la renvoyer.', 'Envoyez la balle derrière la raquette adverse pour marquer.'],
    example: 'La balle arrive en haut : montez votre raquette pour intercepter sa trajectoire.',
    warning: 'La balle accélère après les renvois. Si elle passe derrière votre raquette, vous perdez un point.',
    preparation: 'Repérez votre raquette. Préparez un mouvement vertical pour renvoyer la balle.',
  },
  penalty_duel: {
    goal: 'Marquez plus de buts que l’adversaire sur trois tirs chacun.',
    duration: '3 tirs chacun, rôles alternés',
    steps: ['Quand vous tirez, posez le doigt sur le terrain, glissez vers la zone du but visée et relâchez.', 'Quand vous gardez les cages, choisissez une zone de plongeon avec les boutons ou en touchant le but.', 'Alternez tir et arrêt jusqu’à la fin de la séance.'],
    example: 'Visez un coin du but pour éviter le gardien ; au tour suivant, anticipez le coin choisi par le tireur.',
    warning: 'Le rôle affiché change à chaque tir. Vérifiez si vous devez tirer ou plonger.',
    preparation: 'Repérez le ballon et les coins du but. Vous commencez par tirer.',
  },
  snake_royale: {
    goal: 'Le dernier serpent vivant gagne la 1re place 👑. La 2e place revient à celui qui a le plus de pommes 🍎 (et non au dernier mort !)',
    duration: 'Jusqu’au dernier survivant',
    steps: [
      'Dirigez votre serpent avec les boutons fléchés, le clavier ou ZQSD.',
      'Mangez un maximum de pommes : la 2e place se gagne au nombre de pommes ramassées, pas à la survie !',
      'Contournez les autres serpents et évitez les murs pour ne pas vous faire éliminer.',
    ],
    example: 'Même si vous êtes éliminé en premier, avec 8 pommes vous battez un serpent mort après vous qui n’en a que 3 !',
    warning: 'Attention : Seule la 1re place est réservée au dernier survivant. La 2e place se joue strictement au nombre de pommes !',
    preparation: 'Repérez votre serpent et sa direction. Préparez votre premier virage.',
  },
  impulse_tag: {
    goal: 'Défendez votre but et restez le dernier joueur en vie.',
    duration: '2 buts encaissés = élimination',
    steps: ['Repérez votre gardien et le but qu’il protège.', 'Glissez le doigt sur le terrain ou utilisez les flèches / ZQSD pour déplacer le gardien.', 'Interceptez les balles et renvoyez-les vers les autres buts.'],
    example: 'Après un but encaissé, il vous reste une vie. Protégez d’abord votre cage.',
    warning: 'Plusieurs balles circulent en même temps. Surveillez celles qui se rapprochent de votre but.',
    preparation: 'Repérez votre gardien et votre cage. Placez le doigt pour suivre les balles.',
  },
  push_battle: {
    goal: 'Poussez les autres hors du ring et soyez le dernier survivant.',
    duration: '3 vies, un ring qui rétrécit',
    steps: ['Sans toucher, votre sumo tourne sur lui-même : attendez qu’il regarde dans la bonne direction.', 'Maintenez l’appui pour foncer tout droit et pousser un adversaire.', 'Relâchez pour tourner à nouveau. Une charge prolongée vous enflamme et pousse plus fort.'],
    example: 'Attendez d’être orienté vers un rival, maintenez pour charger, puis relâchez avant le bord.',
    warning: 'Chaque chute coûte une vie. Le ring rétrécit : revenez vers le centre.',
    preparation: 'Repérez votre sumo et le bord du ring. Maintenez pour avancer, relâchez pour tourner.',
  },
  tank_battle: {
    goal: 'Détruisez les autres chars et restez le dernier en vie.',
    duration: '3 vies et une zone qui se referme',
    steps: ['Votre char tourne tout seul. Attendez qu’il vise dans la bonne direction.', 'Faites un appui court pour tirer ; chaque tir inverse le sens de rotation.', 'Maintenez l’appui pour avancer et vous replacer dans la zone sûre.'],
    example: 'Un adversaire est dans l’axe : touchez brièvement pour tirer, puis maintenez pour vous déplacer.',
    warning: 'Les obus ricochent. Évitez aussi la zone rouge, qui peut vous détruire.',
    preparation: 'Repérez votre char. Appui court pour tirer, appui maintenu pour avancer.',
  },
  road_drift_duel: {
    goal: 'Terminez les deux tours de circuit avant vos adversaires.',
    duration: '2 tours',
    steps: ['Circuit sélectionné aléatoirement sur le plateau (choix libre en entraînement).', 'La voiture accélère automatiquement. Braquez avec le volant, les zones gauche / droite ou les touches A / D / Flèches.', 'Anticipez les virages et corrigez la trajectoire pour rester sur la piste.'],
    example: 'Un virage arrive à gauche : braquez avant le virage, puis redressez progressivement.',
    warning: 'Sortir de la route et heurter les obstacles vous ralentit.',
    preparation: 'Repérez votre voiture et le premier virage. La voiture accélère toute seule.',
  },
  sprint: {
    goal: 'Franchissez la ligne des 300 mètres en premier.',
    duration: '300 mètres',
    steps: ['Repérez les deux boutons GAUCHE et DROITE, ou utilisez les flèches du clavier.', 'Attendez le signal, puis commencez par le pied GAUCHE.', 'Alternez GAUCHE, DROITE, GAUCHE, DROITE aussi vite que possible jusqu’à l’arrivée.'],
    example: 'Gauche → droite → gauche → droite : chaque appui correct vous fait accélérer.',
    warning: 'Deux appuis sur le même pied vous font trébucher et ralentir.',
    preparation: 'Préparez un doigt de chaque côté. Commencez par GAUCHE au signal.',
  },
  colorhunt: {
    goal: 'Retrouvez la couleur demandée et prenez-la en photo avec votre caméra !',
    duration: '5 manches de 30 secondes',
    steps: [
      'Découvrez la couleur cible demandée pour la manche.',
      'Cherchez un objet de cette couleur autour de vous (vêtement, livre, meuble...).',
      'Prenez l’objet en photo avec votre appareil photo avant la fin du chrono !',
    ],
    example: 'Cible ROUGE : cadrez un objet bien rouge (tasse, livre...) et prenez la photo.',
    warning: 'La couleur au centre de votre photo est analysée. Visez bien l’objet !',
    preparation: 'Préparez votre appareil photo et repérez les couleurs autour de vous.',
  },
  synchro: {
    goal: 'Écrivez les mêmes mots que les autres pour marquer des points.',
    duration: '12 questions, 13 secondes par réponse',
    steps: ['Lisez la question affichée.', 'Écrivez un seul mot au singulier, en pensant à la réponse la plus évidente pour le groupe.', 'Validez avant la fin du chrono, puis découvrez les réponses communes.'],
    example: '« Un fruit ? » → vous et deux autres joueurs écrivez « pomme » : vous gagnez 200 points.',
    warning: 'Chaque autre joueur qui trouve le même mot rapporte 100 points. Tous d’accord : 100 points de bonus.',
    preparation: 'Repérez le champ de réponse. Au GO, écrivez un seul mot puis validez.',
  },
};
