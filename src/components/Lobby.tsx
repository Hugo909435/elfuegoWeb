import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft } from 'lucide-react';
import { FRAGMENTS } from '../game/boardData';
import { CARDS_DATA } from '../game/cardsData';
import { DUEL_MINIGAME_CATALOG, MULTIPLAYER_MINIGAME_CATALOG } from '../game/engine';
import { ROLES_DATA } from '../game/rolesData';
import { MiniGameSession, MiniGameType, Player, Role } from '../types/game';
import { EpicBackground } from './EpicBackground';
import { MiniGameModal } from './minigames/MiniGameModal';
import { NarratorRulesModal } from './NarratorRulesModal';

interface LobbyProps {
  onHostGame: (name: string, avatar: string, color: string, role: Role) => void;
  onJoinGame: (
    roomCode: string,
    name: string,
    avatar: string,
    color: string,
    role: Role
  ) => void;
  onHostTvGame?: () => void;
  onJoinTvGame?: (roomCode: string) => void;
  onStartSolo: (
    name: string,
    avatar: string,
    color: string,
    role: Role,
    botCount: number
  ) => void;
  onBackToHome?: () => void;
  roomCode?: string;
  isHost?: boolean;
  isTvMode?: boolean;
  hasTvConnected?: boolean;
  connectedPlayers?: Player[];
  onStartGame?: () => void;
  onAddBot?: () => void;
}

const AVATARS = ['🦅', '🧙', '🐍', '💃', '🕳️', '⚡', '🪄', '🐂'];
const COLORS = [
  '#C0392B',
  '#4A8B5E',
  '#2E6B9E',
  '#D4AF37',
  '#7D4E8D',
  '#2E8B8B',
  '#B03A5B',
  '#C87A1E',
];

export const Lobby: React.FC<LobbyProps> = ({
  onHostGame,
  onJoinGame,
  onHostTvGame,
  onJoinTvGame,
  onStartSolo,
  onBackToHome,
  roomCode,
  isHost,
  isTvMode,
  hasTvConnected,
  connectedPlayers = [],
  onStartGame,
  onAddBot,
}) => {
  const [name, setName] = useState(
    () => localStorage.getItem('elfuego_name') || 'Aventurier'
  );
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [selectedRole, setSelectedRole] = useState<Role>(ROLES_DATA[0]);
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<
    'main' | 'host' | 'join' | 'joined' | 'tv_menu' | 'tv_joined' | 'rules' | 'training'
  >('main');
  const [trainingCategory, setTrainingCategory] = useState<'duel' | 'multiplayer'>('duel');
  const [trainingSession, setTrainingSession] =
    useState<MiniGameSession | null>(null);
  const [showNarratorRules, setShowNarratorRules] = useState(false);

  const trainingGames = trainingCategory === 'duel'
    ? DUEL_MINIGAME_CATALOG
    : MULTIPLAYER_MINIGAME_CATALOG;

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('join=')) {
      const code = hash.split('join=')[1]?.toUpperCase();
      if (code) {
        setJoinCode(code);
        setMode('join');
      }
    }
  }, []);

  const shareUrl = roomCode
    ? `${window.location.origin}${window.location.pathname}#join=${roomCode}`
    : '';

  const launchTrainingGame = (type: MiniGameType, title: string, desc: string) => {
    const isDuelGame = DUEL_MINIGAME_CATALOG.some((game) => game.type === type);
    setTrainingSession({
      type,
      title,
      description: desc,
      phase: 'briefing',
      startedAt: Date.now(),
      participants: ['training-player', ...(isDuelGame ? ['training-bot'] : [])],
      ready: isDuelGame ? { 'training-bot': true } : {},
      scores: {},
      finished: {},
      isRitualFire: type === 'memory_ritual',
      isDuel: isDuelGame,
      duelChallengerId: isDuelGame ? 'training-player' : undefined,
      duelOpponentId: isDuelGame ? 'training-bot' : undefined,
    });
  };

  return (
    <div className="relative w-full h-dvh flex flex-col items-center justify-start px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto select-none text-white">
      <EpicBackground />

      {/* Bouton retour vers l'écran d'accueil vidéo */}
      {onBackToHome && mode === 'main' && (
        <button
          type="button"
          onClick={onBackToHome}
          className="absolute top-3 left-3.5 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/15 text-white/80 hover:text-white text-xs font-semibold tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Accueil</span>
        </button>
      )}

      {/* En-tête officiel EL FUEGO - MERICO & POCO (home_view.dart) */}
      <div className="text-center mt-1 z-20 shrink-0">
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#1A1A1A]/90 border border-[#FFD700]/70 mb-1 shadow">
          <span>🌿</span>
          <span className="text-[9px] font-black uppercase tracking-widest text-[#FFD700]">
            Thème Nature & Feu • Jeu Mobile
          </span>
          <span>🔥</span>
        </div>
        <h1 className="text-2xl font-black tracking-wider text-[#FFD700] epic-title-shadow">
          🔥 EL FUEGO 🔥
        </h1>
        <p className="text-[11px] font-black tracking-[0.22em] text-white/90 uppercase">
          MERICO & POCO
        </p>
      </div>

      {/* Contenu Central */}
      <div className="w-full max-w-md my-auto py-2.5 z-20">
        {mode === 'main' && (
          <div className="space-y-3.5">
            {/* Carte Profil & Choix des 7 Rôles */}
            <div className="epic-container rounded-3xl p-4 space-y-3.5">
              {/* Pseudo + Couleur */}
              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <label className="text-[11px] text-[#FFD700] uppercase font-black tracking-wider block mb-1">
                    👤 Pseudo du Joueur
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      localStorage.setItem('elfuego_name', e.target.value);
                    }}
                    className="w-full py-2 px-3 bg-[#0A0A0A] border-2 border-[#FFD700]/60 rounded-xl text-white font-bold text-sm focus:border-[#FFD700] outline-none"
                    maxLength={15}
                  />
                </div>

                {/* Couleurs du Pion */}
                <div>
                  <label className="text-[11px] text-[#FFD700] uppercase font-black tracking-wider block mb-1.5">
                    🎨 Couleur du Pion & Avatar
                  </label>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    {COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setColor(col)}
                        className={`w-7 h-7 rounded-full transition-transform ${
                          color === col
                            ? 'ring-3 ring-[#FFD700] scale-115 shadow-lg'
                            : 'opacity-60 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    {AVATARS.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setAvatar(av)}
                        className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all ${
                          avatar === av
                            ? 'border-2 border-[#FFD700] bg-[#3A3A3A] scale-105 shadow'
                            : 'bg-[#1A1A1A] opacity-60 hover:opacity-100'
                        }`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sélection parmi les 7 Rôles officiels */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] text-[#FFD700] uppercase font-black tracking-wider">
                    🎭 Choisissez votre Rôle ({ROLES_DATA.length} Rôles)
                  </label>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFD700]/20 text-[#FFD700] font-bold">
                    {selectedRole.abilityType.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {ROLES_DATA.map((r) => {
                    const isSelected = selectedRole.id === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedRole(r);
                          setAvatar(r.emoji);
                        }}
                        className={`p-2 rounded-xl text-left border-2 transition-all ${
                          isSelected
                            ? 'border-[#FFD700] bg-linear-to-r from-[#5FA573]/30 to-[#D2691E]/30 shadow'
                            : 'border-white/10 bg-[#1A1A1A] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-lg">{r.emoji}</span>
                          <span className="text-xs font-extrabold text-white truncate">
                            {r.name}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#FFD700] font-semibold truncate mt-0.5">
                          {r.icon} {r.abilityName}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Description du rôle sélectionné */}
                <div className="mt-2 p-2.5 rounded-xl bg-black/50 border border-[#FFD700]/40 text-xs">
                  <div className="font-extrabold text-[#FFD700]">
                    {selectedRole.emoji} {selectedRole.name} —{' '}
                    {selectedRole.abilityName}
                  </div>
                  <p className="text-[11px] text-gray-200 mt-0.5 leading-snug">
                    {selectedRole.abilityDescription}
                  </p>
                </div>
              </div>
            </div>

            {/* Boutons Principaux fidèles à HomeView */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMode('host');
                  onHostGame(name, avatar, color, selectedRole);
                }}
                className="w-full py-3.5 rounded-2xl bg-linear-to-r from-[#5FA573] via-[#4A8B5E] to-[#D2691E] border-2 border-[#FFD700] text-white font-black uppercase text-sm tracking-wider shadow-xl active:scale-95 transition-all"
              >
                🎮 CRÉER UNE PARTIE (MULTI-TÉLÉPHONES)
              </button>

              <button
                type="button"
                onClick={() => setMode('join')}
                className="w-full py-3 rounded-2xl bg-linear-to-r from-[#D2691E] to-[#8B4513] border-2 border-[#FFD700] text-white font-black uppercase text-xs tracking-wider shadow-lg active:scale-95 transition-all"
              >
                📱 REJOINDRE UNE PARTIE (CODE SALLE)
              </button>

              <button
                type="button"
                onClick={() => onStartSolo(name, avatar, color, selectedRole, 3)}
                className="w-full py-2.5 rounded-2xl bg-[#2A2A2A] hover:bg-[#3A3A3A] border-2 border-[#FFD700]/70 text-[#FFD700] font-extrabold uppercase text-xs tracking-wider active:scale-95 transition-all"
              >
                🤖 JOUER EN SOLO CONTRE 3 BOTS
              </button>

              <button
                type="button"
                onClick={() => setMode('tv_menu')}
                className="w-full py-2.5 rounded-2xl bg-[#1A242E] hover:bg-[#233240] border-2 border-[#D4AF37] text-white font-extrabold uppercase text-xs tracking-wider flex items-center justify-center gap-2 shadow active:scale-95 transition-all"
              >
                <span>📺</span>
                <span>MODE TÉLÉVISION / GRAND ÉCRAN (OPTIONNEL)</span>
              </button>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNarratorRules(true)}
                  className="py-2.5 rounded-xl bg-[#1A1A1A] border border-[#D4AF37] text-[#D4AF37] font-extrabold text-[11px] uppercase flex flex-col items-center justify-center gap-0.5 active:scale-95 cursor-pointer"
                >
                  <span className="text-base">🎩</span>
                  <span>Règles</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTrainingCategory('duel');
                    setMode('training');
                  }}
                  className="py-2.5 rounded-xl bg-linear-to-r from-[#321316] to-[#1A1614] border-2 border-[#E07A2E] text-[#FFA500] font-black text-[11px] uppercase flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow cursor-pointer"
                >
                  <span className="text-base">⚔️</span>
                  <span>Duels 1v1 ({DUEL_MINIGAME_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTrainingCategory('multiplayer');
                    setMode('training');
                  }}
                  className="py-2.5 rounded-xl bg-[#1A1A1A] border border-[#D2691E] text-[#FFA500] font-extrabold text-[11px] uppercase flex flex-col items-center justify-center gap-0.5 active:scale-95 cursor-pointer"
                >
                  <span className="text-base">🕹️</span>
                  <span>Multi ({MULTIPLAYER_MINIGAME_CATALOG.length})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SALLE D'ATTENTE HÔTE (Joueur ou Télévision) */}
        {mode === 'host' && (
          <div className="epic-container rounded-3xl p-5 space-y-4 text-center">
            <h2 className="text-lg font-black text-[#FFD700] uppercase tracking-wider">
              {isTvMode ? '📺 SALON SUR TÉLÉVISION' : '🔥 SALON MULTIJOUEUR'}
            </h2>

            {roomCode ? (
              <>
                <div className="p-3 bg-black rounded-2xl inline-block border-2 border-[#FFD700] shadow-xl">
                  <QRCodeSVG
                    value={shareUrl}
                    size={145}
                    fgColor="#FFD700"
                    bgColor="#000000"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-gray-300 uppercase font-bold">
                    Code de la Partie à partager :
                  </span>
                  <div className="text-3xl font-black text-[#FFD700] tracking-widest mt-0.5">
                    {roomCode}
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Chaque joueur scanne le QR Code ou entre ce code sur son
                    téléphone
                  </p>
                </div>

                {(isTvMode || hasTvConnected) && (
                  <div className="py-1.5 px-3 rounded-xl bg-[#1A242E] border border-[#D4AF37] text-xs font-extrabold text-[#E5C158] flex items-center justify-center gap-2">
                    <span>📺</span>
                    <span>
                      {isTvMode
                        ? 'Cet écran est configuré en Mode Télévision (Spectateur Géant)'
                        : 'Écran Télévision connecté à la partie !'}
                    </span>
                  </div>
                )}

                {/* Liste des joueurs connectés */}
                <div className="text-left bg-black/50 p-3 rounded-2xl border border-[#FFD700]/40">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-extrabold text-[#FFD700]">
                      Joueurs sur téléphone ({connectedPlayers.length}) :
                    </span>
                    {onAddBot && (
                      <button
                        type="button"
                        onClick={onAddBot}
                        className="text-[11px] bg-[#5FA573] text-black px-2.5 py-1 rounded-lg font-black active:scale-95"
                      >
                        + Ajouter un Bot
                      </button>
                    )}
                  </div>
                  {connectedPlayers.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400 font-semibold">
                      ⏳ En attente des joueurs qui scannent le QR Code avec leur
                      téléphone...
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {connectedPlayers.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-[#2A2A2A] border border-white/10"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-6 h-6 rounded-full flex items-center justify-center text-sm border border-white"
                              style={{ backgroundColor: p.color }}
                            >
                              {p.avatar}
                            </span>
                            <span
                              className="font-extrabold"
                              style={{ color: p.color }}
                            >
                              {p.name}
                            </span>
                            {p.isHost && (
                              <span className="text-[9px] bg-[#FFD700] text-black px-1.5 py-0.5 rounded font-black">
                                HÔTE
                              </span>
                            )}
                            {p.isBot && (
                              <span className="text-[9px] bg-purple-700 text-white px-1.5 py-0.5 rounded font-bold">
                                BOT
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-gray-300 font-semibold">
                            {p.role.emoji} {p.role.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {isHost && onStartGame && (
                  <button
                    type="button"
                    onClick={onStartGame}
                    disabled={connectedPlayers.length < 1}
                    className="w-full py-3.5 rounded-2xl bg-linear-to-r from-[#5FA573] to-[#D2691E] border-2 border-[#FFD700] text-white font-black uppercase text-sm shadow-xl active:scale-95 disabled:opacity-40"
                  >
                    🚀 LANCER LA PARTIE ({connectedPlayers.length} JOUEUR
                    {connectedPlayers.length > 1 ? 'S' : ''})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMode('main')}
                  className="text-xs text-gray-400 hover:text-white font-bold uppercase"
                >
                  ← Retour au menu
                </button>
              </>
            ) : (
              <div className="py-12 flex flex-col items-center">
                <span className="text-4xl animate-spin mb-3">⏳</span>
                <p className="text-xs text-gray-300 font-bold">
                  Création du salon P2P en cours...
                </p>
              </div>
            )}
          </div>
        )}

        {/* 📺 MENU CONFIGURATION ÉCRAN TÉLÉVISION (OPTIONNEL) */}
        {mode === 'tv_menu' && (
          <div className="epic-container rounded-3xl p-5 space-y-4 text-center">
            <div className="text-4xl">📺</div>
            <h2 className="text-lg font-black text-[#D4AF37] uppercase tracking-wider">
              MODE TÉLÉVISION / GRAND ÉCRAN
            </h2>
            <p className="text-xs text-gray-200 leading-relaxed">
              Cet appareil ne sera <b>pas un joueur</b> : il affichera le
              plateau en grand, le classement en direct, les lancers de dés et
              les mini-jeux pendant que chacun joue sur son téléphone !
            </p>

            {/* Option 1 : Créer le salon directement sur la TV */}
            {onHostTvGame && (
              <div className="p-3.5 rounded-2xl bg-black/50 border border-[#D4AF37]/50 space-y-2.5">
                <div className="text-xs font-extrabold text-[#D4AF37]">
                  Option 1 : Ouvrir un nouveau salon sur cette TV
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMode('host');
                    onHostTvGame();
                  }}
                  className="w-full py-3 rounded-xl bg-linear-to-r from-[#4E875F] to-[#B85D19] border-2 border-[#D4AF37] text-white font-black uppercase text-xs shadow-lg active:scale-95"
                >
                  📺 AFFICHER UN QR CODE SUR CETTE TV
                </button>
              </div>
            )}

            {/* Option 2 : Connecter la TV à une partie déjà créée sur un téléphone */}
            {onJoinTvGame && (
              <div className="p-3.5 rounded-2xl bg-black/50 border border-white/15 space-y-2.5">
                <div className="text-xs font-extrabold text-gray-200">
                  Option 2 : Rejoindre une partie déjà créée sur un téléphone
                </div>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="CODE SALLE (EX: A1B2)"
                  className="w-full py-2.5 px-3 bg-black border-2 border-[#D4AF37] rounded-xl text-center text-xl font-black tracking-widest text-[#D4AF37] outline-none"
                  maxLength={6}
                />
                <button
                  type="button"
                  disabled={!joinCode.trim()}
                  onClick={() => {
                    setMode('tv_joined');
                    onJoinTvGame(joinCode);
                  }}
                  className="w-full py-3 rounded-xl bg-[#2B5B84] border-2 border-[#D4AF37] text-white font-black uppercase text-xs shadow-lg active:scale-95 disabled:opacity-40"
                >
                  🔗 CONNECTER LA TV AU SALON {joinCode}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMode('main')}
              className="w-full py-2 text-xs text-gray-400 font-bold uppercase"
            >
              ← Retour au menu joueur
            </button>
          </div>
        )}

        {/* SALLE D'ATTENTE TV CONNECTÉE À UN HÔTE TÉLÉPHONE */}
        {mode === 'tv_joined' && (
          <div className="epic-container rounded-3xl p-6 space-y-4 text-center">
            <div className="text-5xl">📺</div>
            <h2 className="text-xl font-black text-[#D4AF37] uppercase">
              Écran Télévision Connecté — Salle {joinCode}
            </h2>
            <p className="text-xs text-gray-200">
              Le grand écran est prêt ! Dès que l'hôte lance la partie sur son
              téléphone, le plateau géant et les scores s'afficheront ici.
            </p>
            {connectedPlayers.length > 0 && (
              <div className="text-left bg-black/50 p-3.5 rounded-2xl border border-[#D4AF37]/40 space-y-1.5">
                <div className="text-xs font-extrabold text-[#D4AF37] mb-1">
                  Joueurs prêts sur leurs téléphones ({connectedPlayers.length}) :
                </div>
                {connectedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-[#262626]"
                  >
                    <span className="font-bold" style={{ color: p.color }}>
                      {p.avatar} {p.name}
                    </span>
                    <span className="text-gray-300">
                      {p.role.emoji} {p.role.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setMode('main')}
              className="text-xs text-gray-400 font-bold uppercase"
            >
              ← Quitter le mode TV
            </button>
          </div>
        )}

        {/* REJOINDRE UNE PARTIE */}
        {mode === 'join' && (
          <div className="epic-container rounded-3xl p-5 space-y-4">
            <h2 className="text-lg font-black text-[#FFD700] uppercase tracking-wider text-center">
              📱 REJOINDRE UNE PARTIE
            </h2>

            <div>
              <label className="text-xs text-gray-300 uppercase font-extrabold block mb-1.5 text-center">
                Entrez le Code de la Salle (4 caractères)
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="EX: A1B2"
                className="w-full py-3 px-3 bg-black border-2 border-[#FFD700] rounded-2xl text-center text-2xl font-black tracking-widest text-[#FFD700] outline-none"
                maxLength={6}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setMode('joined');
                onJoinGame(joinCode, name, avatar, color, selectedRole);
              }}
              disabled={!joinCode.trim()}
              className="w-full py-3.5 rounded-2xl bg-linear-to-r from-[#5FA573] to-[#D2691E] border-2 border-[#FFD700] text-white font-black uppercase text-sm shadow-xl active:scale-95 disabled:opacity-40"
            >
              🔗 REJOINDRE LE SALON
            </button>

            <button
              type="button"
              onClick={() => setMode('main')}
              className="w-full py-2 text-xs text-gray-400 font-bold uppercase"
            >
              ← Retour au menu
            </button>
          </div>
        )}

        {/* SALLE D'ATTENTE CLIENT CONNECTÉ */}
        {mode === 'joined' && (
          <div className="epic-container rounded-3xl p-5 space-y-4 text-center">
            <div className="text-4xl animate-bounce">✅</div>
            <h2 className="text-lg font-black text-[#FFD700] uppercase">
              Connecté au Salon {joinCode}
            </h2>
            <p className="text-xs text-gray-300">
              En attente du lancement de la partie par l'hôte...
            </p>

            {hasTvConnected && (
              <div className="py-1.5 px-3 rounded-xl bg-[#1A242E] border border-[#D4AF37] text-xs font-extrabold text-[#E5C158] flex items-center justify-center gap-2">
                <span>📺</span>
                <span>Écran Télévision connecté à la partie !</span>
              </div>
            )}

            {connectedPlayers.length > 0 && (
              <div className="text-left bg-black/50 p-3 rounded-2xl border border-[#FFD700]/40 space-y-1.5">
                <div className="text-xs font-extrabold text-[#FFD700] mb-1">
                  Joueurs dans le salon ({connectedPlayers.length}) :
                </div>
                {connectedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-[#2A2A2A]"
                  >
                    <span className="font-bold" style={{ color: p.color }}>
                      {p.avatar} {p.name}
                    </span>
                    <span className="text-gray-300">
                      {p.role.emoji} {p.role.name}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {hasTvConnected && onStartGame && connectedPlayers.length >= 1 && (
              <button
                type="button"
                onClick={onStartGame}
                className="w-full py-3.5 rounded-2xl bg-linear-to-r from-[#5FA573] to-[#D2691E] border-2 border-[#FFD700] text-white font-black uppercase text-sm shadow-xl active:scale-95"
              >
                🚀 LANCER LA PARTIE ({connectedPlayers.length} JOUEUR
                {connectedPlayers.length > 1 ? 'S' : ''})
              </button>
            )}

            <button
              type="button"
              onClick={() => setMode('main')}
              className="text-xs text-gray-400 font-bold uppercase"
            >
              ← Quitter le salon
            </button>
          </div>
        )}

        {/* 📖 ÉCRAN COMPLET DES RÈGLES DU JEU (rules_view.dart) */}
        {mode === 'rules' && (
          <div className="epic-container rounded-3xl p-5 space-y-4 max-h-[78vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#FFD700]/40 pb-3">
              <h2 className="text-lg font-black text-[#FFD700]">
                🪶 RÈGLES — EL FUEGO MEXICO POCO
              </h2>
              <button
                type="button"
                onClick={() => setMode('main')}
                className="px-3 py-1 rounded-xl bg-white/10 text-xs font-bold"
              >
                ✕ Fermer
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-gray-200">
              <div className="p-3 rounded-2xl bg-black/50 border border-[#FFD700]/40">
                <h3 className="font-black text-[#FFD700] text-sm mb-1">
                  🏆 1. Objectif de la Partie
                </h3>
                <p>
                  Parcourez les <b>87 cases</b> du plateau pour collecter les{' '}
                  <b>4 Fragments Élémentaires</b> (au passage ou à l'arrivée) :
                </p>
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  {Object.values(FRAGMENTS).map((f) => (
                    <div
                      key={f.id}
                      className="p-1.5 rounded-lg bg-white/5 border border-white/10 font-bold"
                    >
                      {f.emoji} {f.name} (Case {f.defaultPosition})
                    </div>
                  ))}
                </div>
                <p className="mt-2">
                  Une fois les 4 fragments réunis, rejoignez le{' '}
                  <b>🦬 Sanctuaire des Toros enflammés (case 26)</b> pour
                  gagner ! Attention : arriver en case 25 ou 26 sans les 4
                  fragments vous renvoie immédiatement au Départ (case 0) !
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-black/50 border border-[#5FA573]/50">
                <h3 className="font-black text-[#5FA573] text-sm mb-1">
                  🎲 2. Déplacement & Cases Spéciales
                </h3>
                <ul className="space-y-1 list-disc pl-4">
                  <li>
                    <b>1er Lancer au Départ (Case 0)</b> : Toujours forcé à{' '}
                    <b>3</b> pour atteindre le premier carrefour / mini-jeu.
                  </li>
                  <li>
                    <b>♺ Intersections</b> : Dès que plusieurs chemins s'offrent
                    à vous, le jeu vous demande quelle branche emprunter avec le
                    reste de vos pas.
                  </li>
                  <li>
                    <b>🌀 Portails (Cases 75 ↔ 81)</b> : Relient le continent à
                    l'Île Secrète où repose le Fragment de l'Eau.
                  </li>
                  <li>
                    <b>💰 Boutiques (Cases 29 et 78)</b> : S'ouvrent dès que vous
                    passez dessus pour acheter des cartes avec vos pièces.
                  </li>
                  <li>
                    <b>🎮 Mini-Jeux (Cases 3, 13, 42, 52, 63)</b> : Tous les
                    joueurs s'affrontent sur leurs téléphones (+3 🪙 au 1er, +2
                    🪙 au 2e, +1 🪙 au 3e).
                  </li>
                  <li>
                    <b>💀 Poco del Muerte (Case 67)</b> : Déclenche la roulette
                    du Puits de la Mort et ses 5 cataclysmes globaux !
                  </li>
                  <li>
                    <b>🌋 Rituel du Feu</b> : Apparaît dynamiquement dès qu'un
                    joueur possède 3 fragments. S'y arrêter lance une épreuve de
                    mémoire permettant de gagner directement le 4e fragment (ou
                    d'en perdre un en cas d'échec !).
                  </li>
                </ul>
              </div>

              <div className="p-3 rounded-2xl bg-black/50 border border-[#D2691E]/50">
                <h3 className="font-black text-[#FFA500] text-sm mb-1">
                  🎭 3. Les 7 Rôles & {CARDS_DATA.length} Cartes Magiques
                </h3>
                <p>
                  Chaque joueur incarne un rôle unique doté d'un pouvoir passif
                  ou actif, et peut acheter jusqu'à 14 types de cartes en
                  boutique (<i>Piège Pièce</i>, <i>Dé Maudit</i>,{' '}
                  <i>Dé Bénit</i>, <i>Sprint</i>, <i>Vol de Fragment</i>,{' '}
                  <i>Banquo</i>, <i>Tempête de piège</i>, <i>Tornade de sable</i>
                  , <i>Explosion</i>, <i>Fragment en folie</i>...).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('main')}
              className="w-full py-2.5 rounded-xl bg-[#FFD700] text-black font-black text-xs uppercase"
            >
              Compris, retour au menu
            </button>
          </div>
        )}

        {/* 🕹️ ÉCRAN ENTRAÎNEMENT AUX MINI-JEUX (mini_games_list.dart) */}
        {mode === 'training' && (
          <div className="epic-container rounded-3xl p-5 space-y-3.5 max-h-[78vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#FFD700]/40 pb-3">
              <div>
                <h2 className="text-lg font-black text-[#FFD700] flex items-center gap-2">
                  <span>🕹️ SALLE D'ENTRAÎNEMENT</span>
                </h2>
                <p className="text-xs text-gray-300">
                  Choisissez vos jeux : duels 1v1 ou multijoueurs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMode('main')}
                className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                ✕ Fermer
              </button>
            </div>

            {/* Catégories séparées : duels 1v1 et multijoueurs */}
            <div className="flex gap-1.5 p-1 bg-black/60 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => setTrainingCategory('duel')}
                className={`flex-1 py-2 rounded-xl text-xs font-black uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  trainingCategory === 'duel'
                    ? 'bg-linear-to-r from-[#D9381E] to-[#B85D19] border-2 border-[#FFD700] text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <span>⚔️ Duels 1v1</span>
                <span className="px-1.5 py-0.2 rounded-full bg-[#D4AF37] text-black font-black text-[10px]">
                  {DUEL_MINIGAME_CATALOG.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTrainingCategory('multiplayer')}
                className={`flex-1 py-2 rounded-xl text-xs font-black uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  trainingCategory === 'multiplayer'
                    ? 'bg-[#5FA573] border-2 border-[#FFD700] text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <span>🎲 Multijoueurs</span>
                <span className="px-1.5 py-0.2 rounded-full bg-black/50 text-white font-black text-[10px]">
                  {MULTIPLAYER_MINIGAME_CATALOG.length}
                </span>
              </button>
            </div>

            {/* Liste filtrée des mini-jeux */}
            <div className="grid grid-cols-1 gap-2.5">
              {trainingGames.map((mg) => {
                const isDuel = mg.mode === 'duel';
                return (
                  <div
                    key={mg.type}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      isDuel
                        ? 'bg-linear-to-r from-[#2B1115] to-[#1A1614] border-[#E07A2E]/70 shadow-md'
                        : 'bg-black/55 border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center text-2xl shrink-0 ${
                          isDuel
                            ? 'bg-[#3A181C] border-[#FFD700]'
                            : 'bg-[#2A2A2A] border-[#5FA573]'
                        }`}
                      >
                        {mg.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-sm text-white truncate">
                            {mg.title}
                          </span>
                          {isDuel ? (
                            <span className="px-1.5 py-0.5 rounded bg-linear-to-r from-[#D9381E] to-[#B85D19] border border-[#FFD700] text-[9px] font-black text-white shrink-0">
                              ⚔️ DUEL 1v1
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-[#5FA573]/30 border border-[#5FA573]/50 text-[9px] font-black text-[#5FA573] shrink-0">
                              🎲 PLATEAU
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-300 leading-tight mt-0.5">
                          {mg.description}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchTrainingGame(mg.type, mg.title, mg.description)
                      }
                      className={`px-3.5 py-2 rounded-xl border font-black text-xs shrink-0 active:scale-95 cursor-pointer shadow ${
                        isDuel
                          ? 'bg-linear-to-r from-[#D9381E] to-[#B85D19] border-[#FFD700] text-white'
                          : 'bg-linear-to-r from-[#5FA573] to-[#D2691E] border-[#FFD700] text-white'
                      }`}
                    >
                      {isDuel ? '⚔️ Défier' : 'Jouer'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modale d'entraînement si un mini-jeu est lancé depuis le menu */}
      {trainingSession && (
        <MiniGameModal
          session={trainingSession}
          players={[
            {
              id: 'training-player',
              name: name || 'Vous',
              color: color,
              avatar: avatar,
              isHost: true,
              role: selectedRole,
              coins: 10,
              fragments: 0,
              fragmentIds: [],
              position: 0,
              cards: [],
              hasPlayedTurn: false,
              nextRollBonus: 0,
              rerollDiceActive: false,
              ritualFireUsed: false,
              roleCooldown: 0,
              turnsPlayedCount: 0,
            } as unknown as Player,
            {
              id: 'training-bot',
              name: 'Adversaire IA',
              color: '#D9381E',
              avatar: '🤖',
              isHost: false,
              isBot: true,
              role: ROLES_DATA[0],
              coins: 10,
              fragments: 0,
              fragmentIds: [],
              position: 0,
              cards: [],
              hasPlayedTurn: false,
              nextRollBonus: 0,
              rerollDiceActive: false,
              ritualFireUsed: false,
              roleCooldown: 0,
              turnsPlayedCount: 0,
            } as unknown as Player,
          ]}
          myPlayerId="training-player"
          isHost={true}
          isTraining={true}
          onReadyForMiniGame={() =>
            setTrainingSession((prev) =>
              prev
                ? {
                    ...prev,
                    phase: 'playing',
                    ready: { 'training-player': true, 'training-bot': true },
                    startedAt: Date.now(),
                  }
                : null
            )
          }
          onSubmitScore={() => {}}
          onCloseTraining={() => setTrainingSession(null)}
        />
      )}

      {/* 🎩 Modale Narrateur & Règles BD */}
      <NarratorRulesModal
        isOpen={showNarratorRules}
        onClose={() => setShowNarratorRules(false)}
      />

      {/* Footer */}
      <div className="text-center text-[10px] text-gray-400 font-semibold z-20">
        El Fuego - Merico & Poco • Jeu de Plateau Multi-Téléphones (P2P)
      </div>
    </div>
  );
};
