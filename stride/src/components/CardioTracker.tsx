import React, { useState, useMemo } from 'react';
import { HydrationLog, CardioHealthEntry, UserProfile } from '../types';
import {
  Bell,
  Droplet,
  Trash2,
  Clock,
  Plus,
  AlertCircle,
  Sliders,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CardioTrackerProps {
  hydrationLogs: HydrationLog[];
  cardioHealthEntries: CardioHealthEntry[];
  profile: UserProfile;
  onAddHydration: (amountMl: number) => void;
  onDeleteHydration: (id: string) => void;
  onAddCardioHealth: (restingHeartRate: number, maxHeartRate?: number, notes?: string) => void;
  onDeleteCardioHealth: (id: string) => void;
}

export default function CardioTracker({
  hydrationLogs,
  profile,
  onAddHydration,
  onDeleteHydration
}: CardioTrackerProps) {
  // Option pour l'hydratation
  const [hydrationObjective, setHydrationObjective] = useState(2000); // 2L par défaut
  const [customHydrationInput, setCustomHydrationInput] = useState('');

  // Gestion des rappels d'hydratation
  const [reminderInterval, setReminderInterval] = useState<'disabled' | '1h' | '2h' | '3h'>('2h');
  const [showSimulatedReminder, setShowSimulatedReminder] = useState(false);

  // Calculer la recommandation d'eau en fonction du poids et de l'activité du profil utilisateur
  const recommendedWater = useMemo(() => {
    const base = profile.weight * 35;
    let extra = 0;
    if (profile.activityLevel === 'actif') extra = 500;
    else if (profile.activityLevel === 'tres_actif') extra = 1000;
    else if (profile.activityLevel === 'modere') extra = 300;
    return Math.round(base + extra);
  }, [profile]);

  // Filtrer les logs d'hydratation d'aujourd'hui
  const todayStr = new Date().toISOString().split('T')[0];
  const todayHydrationLogs = useMemo(() => {
    return hydrationLogs.filter((l) => l.date === todayStr);
  }, [hydrationLogs, todayStr]);

  const totalHydrationToday = useMemo(() => {
    return todayHydrationLogs.reduce((sum, item) => sum + item.amountMl, 0);
  }, [todayHydrationLogs]);

  const hydrationProgressPercent = Math.min(
    Math.round((totalHydrationToday / hydrationObjective) * 100),
    100
  );

  // Soumettre hydratation libre
  const handleCustomHydrationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseInt(customHydrationInput);
    if (!isNaN(amt) && amt > 0) {
      onAddHydration(amt);
      setCustomHydrationInput('');
    }
  };

  // Jouer un son de goutte d'eau premium synthétique avec le Web Audio API
  const playWaterSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      // Fréquence ascendante rapide pour simuler un "plop" d'eau
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (err) {
      console.warn('Audio non supporté par le navigateur', err);
    }
  };

  const triggerAddHydration = (ml: number) => {
    onAddHydration(ml);
    playWaterSound();
  };

  // Test du rappel d'hydratation
  const simulateReminder = () => {
    playWaterSound();
    setShowSimulatedReminder(true);
  };

  return (
    <div className="space-y-6" id="health-water-cardio-container">
      {/* SECTION HYDRATATION UNIQUE */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        id="hydration-board"
      >
        {/* Visualisation du Verre d'eau de gauche */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-between text-center relative" id="hydration-visual-column">
          <div className="w-full">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wide">État d'aujourd'hui</span>
            <span className="text-3xl font-black text-slate-700 mt-1 block">
              {totalHydrationToday} <span className="text-sm font-normal text-slate-400">/ {hydrationObjective} ml</span>
            </span>
          </div>

          {/* Gobelet SVG d'eau interactif à jauge dynamique */}
          <div className="relative my-8 w-44 h-60 bg-slate-50 border-[6px] border-slate-200 rounded-b-3xl rounded-t-lg overflow-hidden flex flex-col justify-end shadow-inner" id="water-glass-svg">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${hydrationProgressPercent}%` }}
              transition={{ type: 'spring', stiffness: 40 }}
              className="bg-emerald-500/70 border-t-2 border-emerald-400 w-full flex items-center justify-center relative shadow-[inset_0_4px_12px_rgba(255,255,255,0.4)]"
            >
              {/* Bulles */}
              {hydrationProgressPercent > 5 && (
                <div className="absolute inset-0 overflow-hidden opacity-40">
                  <span className="absolute bottom-2 left-6 w-2 h-2 bg-white rounded-full animate-bounce"></span>
                  <span className="absolute bottom-6 left-1/2 w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
                  <span className="absolute bottom-10 right-8 w-2 h-2 bg-white rounded-full animate-bounce"></span>
                </div>
              )}
              {hydrationProgressPercent > 12 && (
                <span className="text-white font-mono text-sm font-bold drop-shadow-md z-10">
                  {hydrationProgressPercent}%
                </span>
              )}
            </motion.div>
          </div>

          {/* Raccourcis d'hydratation */}
          <div className="w-full space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => triggerAddHydration(250)}
                className="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-100 transition active:scale-95 flex flex-col items-center gap-1"
                id="add-glass-btn"
              >
                <span>💧</span>
                <span>+250 ml</span>
                <span className="text-[9px] font-normal text-slate-400">Un Verre</span>
              </button>
              <button
                type="button"
                onClick={() => triggerAddHydration(500)}
                className="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-100 transition active:scale-95 flex flex-col items-center gap-1"
                id="add-bottle-btn"
              >
                <span>🥤</span>
                <span>+500 ml</span>
                <span className="text-[9px] font-normal text-slate-400">Bouteille</span>
              </button>
              <button
                type="button"
                onClick={() => triggerAddHydration(330)}
                className="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-100 transition active:scale-95 flex flex-col items-center gap-1"
              >
                <span>🥛</span>
                <span>+330 ml</span>
                <span className="text-[9px] font-normal text-slate-400">Canette / Verre</span>
              </button>
            </div>

            {/* Formulaire manuel d'hydratation libre */}
            <form onSubmit={handleCustomHydrationSubmit} className="flex gap-2">
              <input
                type="number"
                min="50"
                max="3000"
                placeholder="Autre quantité (ml)"
                value={customHydrationInput}
                onChange={(e) => setCustomHydrationInput(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-900 transition active:scale-95"
                id="add-custom-water-btn"
              >
                Ajouter
              </button>
            </form>
          </div>
        </div>

        {/* Rappels de Boire, Calculateur de recommandation et Historique de droite */}
        <div className="lg:col-span-7 space-y-6">
          {/* Calculateur de Recommandation d'Eau Personnalisée */}
          <div className="bg-gradient-to-br from-blue-500/5 to-emerald-500/5 p-6 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden" id="water-recommendation-card">
            <div className="absolute top-0 right-0 p-8 opacity-5 text-emerald-600 pointer-events-none">
              <Droplet className="w-32 h-32" />
            </div>
            
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-500/10">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Quantité Recommandée d'Eau</h4>
                <p className="text-[11px] text-slate-400">Recommandation personnalisée de Stride</p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <p className="text-slate-600 leading-relaxed font-normal">
                Boire suffisamment prévient les blessures et soutient le métabolisme. 
                Stride recommande de boire <strong>35 ml d'eau par kg de poids corporel</strong>, ajusté selon votre niveau d’activité physique :
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Poids de corps</span>
                  <strong className="text-sm text-slate-700 font-mono">{profile.weight} kg</strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Niveau d'activité</span>
                  <strong className="text-sm text-slate-700 capitalize">
                    {profile.activityLevel === 'sedentaire' && 'Sédentaire 🛋️'}
                    {profile.activityLevel === 'leger' && 'Légère 🚶'}
                    {profile.activityLevel === 'modere' && 'Modérée 🏃'}
                    {profile.activityLevel === 'actif' && 'Active 💪'}
                    {profile.activityLevel === 'tres_actif' && 'Très Active 🔥'}
                  </strong>
                </div>
              </div>

              <div className="p-3 bg-emerald-600/10 border border-emerald-500/20 rounded-xl flex items-center justify-between text-emerald-900 mt-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Recommandation</span>
                  <span className="text-base font-black font-mono text-emerald-700">{recommendedWater} ml <span className="text-xs font-normal">/ jour</span></span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHydrationObjective(recommendedWater);
                    playWaterSound();
                  }}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg shadow-sm transition active:scale-95"
                  id="apply-recommended-water"
                >
                  Définir objectif
                </button>
              </div>
              
              <p className="text-[10px] text-slate-400 italic">
                💡 Vous pouvez appliquer ce conseil pour mettre à jour votre objectif d'hydratation quotidien en un clic.
              </p>
            </div>
          </div>

          {/* Module de Rappels Interactifs d'eau */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="water-reminder-card">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Bell className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 text-base">Rappels de Boire de l'Eau</h4>
                  <p className="text-xs text-slate-400">Configurez vos alertes pour maintenir l'hydratation</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-3">
                <span className="text-xs font-semibold text-slate-600 block">Fréquence du Rappel</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: 'disabled', label: 'Désactivé' },
                    { val: '1h', label: 'Toutes les 1h' },
                    { val: '2h', label: 'Toutes les 2h' },
                    { val: '3h', label: 'Toutes les 3h' },
                  ].map((freq) => (
                    <button
                      key={freq.val}
                      type="button"
                      onClick={() => setReminderInterval(freq.val as any)}
                      className={`py-2 px-3 rounded-xl text-xs font-medium border text-center transition ${
                        reminderInterval === freq.val
                          ? 'border-blue-500 bg-blue-50/50 text-blue-700 font-semibold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                      }`}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">
                  Rappels automatiques basés sur l'intervalle d'activité physique souhaitée.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                    <Sliders className="w-3.5 h-3.5 text-blue-500" /> OPTIONS
                  </span>
                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                    Simulez instantanément une alerte d'hydratation pour tester vos paramètres d'alerte et de sensibilisation sonore.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={simulateReminder}
                  className="mt-4 w-full py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs rounded-xl shadow-sm transition active:scale-95"
                  id="test-reminder-notification"
                >
                  Démarrer un Rappel Test
                </button>
              </div>
            </div>

            {/* Pop-up d'alerte simulation reminder */}
            <AnimatePresence>
              {showSimulatedReminder && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="mt-4 p-4 bg-emerald-600 text-white rounded-xl flex items-center justify-between border-l-4 border-emerald-300 shadow-md"
                  id="mock-reminder-toast"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl animate-bounce">💧</span>
                    <div>
                      <strong className="text-sm block">Alerte d'Hydratation !</strong>
                      <span className="text-xs text-emerald-100 block">C'est le moment idéal pour boire un verre d'eau et restaurer vos forces.</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSimulatedReminder(false)}
                    className="text-xs font-bold bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg animate-pulse"
                  >
                    Compris
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Historique du jour et configuration de l'objectif */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-semibold text-slate-800 text-sm">Prises d'Eau de la Journée</h4>
              {/* Objectif ajustable */}
              <div className="flex items-center gap-2">
                <label htmlFor="target-water-select" className="text-xs text-slate-400">Objectif (ml) :</label>
                <select
                  id="target-water-select"
                  value={hydrationObjective}
                  onChange={(e) => setHydrationObjective(parseInt(e.target.value) || 2000)}
                  className="bg-slate-50 text-xs font-semibold px-2 py-1 rounded border border-slate-200 outline-none"
                >
                  <option value="1500">1500 ml</option>
                  <option value="2000">2000 ml</option>
                  <option value="2500">2500 ml</option>
                  <option value="3000">3000 ml</option>
                  <option value="3500">3500 ml</option>
                </select>
              </div>
            </div>

            {todayHydrationLogs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6 italic bg-slate-50 rounded-xl">
                Aucune consommation d'eau enregistrée pour aujourd'hui.
              </p>
            ) : (
              <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                {[...todayHydrationLogs].reverse().map((log) => (
                  <div key={log.id} className="flex justify-between items-center p-2 px-3 rounded-lg bg-slate-50/70 border border-slate-100 text-xs">
                    <div className="flex items-center gap-2">
                      <Droplet className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="font-semibold text-slate-700">{log.amountMl} ml</span>
                      <span className="text-[10px] text-slate-400">à {log.timestamp}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteHydration(log.id)}
                      className="text-slate-400 hover:text-red-500 p-1 transition"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
