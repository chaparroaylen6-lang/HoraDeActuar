// src/components/shop/ShopModal.jsx
import {
  PlayerIdentityBadge,
  AvatarWithWardrobe,
} from '../common/PlayerIdentityBadge';
import React, { useState, useEffect } from 'react';
import {
  X,
  Coins,
  ShoppingBag,
  Gift,
  Check,
  Sparkles,
  Trophy,
  Backpack,
} from 'lucide-react';
import {
  RARITIES,
  SHOP_CATEGORIES,
  SHOP_CATALOG,
  MISSIONS_CATALOG,
  getEconomyState,
  canClaimDailyReward,
  claimDailyReward,
  buyShopItem,
  toggleEquipShopItem,
  claimMissionReward,
} from '../../utils/economyStore';
import { PlayerIdentityBadge } from '../common/PlayerIdentityBadge';
import '../../styles/shopAndCosmetics.css';

export function ShopModal({
  isOpen,
  onClose,
  playerName = 'Jugador',
  playerAvatar = null,
  onCosmeticsChanged,
}) {
  const [economy, setEconomy] = useState(() => getEconomyState());
  const [activeTab, setActiveTab] = useState('shop'); // 'shop' | 'missions' | 'inventory'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setEconomy(getEconomyState());
      setFeedbackMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const notifyFeedback = (text) => {
    setFeedbackMsg(text);
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  const handleClaimDaily = () => {
    const res = claimDailyReward();
    if (res.claimed) {
      setEconomy(res.state);
      notifyFeedback(`🎁 ¡Recompensa diaria reclamada! +${res.reward} monedas`);
    }
  };

  const handleBuy = (itemId) => {
    const res = buyShopItem(itemId);
    if (res.ok) {
      setEconomy(res.state);
      onCosmeticsChanged?.(res.state.equipped);
      notifyFeedback(`✨ ¡Compraste y equipaste "${res.item.name}"!`);
    } else {
      notifyFeedback(`⚠️ ${res.error}`);
    }
  };

  const handleEquipToggle = (itemId) => {
    const next = toggleEquipShopItem(itemId);
    setEconomy(next);
    onCosmeticsChanged?.(next.equipped);
  };

  const handleClaimMission = (missionId) => {
    const res = claimMissionReward(missionId);
    if (res.ok) {
      setEconomy(res.state);
      notifyFeedback(`🏆 ¡Misión completada! +${res.reward} monedas`);
    }
  };

  const filteredCatalog = SHOP_CATALOG.filter((item) =>
    selectedCategory === 'all' ? true : item.category === selectedCategory
  );

  const ownedItems = SHOP_CATALOG.filter((item) =>
    economy.inventory.includes(item.id)
  );

  const dailyAvailable = canClaimDailyReward(economy);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090418]/85 p-3 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#FFD166]/45 bg-[#1B103A] text-white shadow-2xl">
        {/* Cabecera colorida estilo La Tiendita */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C1B3F1]/20 bg-gradient-to-r from-[#2D165C] via-[#1B103A] to-[#150C34] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFD166] text-[#150C34] shadow-md">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">La Tiendita</h2>
              <p className="text-xs font-semibold text-[#C1B3F1]">
                ¡Personalizá tu avatar, mascota y brillo de nombre!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Monedero */}
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#FFD166] bg-[#150C34] px-4 py-1.5 shadow-inner">
              <Coins className="h-5 w-5 text-[#FFD166]" />
              <span className="font-mono text-base font-black text-[#FFD166]">
                {economy.coins.toLocaleString('es-AR')}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/20 bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Vista previa en vivo + Recompensa diaria */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C1B3F1]/15 bg-[#150C34]/75 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C1B3F1]">
              Tu estilo actual:
            </span>
            <PlayerIdentityBadge
              name={playerName}
              avatar={playerAvatar}
              equippedIds={economy.equipped}
              size="sm"
            />
          </div>

          <button
            type="button"
            disabled={!dailyAvailable}
            onClick={handleClaimDaily}
            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-black transition-transform ${
              dailyAvailable
                ? 'border-white bg-[#ADF1C6] text-[#150C34] shadow-[0_3px_0_#2F855A] hover:scale-105'
                : 'border-white/15 bg-white/5 text-[#C1B3F1]/60 cursor-not-allowed'
            }`}
          >
            <Gift className="h-4 w-4" />
            <span>
              {dailyAvailable
                ? 'Reclamar regalo diario (+20 🪙)'
                : 'Regalo diario reclamado ✓'}
            </span>
          </button>
        </div>

        {feedbackMsg && (
          <div className="bg-[#ADF1C6]/20 px-5 py-2 text-center text-xs font-black text-[#ADF1C6]">
            {feedbackMsg}
          </div>
        )}

        {/* Navegación principal: Tienda / Misiones / Inventario */}
        <div className="flex flex-wrap gap-2 border-b border-[#C1B3F1]/20 bg-[#150C34]/40 px-5 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              activeTab === 'shop'
                ? 'bg-[#FFD166] text-[#150C34]'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Tienda ({SHOP_CATALOG.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('missions')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              activeTab === 'missions'
                ? 'bg-[#6BBBF6] text-[#150C34]'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>Misiones y Recompensas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              activeTab === 'inventory'
                ? 'bg-[#BC4AC6] text-white'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Backpack className="h-4 w-4" />
            <span>Mi Mochila ({ownedItems.length})</span>
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* ================================================================
              PESTAÑA 1: TIENDA
             ================================================================ */}
          {activeTab === 'shop' && (
            <div className="space-y-4">
              {/* Filtros de categoría */}
              <div className="flex flex-wrap gap-1.5">
                {SHOP_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition-all ${
                      selectedCategory === cat.id
                        ? 'border-white bg-[#6BBBF6] text-[#150C34]'
                        : 'border-white/15 bg-white/5 text-[#C1B3F1] hover:bg-white/10'
                    }`}
                  >
                    {cat.icon} {cat.label}
                  </button>
                ))}
              </div>

              {/* Tarjetas de artículos */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCatalog.map((item) => {
                  const rarity = RARITIES[item.rarity] || RARITIES.common;
                  const isOwned = economy.inventory.includes(item.id);
                  const isEquipped = economy.equipped[item.category] === item.id;
                  const canAfford = economy.coins >= item.price;

                  return (
                    <div
                      key={item.id}
                      style={{ borderColor: rarity.border }}
                      className="flex flex-col justify-between rounded-2xl border-2 bg-[#150C34]/90 p-4 shadow-lg transition-transform hover:-translate-y-0.5"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span
                            style={{
                              background: rarity.bg,
                              color: rarity.color,
                              borderColor: rarity.border,
                            }}
                            className="rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                          >
                            {rarity.label}
                          </span>

                          <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-[#FFD166]">
                            🪙 {item.price}
                          </span>
                        </div>

                        <div className="my-2 flex h-20 items-center justify-center rounded-2xl bg-white/5 text-4xl">
                          {item.previewStyle ? (
                            <span className={`hda-shiny-name text-lg hda-name-${item.previewStyle}`}>
                              {item.icon} {playerName || 'Jugador'}
                            </span>
                          ) : item.category === 'hat' || item.category === 'outfit' ? (
                            <AvatarWithWardrobe
                              name={playerName}
                              avatar={playerAvatar}
                              equippedIds={{
                                ...economy.equipped,
                                [item.category]: item.id,
                              }}
                              size="lg"
                            />
                          ) : (
                            <span
                              className={
                                item.petType
                                  ? `hda-pet-companion hda-pet-${item.petType} !h-12 !w-12 !text-2xl`
                                  : ''
                              }
                            >
                              {item.icon}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-black text-white">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#C1B3F1]/85">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4">
                        {isOwned ? (
                          <button
                            type="button"
                            onClick={() => handleEquipToggle(item.id)}
                            className={`w-full rounded-xl py-2 text-xs font-black ${
                              isEquipped
                                ? 'bg-[#ADF1C6] text-[#150C34]'
                                : 'bg-white/15 text-white hover:bg-white/25'
                            }`}
                          >
                            {isEquipped ? '✓ Equipado' : 'Equipar'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuy(item.id)}
                            className={`w-full rounded-xl py-2 text-xs font-black ${
                              canAfford
                                ? 'bg-[#FFD166] text-[#150C34] shadow-[0_3px_0_#B7791F] hover:brightness-105'
                                : 'bg-white/10 text-white/40 cursor-not-allowed'
                            }`}
                          >
                            {canAfford
                              ? `Comprar (${item.price} 🪙)`
                              : `Faltan ${item.price - economy.coins} 🪙`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================
              PESTAÑA 2: MISIONES Y CÓMO GANAR MONEDAS
             ================================================================ */}
          {activeTab === 'missions' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#6BBBF6]/35 bg-[#6BBBF6]/10 p-4 text-xs text-[#C1B3F1]">
                <strong className="text-white">💡 Ganás monedas jugando:</strong>{' '}
                +30 🪙 por completar una partida, +10 🪙 por cada ronda, +25 🪙
                extra si jugás todas las rondas y +15 🪙 por cada distinción
                especial.
              </div>

              <div className="space-y-2.5">
                {MISSIONS_CATALOG.map((m) => {
                  const currentVal = economy.stats[m.statKey] || 0;
                  const isCompleted = currentVal >= m.target;
                  const isClaimed = economy.claimedMissions.includes(m.id);
                  const pct = Math.min(100, Math.round((currentVal / m.target) * 100));

                  return (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#150C34]/90 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{m.icon}</span>
                        <div>
                          <h4 className="text-sm font-black text-white">
                            {m.title}
                          </h4>
                          <p className="text-xs text-[#C1B3F1]">{m.description}</p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-2 w-32 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full bg-[#ADF1C6]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold text-[#ADF1C6]">
                              {Math.min(currentVal, m.target)}/{m.target}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isClaimed ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#ADF1C6]">
                          <Check className="h-4 w-4" /> Reclamada
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!isCompleted}
                          onClick={() => handleClaimMission(m.id)}
                          className={`rounded-xl px-4 py-2 text-xs font-black ${
                            isCompleted
                              ? 'bg-[#ADF1C6] text-[#150C34] shadow-[0_3px_0_#2F855A]'
                              : 'bg-white/10 text-white/45 cursor-not-allowed'
                          }`}
                        >
                          {isCompleted
                            ? `Reclamar +${m.reward} 🪙`
                            : `Recompensa: ${m.reward} 🪙`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================
              PESTAÑA 3: MI MOCHILA (INVENTARIO)
             ================================================================ */}
          {activeTab === 'inventory' && (
            <div>
              {ownedItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center">
                  <p className="text-sm font-bold text-[#C1B3F1]">
                    Todavía no compraste ningún artículo. ¡Usá tus monedas de
                    bienvenida en la pestaña Tienda!
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {ownedItems.map((item) => {
                    const isEquipped = economy.equipped[item.category] === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 ${
                          isEquipped
                            ? 'border-[#ADF1C6] bg-[#ADF1C6]/15'
                            : 'border-white/15 bg-[#150C34]/85'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{item.icon}</span>
                          <div>
                            <p className="text-xs font-black text-white">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#C1B3F1]">
                              {isEquipped ? 'En uso' : 'Guardado'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEquipToggle(item.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-black ${
                            isEquipped
                              ? 'bg-[#ADF1C6] text-[#150C34]'
                              : 'bg-white/15 text-white'
                          }`}
                        >
                          {isEquipped ? 'Quitar' : 'Equipar'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}