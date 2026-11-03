import { useMiniGameClock } from './useMiniGameClock';
import React, { useEffect, useRef, useState } from 'react';
import { Player } from '../../types/game';

interface SynchroPartyProps {
  players: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

interface QuestionData {
  text: string;
  botChoices: string[];
}

// 60 catégories neutres SANS aucun émoji pour ne pas influencer le choix des joueurs
const QUESTIONS: QuestionData[] = [
  {
    text: "Un animal de la forêt ?",
    botChoices: ["loup", "renard", "cerf", "sanglier", "écureuil", "ours"],
  },
  {
    text: "Un animal polaire ?",
    botChoices: ["ours", "pingouin", "manchot", "phoque", "morse", "renne"],
  },
  {
    text: "Un animal marin géant ?",
    botChoices: ["baleine", "requin", "orque", "dauphin", "calamar"],
  },
  {
    text: "Un animal qui vit dans la savane ?",
    botChoices: ["lion", "girafe", "éléphant", "zèbre", "guépard", "rhinocéros"],
  },
  {
    text: "Un animal de compagnie ?",
    botChoices: ["chien", "chat", "hamster", "lapin", "poisson", "oiseau"],
  },
  {
    text: "Un meuble de la maison ?",
    botChoices: ["table", "chaise", "canapé", "lit", "armoire", "fauteuil"],
  },
  {
    text: "Un objet dans la cuisine ?",
    botChoices: ["poêle", "casserole", "four", "frigo", "micro-ondes", "assiette"],
  },
  {
    text: "Un objet dans la salle de bain ?",
    botChoices: ["brosse", "savon", "serviette", "miroir", "shampoing", "douche"],
  },
  {
    text: "Un objet dans le garage ?",
    botChoices: ["voiture", "vélo", "marteau", "tondeuse", "tournevis", "échelle"],
  },
  {
    text: "Un objet qui sert à couper ?",
    botChoices: ["couteau", "ciseaux", "cutter", "scie", "hache"],
  },
  {
    text: "Un objet qui sert à écrire ?",
    botChoices: ["stylo", "crayon", "feutre", "craie", "pinceau"],
  },
  {
    text: "Un objet que l'on met dans un sac ?",
    botChoices: ["téléphone", "portefeuille", "clefs", "bouteille", "mouchoir"],
  },
  {
    text: "Un fruit rouge ?",
    botChoices: ["fraise", "cerise", "framboise", "tomate", "pomme"],
  },
  {
    text: "Un fruit tropical ?",
    botChoices: ["ananas", "banane", "mangue", "coco", "papaye", "kiwi"],
  },
  {
    text: "Un légume vert ?",
    botChoices: ["salade", "brocoli", "haricot", "courgette", "épinard", "concombre"],
  },
  {
    text: "Une boisson chaude ?",
    botChoices: ["café", "thé", "chocolat", "tisane", "lait"],
  },
  {
    text: "Une boisson fraîche ?",
    botChoices: ["eau", "soda", "coca", "jus", "bière", "sirop"],
  },
  {
    text: "Un plat italien ?",
    botChoices: ["pizza", "pâtes", "lasagne", "risotto", "ravioli"],
  },
  {
    text: "Un dessert au chocolat ?",
    botChoices: ["mousse", "gâteau", "fondant", "brownie", "glace"],
  },
  {
    text: "Un moyen de transport ?",
    botChoices: ["voiture", "vélo", "train", "avion", "bus", "moto"],
  },
  {
    text: "Un véhicule non motorisé ?",
    botChoices: ["vélo", "trottinette", "skateboard", "roller", "barque"],
  },
  {
    text: "Un sport d'équipe avec un ballon ?",
    botChoices: ["football", "basketball", "rugby", "volleyball", "handball"],
  },
  {
    text: "Un sport aquatique ?",
    botChoices: ["natation", "surf", "plongée", "kayak", "waterpolo"],
  },
  {
    text: "Un jeu de société classique ?",
    botChoices: ["monopoly", "échecs", "scrabble", "uno", "dames", "cluedo"],
  },
  {
    text: "Un vêtement d'hiver ?",
    botChoices: ["manteau", "bonnet", "écharpe", "gants", "doudoune", "pull"],
  },
  {
    text: "Un vêtement d'été ?",
    botChoices: ["t-shirt", "short", "maillot", "robe", "débardeur"],
  },
  {
    text: "Un métier dangereux ?",
    botChoices: ["pompier", "policier", "militaire", "pilote", "mineur"],
  },
  {
    text: "Une capitale européenne ?",
    botChoices: ["paris", "londres", "madrid", "rome", "berlin", "bruxelles"],
  },
  {
    text: "Un instrument de musique à cordes ?",
    botChoices: ["guitare", "violon", "piano", "violoncelle", "harpe"],
  },
  {
    text: "Un super-héros célèbre ?",
    botChoices: ["batman", "spiderman", "superman", "ironman", "hulk", "thor"],
  },
  {
    text: "Une couleur primaire ?",
    botChoices: ["bleu", "rouge", "jaune", "vert"],
  },
  {
    text: "Un insecte volant ?",
    botChoices: ["mouche", "abeille", "moustique", "guêpe", "papillon", "bourdon"],
  },
  {
    text: "Un arbre commun en forêt ?",
    botChoices: ["chêne", "sapin", "bouleau", "pin", "hêtre", "platane"],
  },
  {
    text: "Un dessert français traditionnel ?",
    botChoices: ["crêpe", "éclair", "tarte", "millefeuille", "crème", "profiterole"],
  },
  {
    text: "Un légume d'hiver pour une soupe ?",
    botChoices: ["poireau", "carotte", "navet", "chou", "potiron", "pomme de terre"],
  },
  {
    text: "Un agrume ?",
    botChoices: ["orange", "citron", "pamplemousse", "mandarine", "clémentine"],
  },
  {
    text: "Un fromage français réputé ?",
    botChoices: ["camembert", "brie", "comté", "roquefort", "reblochon", "chèvre"],
  },
  {
    text: "Une marque de voiture ?",
    botChoices: ["peugeot", "renault", "citroen", "ferrari", "bmw", "mercedes", "audi"],
  },
  {
    text: "Un prénom masculin très courant ?",
    botChoices: ["thomas", "lucas", "hugo", "léo", "nicolas", "alexandre", "maxime"],
  },
  {
    text: "Un prénom féminin très courant ?",
    botChoices: ["emma", "léa", "chloé", "manon", "camille", "sarah", "marie"],
  },
  {
    text: "Un oiseau nocturne ?",
    botChoices: ["chouette", "hibou", "chauve-souris", "effraie"],
  },
  {
    text: "Une fête célébrée dans l'année ?",
    botChoices: ["noël", "pâques", "halloween", "nouvel an", "carnaval"],
  },
  {
    text: "Une saison de l'année ?",
    botChoices: ["été", "hiver", "printemps", "automne"],
  },
  {
    text: "Un continent du monde ?",
    botChoices: ["europe", "asie", "afrique", "amérique", "océanie"],
  },
  {
    text: "Un pays frontalier de la France ?",
    botChoices: ["espagne", "italie", "allemagne", "belgique", "suisse"],
  },
  {
    text: "Un métal précieux ?",
    botChoices: ["or", "argent", "platine", "bronze", "diamant"],
  },
  {
    text: "Un sport individuel ?",
    botChoices: ["tennis", "athlétisme", "natation", "cyclisme", "boxe", "golf"],
  },
  {
    text: "Un instrument de musique à vent ?",
    botChoices: ["flûte", "trompette", "saxophone", "clarinette", "harmonica"],
  },
  {
    text: "Une pièce de la maison ?",
    botChoices: ["salon", "cuisine", "chambre", "salle de bain", "garage", "toilette"],
  },
  {
    text: "Un réseau social populaire ?",
    botChoices: ["instagram", "tiktok", "facebook", "twitter", "snapchat", "youtube"],
  },
  {
    text: "Un animal de la ferme ?",
    botChoices: ["vache", "cochon", "mouton", "cheval", "poule", "chèvre"],
  },
  {
    text: "Un animal sauvage carnivore ?",
    botChoices: ["loup", "lion", "tigre", "panthère", "léopard", "hyène"],
  },
  {
    text: "Un phénomène météorologique ?",
    botChoices: ["pluie", "neige", "orage", "vent", "tempête", "grêle", "brouillard"],
  },
  {
    text: "Une pierre précieuse ?",
    botChoices: ["diamant", "rubis", "saphir", "émeraude"],
  },
  {
    text: "Un objet qu'on allume ?",
    botChoices: ["lampe", "bougie", "télé", "ordinateur", "feu"],
  },
  {
    text: "Un assaisonnement ou condiment de table ?",
    botChoices: ["sel", "poivre", "moutarde", "ketchup", "mayonnaise", "vinaigre", "huile"],
  },
  {
    text: "Un sport de combat ?",
    botChoices: ["judo", "karaté", "boxe", "taekwondo", "lutte", "escrime"],
  },
  {
    text: "Un monument parisien célèbre ?",
    botChoices: ["tour eiffel", "louvre", "arc de triomphe", "notre dame", "panthéon"],
  },
  {
    text: "Une viennoiserie de boulangerie ?",
    botChoices: ["croissant", "pain au chocolat", "chocolatine", "brioche", "chausson"],
  },
  {
    text: "Un aliment classique du petit-déjeuner ?",
    botChoices: ["pain", "beurre", "confiture", "céréales", "café", "jus", "croissant"],
  },
];

const QUESTION_TIME = 13;
const TOTAL_QUESTIONS = 12; // 12 mots par partie comme demandé

function normalizeWord(word: string): string {
  let cleaned = (word || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();

  // Supprimer les articles de tête en français pour synchroniser (ex: "un chien" -> "chien")
  cleaned = cleaned.replace(/^(un|une|le|la|les|des|du)\s+/i, '');
  cleaned = cleaned.replace(/^[ld]['’]\s*/i, '');
  cleaned = cleaned.replace(/[^a-z0-9]/g, '');
  cleaned = cleaned.replace(/[sx]$/, ''); // retirer le pluriel

  return cleaned;
}

export const SynchroPartyGame: React.FC<SynchroPartyProps> = ({
  players,
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  onFinish,
}) => {
  const clock = useMiniGameClock();
  const [currentQIndex, setCurrentQIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_TIME);
  const [myAnswer, setMyAnswer] = useState<string>('');
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [activeQuestion, setActiveQuestion] = useState<QuestionData>(QUESTIONS[0]);
  const [revealedResult, setRevealedResult] = useState<{
    groups: { word: string; players: string[]; count: number; isMatch: boolean }[];
    earnedPts: number;
  } | null>(null);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);

  const gameRef = useRef<{
    score: number;
    questionIdx: number;
    selectedQuestions: QuestionData[];
    hasReported: boolean;
  }>({
    score: 0,
    questionIdx: 0,
    selectedQuestions: [],
    hasReported: false,
  });

  // Tirage au sort de 12 questions uniques pour la partie
  useEffect(() => {
    const shuffled = [...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, TOTAL_QUESTIONS);
    gameRef.current.selectedQuestions = shuffled;
    setActiveQuestion(shuffled[0]);
    gameRef.current.questionIdx = 0;
    gameRef.current.score = 0;
    gameRef.current.hasReported = false;
  }, [clock]);

  // Déroulement d'un mot
  useEffect(() => {
    if (gameRef.current.selectedQuestions.length === 0) return;

    setTimeLeft(QUESTION_TIME);
    setIsLocked(false);
    setMyAnswer('');
    setRevealedResult(null);

    const timer = clock.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clock.clearInterval(timer);
          handleAutoLock();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clock.clearInterval(timer);
  }, [currentQIndex, clock]);

  const handleAutoLock = () => {
    setIsLocked(true);
    resolveQuestion(myAnswer);
  };

  const handleManualLock = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    setIsLocked(true);
    resolveQuestion(myAnswer);
  };

  const resolveQuestion = (userWord: string) => {
    const q = gameRef.current.selectedQuestions[currentQIndex] || QUESTIONS[0];
    const participantList = players.length > 0 ? players : [
      { id: myPlayerId || 'p1', name: 'Toi', isBot: false },
      { id: 'b1', name: 'Sophie', isBot: true },
      { id: 'b2', name: 'Alex', isBot: true },
      { id: 'b3', name: 'Léa', isBot: true },
    ];

    // Réponses de tous les joueurs (moi + bots)
    const playerAnswers: { playerId: string; name: string; raw: string; norm: string }[] = [];

    participantList.forEach((p) => {
      if (p.id === myPlayerId) {
        const raw = userWord.trim() || '—';
        playerAnswers.push({ playerId: p.id, name: p.name, raw, norm: normalizeWord(raw) });
      } else {
        // Le bot choisit parmi les réponses populaires de la catégorie
        const botWord = q.botChoices[Math.floor(Math.random() * q.botChoices.length)];
        playerAnswers.push({ playerId: p.id, name: p.name, raw: botWord, norm: normalizeWord(botWord) });
      }
    });

    // Regrouper par mot normalisé
    const groupsMap: Record<string, { word: string; players: string[]; count: number }> = {};

    playerAnswers.forEach((pa) => {
      const key = pa.norm || 'vide_' + pa.playerId;
      if (!groupsMap[key]) {
        groupsMap[key] = { word: pa.raw, players: [], count: 0 };
      }
      groupsMap[key].players.push(pa.name);
      groupsMap[key].count += 1;
    });

    const groups = Object.values(groupsMap).map((g) => ({
      ...g,
      isMatch: g.count >= 2,
    })).sort((a, b) => b.count - a.count);

    // Calcul des points pour moi
    const myNorm = normalizeWord(userWord);
    let earned = 0;
    if (myNorm) {
      const matchCount = groupsMap[myNorm]?.count || 1;
      if (matchCount >= 2) {
        earned = (matchCount - 1) * 100;
        if (matchCount === participantList.length) {
          earned += 100; // Perfect Synchro Bonus !
        }
      }
    }

    const newScore = gameRef.current.score + earned;
    gameRef.current.score = newScore;
    setTotalScore(newScore);

    setRevealedResult({
      groups,
      earnedPts: earned,
    });

    // Passer au mot suivant après 2.5s
    clock.setTimeout(() => {
      if (currentQIndex < TOTAL_QUESTIONS - 1) {
        setCurrentQIndex((idx) => {
          const next = idx + 1;
          setActiveQuestion(gameRef.current.selectedQuestions[next]);
          return next;
        });
      } else {
        setIsGameOver(true);
        if (!gameRef.current.hasReported) {
          gameRef.current.hasReported = true;
          clock.setTimeout(() => {
            onFinish(newScore);
          }, 2400);
        }
      }
    }, 2500);
  };

  return (
    <div className="relative w-full h-full select-none overflow-hidden touch-none bg-[#0b1020] flex flex-col items-center justify-between p-4 text-white">
      {/* HUD du haut */}
      <div className="w-full flex justify-between items-center z-10">
        <div className="px-4 py-2 rounded-2xl bg-black/60 border border-white/20 backdrop-blur-md text-xs font-bold text-gray-300">
          Mot {currentQIndex + 1}/{TOTAL_QUESTIONS}
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-500/20 border border-amber-400 text-amber-300 font-black text-sm">
          <span>{totalScore} PTS</span>
        </div>
        <div className="px-4 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-mono font-black text-sm">
          ⏱️ {timeLeft}s
        </div>
      </div>

      {/* Carte de Catégorie (sans aucun émoji pour ne pas biaiser le choix) */}
      <div className="w-full max-w-lg p-6 rounded-3xl bg-gradient-to-br from-indigo-950/80 to-purple-950/80 border border-indigo-500/40 shadow-2xl text-center my-auto">
        <div className="inline-block px-3.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-xs font-black uppercase tracking-widest mb-3">
          MOT {currentQIndex + 1} / {TOTAL_QUESTIONS}
        </div>
        <h2 className="text-2xl md:text-3xl font-black text-white leading-snug">
          {activeQuestion.text}
        </h2>
        <p className="text-xs text-gray-300 mt-2 font-medium">
          Tapez <b>un seul mot</b>. Plus vous êtes nombreux à donner le même mot, plus vous marquez de points !
        </p>

        {/* Formulaire de réponse */}
        {!isLocked && !isTvMode && (
          <form onSubmit={handleManualLock} className="mt-6 flex flex-col gap-3">
            <input
              type="text"
              value={myAnswer}
              onChange={(e) => setMyAnswer(e.target.value.replace(/\s+/g, ' '))}
              placeholder="Tapez votre mot ici..."
              autoFocus
              className="w-full px-5 py-3.5 rounded-2xl bg-black/60 border-2 border-indigo-400/60 focus:border-amber-400 text-center text-xl font-black text-white outline-none tracking-wide"
            />
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black text-base uppercase tracking-wider shadow-lg active:scale-95 transition-all"
            >
              VALIDER MON MOT
            </button>
          </form>
        )}

        {isLocked && !revealedResult && (
          <div className="mt-6 p-4 rounded-2xl bg-black/50 border border-emerald-500/40 text-emerald-400 font-black text-xl animate-pulse">
            ✅ Mot enregistré : « {myAnswer || '—'} »
            <div className="text-xs text-gray-400 font-normal mt-1">
              En attente des autres joueurs...
            </div>
          </div>
        )}
      </div>

      {/* Résultat / Révélation de la synchronisation */}
      {revealedResult && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-30 animate-fade-in">
          <div className="inline-block px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-black uppercase tracking-widest mb-2">
            RÉSULTAT DU MOT {currentQIndex + 1} / {TOTAL_QUESTIONS}
          </div>
          <h3 className="text-2xl md:text-3xl font-black text-white mb-1">
            SYNCHRONISATION !
          </h3>
          <div className="text-2xl font-black text-amber-400 mb-4">
            {revealedResult.earnedPts > 0
              ? `+${revealedResult.earnedPts} PTS GAGNÉS !`
              : 'Aucune correspondance cette manche 😬'}
          </div>

          <div className="w-full max-w-md space-y-2.5">
            {revealedResult.groups.map((g, i) => (
              <div
                key={i}
                className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-bold ${
                  g.isMatch
                    ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-gray-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg uppercase font-black text-white">
                    « {g.word} »
                  </span>
                  <span className="text-xs text-gray-400 font-normal">
                    ({g.players.join(', ')})
                  </span>
                </div>
                <div
                  className={`px-2.5 py-1 rounded-full text-xs font-black ${
                    g.isMatch ? 'bg-emerald-500 text-black' : 'bg-white/20'
                  }`}
                >
                  ×{g.count}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fin de partie après les 12 mots */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md z-40 text-white p-6 animate-fade-in">
          <h2 className="text-3xl md:text-4xl font-black text-amber-400 mb-2">
            PARTIE TERMINÉE !
          </h2>
          <p className="text-2xl font-black text-emerald-400 mb-4">
            Score total : {totalScore} pts
          </p>
          <p className="text-gray-300 text-sm">
            Bravo pour votre télépathie sur les 12 mots !
          </p>
        </div>
      )}
    </div>
  );
};
