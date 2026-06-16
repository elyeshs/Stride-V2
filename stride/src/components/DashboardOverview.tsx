import { useMemo } from 'react';
import { WorkoutSession, WeightEntry, HydrationLog, UserProfile } from '../types';
import { calculateMetabolism } from '../utils/metabolism';
import {
  Flame,
  Droplet,
  Dumbbell,
  Target,
  Sparkles,
  ArrowRight,
  ChevronRight,
  TrendingDown,
  Timer,
  Info,
  Apple
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardOverviewProps {
  sessions: WorkoutSession[];
  weightEntries: WeightEntry[];
  hydrationLogs: HydrationLog[];
  profile: UserProfile;
  targetWeight: number;
  onNavigateToTab: (tab: 'calendar' | 'weight' | 'health' | 'calculator') => void;
  onQuickAddWater: (amountMl: number) => void;
}

export default function DashboardOverview({
  sessions,
  weightEntries,
  hydrationLogs,
  profile,
  targetWeight,
  onNavigateToTab,
  onQuickAddWater
}: DashboardOverviewProps) {
  const todayStr = new Date().toISOString().split('T')[0];

  // Calculs hydratation d'aujourd'hui
  const todayWater = useMemo(() => {
    return hydrationLogs
      .filter((l) => l.date === todayStr)
      .reduce((sum, item) => sum + item.amountMl, 0);
  }, [hydrationLogs, todayStr]);

  const waterObjective = 2000; // de base
  const waterPercent = Math.min(Math.round((todayWater / waterObjective) * 100), 100);

  // Séances prévues pour aujourd'hui
  const todaySessions = useMemo(() => {
    return sessions.filter((s) => s.date === todayStr);
  }, [sessions, todayStr]);

  // Dernier poids saisi et evolution
  const latestWeightInfo = useMemo(() => {
    if (weightEntries.length === 0) return { current: 'Non saisi', bmi: '—', diffToGoal: 0 };
    const sorted = [...weightEntries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const current = sorted[sorted.length - 1].weight;
    const heightMeters = profile.height / 100;
    const bmi = (current / (heightMeters * heightMeters)).toFixed(1);
    const diffToGoal = current - targetWeight;
    return { current: `${current} kg`, bmi, diffToGoal };
  }, [weightEntries, profile.height, targetWeight]);

  // Métabolisme de profil
  const metabolism = useMemo(() => {
    return calculateMetabolism(profile);
  }, [profile]);

  // Calcul du déficit/surplus énergétique avec séances d'aujourd'hui
  // Séances cardio brûlent des calories !
  const caloriesBurnedToday = useMemo(() => {
    let burned = 0;
    todaySessions.forEach((s) => {
      if (s.type === 'cardio' && s.cardioDetail) {
        burned += s.cardioDetail.calories;
      } else if (s.type === 'musculation') {
        // Estimation forfaitaire : 45 min musculation moyenne ~250 kcal
        burned += 250;
      }
    });
    return burned;
  }, [todaySessions]);

  const totalAllowedCalories = metabolism.targetCalories + caloriesBurnedToday;

  // Segment de message de motivation adaptatif
  const greetingMessage = useMemo(() => {
    const hours = new Date().getHours();
    let greet = 'Bonjour';
    if (hours >= 18) greet = 'Bonsoir';

    if (todaySessions.length > 0 && todayWater >= 1500) {
      return {
        title: `${greet} ! Vous êtes au top aujourd'hui !`,
        body: "Votre séance est planifiée et votre hydratation est excellente. Continuez sur cette lancée pour concrétiser vos objectifs !",
        vibe: 'bg-emerald-50 text-emerald-800 border-emerald-100'
      };
    }
    if (todaySessions.length > 0) {
      return {
        title: `${greet} ! Votre entraînement est au programme !`,
        body: "Séance planifiée aujourd'hui ! N'oubliez pas de boire régulièrement de l'eau pour hydrater vos tissus musculaires.",
        vibe: 'bg-blue-50 text-blue-800 border-blue-100'
      };
    }
    if (todayWater >= 1000) {
      return {
        title: `${greet} ! Belle discipline d'hydratation !`,
        body: "Vous soignez votre hydratation. Avez-vous pensé à planifier une séance de musculation ou un cardio léger aujourd'hui ?",
        vibe: 'bg-amber-50/70 text-amber-900 border-amber-100'
      };
    }
    return {
      title: `${greet} ! Nouveau jour, nouvelle opportunité !`,
      body: "C'est le moment idéal pour démarrer fort : buvez un grand verre d'eau, calculez votre métabolisme et planifiez vos entraînements.",
      vibe: 'bg-slate-50 text-slate-700 border-slate-100'
    };
  }, [todaySessions, todayWater]);

  return (
    <div className="space-y-6" id="dashboard-overview-container">
      {/* Bannière de Bienvenue */}
      <div className={`p-6 rounded-2xl border transition-all duration-300 ${greetingMessage.vibe} flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}>
        <div className="flex items-start gap-4">
          <div className="p-3 bg-white/80 rounded-xl text-emerald-600 hidden md:block">
            <Sparkles className="w-6 h-6 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
          <div>
            <h2 className="text-lg font-bold">{greetingMessage.title}</h2>
            <p className="text-xs opacity-90 leading-relaxed mt-1 max-w-2xl">{greetingMessage.body}</p>
          </div>
        </div>
        <button
          onClick={() => onNavigateToTab('calendar')}
          className="text-xs font-semibold px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 transition rounded-xl flex items-center gap-1.5 shrink-0 self-end md:self-auto"
        >
          Planifier <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Grille Principale des Indicateurs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" id="stat-widgets-grid">
        {/* Widget 1 : Hydratation */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Hydratation du Jour</span>
              <span className="text-2xl font-black text-slate-700 block mt-1">
                {todayWater} <span className="text-xs font-normal text-slate-400">/ {waterObjective} ml</span>
              </span>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <Droplet className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-4">
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${waterPercent}%` }}></div>
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2">
              <span>{waterPercent}% atteint</span>
              <button
                onClick={() => onQuickAddWater(250)}
                className="text-emerald-600 font-semibold hover:underline"
                id="quick-water-link"
              >
                +250ml Rapide
              </button>
            </div>
          </div>
        </div>

        {/* Widget 2 : Métabolisme / Énergie */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Besoins Caloriques</span>
              <span className="text-2xl font-black text-slate-700 block mt-1">
                {metabolism.targetCalories} <span className="text-xs font-normal text-slate-400">kcal</span>
              </span>
            </div>
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
              <Flame className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-4">
            <span className="text-[10px] text-slate-400 block">Dépense en entraînement : <strong>+{caloriesBurnedToday} kcal</strong></span>
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
              <span>Budget total: {totalAllowedCalories} kcal</span>
              <button
                onClick={() => onNavigateToTab('calculator')}
                className="text-amber-600 font-semibold hover:underline flex items-center"
              >
                Modifier
              </button>
            </div>
          </div>
        </div>

        {/* Widget 3 : Poids & IMC */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Poids Actuel</span>
              <span className="text-2xl font-black text-slate-700 block mt-1">
                {latestWeightInfo.current}
              </span>
            </div>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-4">
            <div className="flex justify-between items-center text-[10px] text-slate-400">
              <span>IMC : <strong>{latestWeightInfo.bmi}</strong></span>
              {typeof latestWeightInfo.diffToGoal === 'number' && latestWeightInfo.diffToGoal !== 0 ? (
                <span>Cible à {latestWeightInfo.diffToGoal > 0 ? `-${latestWeightInfo.diffToGoal.toFixed(1)}kg` : `+${Math.abs(latestWeightInfo.diffToGoal).toFixed(1)}kg`}</span>
              ) : (
                <span>Objectif atteint !</span>
              )}
            </div>
          </div>
        </div>

        {/* Widget 4 : Entraînements aujourd'hui */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Séance du Jour</span>
              <span className="text-xl font-bold text-slate-700 block mt-1">
                {todaySessions.length === 0 ? 'Aucune séance' : `${todaySessions.length} planifiée(s)`}
              </span>
            </div>
            <div className="p-2.5 bg-red-50 text-red-600 rounded-lg">
              <Dumbbell className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center text-[10px] text-slate-400">
            <span>
              {todaySessions.length > 0
                ? `${todaySessions[0].type === 'musculation' ? '🏋️ Musculation' : `🏃 ${todaySessions[0].cardioDetail?.type}`}`
                : 'Repos conseillé'}
            </span>
            <button
              onClick={() => onNavigateToTab('calendar')}
              className="text-red-500 font-semibold hover:underline flex items-center gap-0.5"
            >
              Calendrier <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Grille Secondaire : Nutrition & Séances d'aujourd'hui */}
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
        {/* Objectif Macronutriments de gauche */}
        <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Apple className="w-4 h-4 text-emerald-600" /> Répartition Recommandée
          </h3>

          <div className="space-y-4">
            {/* Protéines */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                <div>
                  <span className="text-xs font-semibold text-slate-700 block">Protéines</span>
                  <span className="text-[10px] text-slate-400 block">Bâtisseur de tissu musculaire</span>
                </div>
              </div>
              <span className="text-sm font-bold text-slate-800">{metabolism.macros.proteins} g</span>
            </div>

            {/* Glucides */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <div>
                  <span className="text-xs font-semibold text-slate-700 block">Glucides</span>
                  <span className="text-[10px] text-slate-400 block">Source d'énergie d'entraînement</span>
                </div>
              </div>
              <span className="text-sm font-bold text-slate-800">{metabolism.macros.carbs} g</span>
            </div>

            {/* Lipides */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                <div>
                  <span className="text-xs font-semibold text-slate-700 block">Lipides saines</span>
                  <span className="text-[10px] text-slate-400 block">Stabilité hormonale</span>
                </div>
              </div>
              <span className="text-sm font-bold text-slate-800">{metabolism.macros.lipids} g</span>
            </div>
          </div>
        </div>

        {/* Détails Séances programmées de droite */}
        <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between" id="today-workouts-summary-sub">
          <div>
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-emerald-600" /> Programme d'Aujourd'hui
            </h3>

            {todaySessions.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Dumbbell className="w-8 h-8 mx-auto text-slate-200 mb-2" />
                <p className="text-xs font-medium">Aucun exercice programmé aujourd'hui.</p>
                <p className="text-[10px] text-slate-400 mt-1">Vous pouvez vous reposer ou planifier une séance.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todaySessions.map((s) => (
                  <div key={s.id} className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{s.type === 'musculation' ? '🏋️' : '🏃'}</span>
                      <div>
                        <span className="font-bold text-slate-700 block">
                          {s.type === 'musculation' ? 'Musculation générale' : s.cardioDetail?.type}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {s.type === 'musculation'
                            ? `${s.musculationExercises?.length || 0} exercices`
                            : `${s.cardioDetail?.duration} min - ${s.cardioDetail?.calories} kcal`}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-50 flex justify-between items-center text-xs">
            <span className="text-slate-400">Restez régulier et discipliné !</span>
            <button
              onClick={() => onNavigateToTab('calendar')}
              className="text-emerald-600 font-bold hover:underline flex items-center gap-0.5"
            >
              Voir le calendrier <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
