import React, { useState } from 'react';
import { FRAGMENTS } from '../game/boardData';
import { BanquoSession, Player } from '../types/game';

interface BanquoModalProps {
  session: BanquoSession;
  myPlayerId: string;
  players: Player[];
  onRollBanquo: (diceValue: number) => void;
}

export const BanquoModal: React.FC<BanquoModalProps> = ({
  session,
  myPlayerId,
  players,
  onRollBanquo,
}) => {
  const [isRolling, setIsRolling] = useState(false);
  const [displayRoll, setDisplayRoll] = useState(6);

  const mustIRoll = session.pendingPlayerIds.includes(myPlayerId);
  const myResult = session.results[myPlayerId];

  const handleRoll = () => {
    if (!mustIRoll || isRolling) return;
    setIsRolling(true);
    let ticks = 0;
    const timer = setInterval(() => {
      setDisplayRoll(Math.floor(Math.random() * 6) + 1);
      ticks++;
      if (ticks >= 12) {
        clearInterval(timer);
        const finalVal = Math.floor(Math.random() * 6) + 1;
        setDisplayRoll(finalVal);
        setIsRolling(false);
        onRollBanquo(finalVal);
      }
    }, 65);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm epic-container rounded-3xl p-6 text-center text-white">
        <div className="text-5xl mb-2">🎲💰</div>
        <h3 className="text-2xl font-black text-[#FFD700]">BANQUO !</h3>
        <p className="text-xs text-gray-300 mt-1 mb-5">
          <b>{session.collectorName}</b> a joué la carte Banquo ! Chaque
          adversaire doit lancer le dé et lui céder autant de pièces que son
          résultat.
        </p>

        {mustIRoll ? (
          <div className="space-y-4">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-[#1A1A1A] border-2 border-[#FFD700] flex items-center justify-center text-4xl font-black text-[#FFD700] shadow-inner">
              {isRolling ? displayRoll : '🎲'}
            </div>
            <button
              type="button"
              disabled={isRolling}
              onClick={handleRoll}
              className="w-full py-3 rounded-xl bg-linear-to-r from-[#D2691E] to-[#FF8C00] border-2 border-[#FFD700] text-white font-black text-base shadow-lg active:scale-95"
            >
              {isRolling ? 'Lancer en cours...' : '🎲 LANCER LE DÉ BANQUO'}
            </button>
          </div>
        ) : myResult ? (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/50 text-sm mb-3">
            Vous avez fait <b>{myResult.dice}</b> et donné{' '}
            <b>{myResult.stolen} 🪙</b> à {session.collectorName}.
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-green-950/60 border border-green-500/50 text-sm mb-3">
            Vos adversaires lancent leurs dés pour vous payer !
          </div>
        )}

        {/* État des autres joueurs */}
        <div className="mt-4 pt-3 border-t border-white/15 text-left space-y-1.5 text-xs">
          {players
            .filter((p) => p.id !== session.collectorPlayerId)
            .map((p) => {
              const res = session.results[p.id];
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-1 px-2 rounded bg-black/40"
                >
                  <span className="font-bold" style={{ color: p.color }}>
                    {p.avatar} {p.name}
                  </span>
                  {res ? (
                    <span className="text-[#FFD700] font-bold">
                      🎲 {res.dice} (-{res.stolen} 🪙)
                    </span>
                  ) : (
                    <span className="text-gray-400 animate-pulse">
                      ⏳ En attente...
                    </span>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

interface RoleAbilityModalProps {
  player: Player;
  players: Player[];
  isMyTurn: boolean;
  onUseAbility: (options?: {
    targetPlayerId?: string;
    myFragmentId?: number;
    targetFragmentId?: number;
  }) => void;
  onClose: () => void;
}

export const RoleAbilityModal: React.FC<RoleAbilityModalProps> = ({
  player,
  players,
  isMyTurn,
  onUseAbility,
  onClose,
}) => {
  const role = player.role;
  const otherPlayers = players.filter((p) => p.id !== player.id);

  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    otherPlayers[0]?.id || ''
  );
  const [selectedMyFrag, setSelectedMyFrag] = useState<number>(
    player.fragmentIds[0] || 1
  );

  const targetPlayer = otherPlayers.find((p) => p.id === selectedTargetId);
  const [selectedTargetFrag, setSelectedTargetFrag] = useState<number>(
    targetPlayer?.fragmentIds[0] || 1
  );

  const needsTarget =
    role.abilityEffect === 'exchange_fragment' ||
    role.abilityEffect === 'block_fragment' ||
    role.abilityEffect === 'swap_position_boost';

  const canActivate =
    isMyTurn &&
    !role.isPassive &&
    player.roleCooldown === 0 &&
    (role.maxUses === undefined || (player.roleUsesLeft ?? 0) > 0) &&
    (role.abilityEffect !== 'exchange_fragment' ||
      (player.fragmentIds.length > 0 &&
        (targetPlayer?.fragmentIds.length ?? 0) > 0));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md epic-container rounded-3xl p-6 text-white relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center font-bold"
        >
          ✕
        </button>

        {/* En-tête du Rôle */}
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-[#5FA573] to-[#D2691E] border-2 border-[#FFD700] flex items-center justify-center text-4xl shadow-lg">
            {role.emoji}
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#FFD700]">
              Rôle ({role.abilityType.toUpperCase()})
            </div>
            <h3 className="text-xl font-black">{role.name}</h3>
            <p className="text-xs text-gray-300 mt-0.5">{role.description}</p>
          </div>
        </div>

        {/* Détails de la Compétence */}
        <div className="p-4 rounded-2xl bg-black/50 border border-[#FFD700]/40 mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="font-extrabold text-[#FFD700] text-sm">
              {role.icon} {role.abilityName}
            </span>
            {role.maxUses !== undefined && (
              <span className="px-2 py-0.5 rounded-full bg-[#FFD700]/20 text-[#FFD700] text-xs font-bold">
                Utilisations : {player.roleUsesLeft ?? 0} / {role.maxUses}
              </span>
            )}
            {role.cooldownTurns !== undefined && !role.isPassive && (
              <span className="px-2 py-0.5 rounded-full bg-purple-900/60 text-purple-200 text-xs font-bold">
                {player.roleCooldown > 0
                  ? `Recharge : ${player.roleCooldown} tour(s)`
                  : `Prêt (CD: ${role.cooldownTurns}t)`}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-200 leading-relaxed">
            {role.abilityDescription}
          </p>
        </div>

        {/* Sélection de cible si compétence active ciblée */}
        {!role.isPassive && needsTarget && otherPlayers.length > 0 && (
          <div className="space-y-3 mb-5">
            <div className="text-xs font-bold text-[#FFD700] uppercase">
              Choisissez un joueur cible :
            </div>
            <div className="grid grid-cols-2 gap-2">
              {otherPlayers.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => {
                    setSelectedTargetId(op.id);
                    if (op.fragmentIds.length > 0) {
                      setSelectedTargetFrag(op.fragmentIds[0]);
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                    selectedTargetId === op.id
                      ? 'bg-[#FFD700]/20 border-[#FFD700]'
                      : 'bg-black/40 border-white/15 opacity-75'
                  }`}
                >
                  <span className="text-xl">{op.avatar}</span>
                  <div className="min-w-0">
                    <div
                      className="text-xs font-extrabold truncate"
                      style={{ color: op.color }}
                    >
                      {op.name}
                    </div>
                    <div className="text-[10px] text-gray-300">
                      📍 Case {op.position} • 💎 {op.fragmentIds.length}/4
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Sélection des fragments à échanger pour le Sorcier des Plumes */}
            {role.abilityEffect === 'exchange_fragment' && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <div className="text-[11px] font-bold text-gray-300 mb-1">
                    Votre fragment à donner :
                  </div>
                  {player.fragmentIds.length === 0 ? (
                    <div className="text-xs text-red-400">Aucun fragment</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {player.fragmentIds.map((fid) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setSelectedMyFrag(fid)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                            selectedMyFrag === fid
                              ? 'bg-[#FFD700] text-black border-white'
                              : 'bg-black/50 text-white border-white/20'
                          }`}
                        >
                          {FRAGMENTS[fid]?.emoji} {FRAGMENTS[fid]?.shortName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-[11px] font-bold text-gray-300 mb-1">
                    Fragment à recevoir :
                  </div>
                  {!targetPlayer || targetPlayer.fragmentIds.length === 0 ? (
                    <div className="text-xs text-red-400">Aucun fragment</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {targetPlayer.fragmentIds.map((fid) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setSelectedTargetFrag(fid)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                            selectedTargetFrag === fid
                              ? 'bg-[#FFD700] text-black border-white'
                              : 'bg-black/50 text-white border-white/20'
                          }`}
                        >
                          {FRAGMENTS[fid]?.emoji} {FRAGMENTS[fid]?.shortName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bouton d'activation */}
        {role.isPassive ? (
          <div className="p-3 rounded-xl bg-[#5FA573]/20 border border-[#5FA573] text-center text-xs font-bold text-[#8BC9A3]">
            ✨ Ce pouvoir est passif et s'applique automatiquement pendant la
            partie.
          </div>
        ) : (
          <button
            type="button"
            disabled={!canActivate}
            onClick={() => {
              onUseAbility({
                targetPlayerId: selectedTargetId,
                myFragmentId: selectedMyFrag,
                targetFragmentId: selectedTargetFrag,
              });
              onClose();
            }}
            className="w-full py-3 rounded-xl bg-linear-to-r from-[#5FA573] to-[#D2691E] border-2 border-[#FFD700] text-white font-black text-sm shadow-lg disabled:opacity-40 active:scale-95"
          >
            {!isMyTurn
              ? '⏳ Attendez votre tour'
              : player.roleCooldown > 0
              ? `⏳ En recharge (${player.roleCooldown}t)`
              : `⚡ ACTIVER ${role.abilityName.toUpperCase()}`}
          </button>
        )}
      </div>
    </div>
  );
};

interface PlayerStatsModalProps {
  players: Player[];
  currentTurnPlayerId: string;
  onClose: () => void;
}

export const PlayerStatsModal: React.FC<PlayerStatsModalProps> = ({
  players,
  currentTurnPlayerId,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md epic-container rounded-3xl p-5 text-white relative max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center font-bold"
        >
          ✕
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <span className="text-2xl">🏆</span>
          <div>
            <h3 className="text-lg font-black text-[#FFD700]">
              Statistiques des Joueurs
            </h3>
            <p className="text-xs text-gray-300">
              Fragments Élémentaires (4 requis pour le Sanctuaire), Pièces &
              Positions
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {players.map((p) => {
            const isTurn = p.id === currentTurnPlayerId;
            return (
              <div
                key={p.id}
                className={`p-3.5 rounded-2xl border-2 transition-all ${
                  isTurn
                    ? 'bg-[#1A2A20] border-[#5FA573]'
                    : 'bg-black/50 border-white/15'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-lg font-bold border-2 border-white"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.avatar}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-extrabold text-sm"
                          style={{ color: p.color }}
                        >
                          {p.name}
                        </span>
                        {isTurn && (
                          <span className="px-1.5 py-0.5 rounded bg-[#5FA573] text-black text-[9px] font-black">
                            TOUR ACTIF
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-300">
                        {p.role.emoji} {p.role.name}
                      </div>
                    </div>
                  </div>

                  <div className="text-right text-xs font-extrabold space-y-0.5">
                    <div className="text-[#FFD700]">🪙 {p.coins} pièces</div>
                    <div className="text-gray-300">
                      📍 Case {p.position} • 🃏 {p.cards.length}
                      {p.lastDiceRoll !== undefined
                        ? ` • 🎲 ${p.lastDiceRoll}`
                        : ''}
                    </div>
                  </div>
                </div>

                {/* Les 4 Emplacements de Fragments Élémentaires (🔥 💦 🌪 🌿) */}
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
                  {[1, 2, 3, 4].map((fid) => {
                    const frag = FRAGMENTS[fid];
                    const owned = p.fragmentIds.includes(fid);
                    return (
                      <div
                        key={fid}
                        className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1 text-xs font-bold ${
                          owned
                            ? 'bg-[#FFD700]/20 border-[#FFD700] text-white shadow'
                            : 'bg-black/40 border-white/10 text-gray-500 opacity-45'
                        }`}
                      >
                        <span>{frag.emoji}</span>
                        <span className="text-[10px]">{frag.shortName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
