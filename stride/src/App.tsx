import { useState, useEffect } from 'react';
import { UserProfile, WorkoutSession, WeightEntry, HydrationLog, CardioHealthEntry, MusculationRecord } from './types';
import DashboardOverview from './components/DashboardOverview';
import WorkoutCalendar from './components/WorkoutCalendar';
import WeightTracker from './components/WeightTracker';
import MetabolismCalculator from './components/MetabolismCalculator';
import CardioTracker from './components/CardioTracker';
import RecordsTracker from './components/RecordsTracker';
import {
  LayoutDashboard,
  Calendar,
  Scale,
  Calculator,
  Heart,
  Settings,
  Menu,
  X,
  User,
  Sparkles,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Seeding Initial Data for dynamic demonstration on first open
const INITIAL_PROFILE: UserProfile = {
  age: 28,
  weight: 76.5,
  height: 178,
  gender: 'homme',
  activityLevel: 'modere',
  goal: 'perte_poids'
};

const INITIAL_SESSIONS: WorkoutSession[] = [
  {
    id: 's1',
    date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0], // 3 jours avant
    type: 'musculation',
    musculationExercises: [
      {
        id: 'e1',
        name: 'Développé Couché (Pectoraux)',
        sets: [
          { reps: 10, weight: 60 },
          { reps: 10, weight: 65 },
          { reps: 8, weight: 70 }
        ]
      },
      {
        id: 'e2',
        name: 'Squat (Cuisses)',
        sets: [
          { reps: 12, weight: 80 },
          { reps: 10, weight: 90 },
          { reps: 10, weight: 90 }
        ]
      }
    ],
    notes: 'Très bonnes sensations sur la force de poussée.'
  },
  {
    id: 's2',
    date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0], // Hier
    type: 'cardio',
    cardioDetail: {
      type: 'Course à pied',
      duration: 35,
      heartRate: 142,
      distance: 5.2,
      calories: 360
    },
    notes: 'Rythme d’endurance stable en forêt.'
  }
];

const INITIAL_WEIGHTS: WeightEntry[] = [
  { id: 'w1', date: new Date(Date.now() - 12 * 86400000).toISOString().split('T')[0], weight: 78.4 },
  { id: 'w2', date: new Date(Date.now() - 9 * 86400000).toISOString().split('T')[0], weight: 77.9 },
  { id: 'w3', date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0], weight: 77.5 },
  { id: 'w4', date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0], weight: 76.8 },
  { id: 'w5', date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0], weight: 76.5 }
];

const INITIAL_CARDIO: CardioHealthEntry[] = [
  { id: 'c1', date: new Date(Date.now() - 12 * 86400000).toISOString().split('T')[0], restingHeartRate: 66, maxHeartRate: 185, notes: 'Fatigue accumulée' },
  { id: 'c2', date: new Date(Date.now() - 9 * 86400000).toISOString().split('T')[0], restingHeartRate: 64, maxHeartRate: 180 },
  { id: 'c3', date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0], restingHeartRate: 62 },
  { id: 'c4', date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0], restingHeartRate: 60, maxHeartRate: 178, notes: 'Bonne récupération' },
  { id: 'c5', date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0], restingHeartRate: 59 }
];

const INITIAL_HYDRATION: HydrationLog[] = [
  { id: 'h1', date: new Date().toISOString().split('T')[0], amountMl: 250, timestamp: '08:15' },
  { id: 'h2', date: new Date().toISOString().split('T')[0], amountMl: 500, timestamp: '11:30' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar' | 'records' | 'weight' | 'health' | 'calculator'>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Charger le profil utilisateur
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('fit_profile');
    return saved ? JSON.parse(saved) : INITIAL_PROFILE;
  });

  // Target Weight
  const [targetWeight, setTargetWeight] = useState<number>(() => {
    const saved = localStorage.getItem('fit_target_weight');
    return saved ? parseFloat(saved) : 70;
  });

  // Entraînements (séance de sport)
  const [sessions, setSessions] = useState<WorkoutSession[]>(() => {
    const saved = localStorage.getItem('fit_sessions');
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  // Poids corporel
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() => {
    const saved = localStorage.getItem('fit_weights');
    return saved ? JSON.parse(saved) : INITIAL_WEIGHTS;
  });

  // Hydratation quotidienne
  const [hydrationLogs, setHydrationLogs] = useState<HydrationLog[]>(() => {
    const saved = localStorage.getItem('fit_hydration');
    return saved ? JSON.parse(saved) : INITIAL_HYDRATION;
  });

  // Données de pulsations et santé cardio
  const [cardioHealthEntries, setCardioHealthEntries] = useState<CardioHealthEntry[]>(() => {
    const saved = localStorage.getItem('fit_cardio');
    return saved ? JSON.parse(saved) : INITIAL_CARDIO;
  });

  // Records de musculation
  const [musculationRecords, setMusculationRecords] = useState<MusculationRecord[]>(() => {
    const saved = localStorage.getItem('fit_musculation_records');
    return saved ? JSON.parse(saved) : [
      { id: 'rec-1', exerciseName: 'Développé Couché', weight: 80, date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0] },
      { id: 'rec-2', exerciseName: 'Squat', weight: 115, date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0] },
      { id: 'rec-3', exerciseName: 'Biceps Curl', weight: 45, date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0] }
    ];
  });

  // Persistance dans localStorage
  useEffect(() => {
    localStorage.setItem('fit_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('fit_target_weight', targetWeight.toString());
  }, [targetWeight]);

  useEffect(() => {
    localStorage.setItem('fit_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('fit_weights', JSON.stringify(weightEntries));
  }, [weightEntries]);

  useEffect(() => {
    localStorage.setItem('fit_hydration', JSON.stringify(hydrationLogs));
  }, [hydrationLogs]);

  useEffect(() => {
    localStorage.setItem('fit_cardio', JSON.stringify(cardioHealthEntries));
  }, [cardioHealthEntries]);

  useEffect(() => {
    localStorage.setItem('fit_musculation_records', JSON.stringify(musculationRecords));
  }, [musculationRecords]);

  // Ajouter / Modifier / Supprimer Entraînement
  const handleAddSession = (session: WorkoutSession) => {
    setSessions((prev) => [session, ...prev]);
  };

  const handleUpdateSession = (updatedSession: WorkoutSession) => {
    setSessions((prev) => prev.map((s) => s.id === updatedSession.id ? updatedSession : s));
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  // Ajouter / Supprimer Records de musculation manuels
  const handleAddMusculationRecord = (record: MusculationRecord) => {
    setMusculationRecords((prev) => [record, ...prev]);
  };

  const handleDeleteMusculationRecord = (id: string) => {
    setMusculationRecords((prev) => prev.filter((r) => r.id !== id));
  };

  // Ajouter / Supprimer Poids
  const handleAddWeight = (weight: number, date: string) => {
    const newEntry: WeightEntry = {
      id: Math.random().toString(36).substring(3, 9),
      date,
      weight
    };

    setWeightEntries((prev) => {
      // Éliminer doublon sur la même date
      const filtered = prev.filter((w) => w.date !== date);
      return [...filtered, newEntry];
    });

    // Optionnel : Mettre à jour le poids actuel du profil si c'est la pesée du jour ou la plus récente
    const latestDate = [...weightEntries, newEntry].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date;
    if (latestDate === date) {
      setProfile((prev) => ({ ...prev, weight }));
    }
  };

  const handleDeleteWeight = (id: string) => {
    setWeightEntries((prev) => prev.filter((w) => w.id !== id));
  };

  // Ajouter / Supprimer Eau Hydratation
  const handleAddHydration = (amountMl: number) => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const newLog: HydrationLog = {
      id: Math.random().toString(36).substring(3, 9),
      date: now.toISOString().split('T')[0],
      amountMl,
      timestamp: formattedTime
    };
    setHydrationLogs((prev) => [...prev, newLog]);
  };

  const handleDeleteHydration = (id: string) => {
    setHydrationLogs((prev) => prev.filter((h) => h.id !== id));
  };

  // Ajouter / Supprimer Cardio Santé
  const handleAddCardioHealth = (restingHeartRate: number, maxHeartRate?: number, notes?: string) => {
    const newEntry: CardioHealthEntry = {
      id: Math.random().toString(36).substring(3, 9),
      date: new Date().toISOString().split('T')[0],
      restingHeartRate,
      maxHeartRate,
      notes
    };
    setCardioHealthEntries((prev) => {
      const filtered = prev.filter((e) => e.date !== newEntry.date);
      return [...filtered, newEntry];
    });
  };

  const handleDeleteCardioHealth = (id: string) => {
    setCardioHealthEntries((prev) => prev.filter((c) => c.id !== id));
  };

  // Définition de l'onglet de navigation
  const sidebarItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'calendar', label: 'Séances (Calendrier)', icon: Calendar },
    { id: 'records', label: 'Records & Trophées', icon: Award },
    { id: 'weight', label: 'Évolution Poids', icon: Scale },
    { id: 'health', label: 'Santé & Hydratation', icon: Heart },
    { id: 'calculator', label: 'Métabolisme & Objectifs', icon: Calculator }
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-700 font-sans flex flex-col md:flex-row" id="app-viewport">
      {/* Sidebar de Gauche (Desktop) */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 hidden md:flex flex-col justify-between p-6 shrink-0" id="desktop-sidebar">
        <div>
          {/* Logo d'application */}
          <div className="flex items-center gap-3 mb-8 cursor-pointer">
            <div className="p-2 bg-emerald-600 rounded-xl text-white">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-white font-extrabold text-sm tracking-wide">FITNESS PLANNER</h1>
              <span className="text-[10px] text-emerald-500 font-semibold tracking-widest uppercase">Santé & Cardio</span>
            </div>
          </div>

          {/* Éléments de menu */}
          <nav className="space-y-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                  id={`nav-item-${item.id}`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Pied de page du menu profile rapide */}
        <div className="pt-6 border-t border-slate-800 flex items-center gap-3">
          <div className="p-2 bg-slate-800 rounded-full text-slate-300">
            <User className="w-4 h-4" />
          </div>
          <div className="truncate">
            <span className="text-xs font-bold text-white block">Athlète Passionné</span>
            <span className="text-[10px] text-slate-400 block">{profile.age} ans • {profile.height} cm</span>
          </div>
        </div>
      </aside>

      {/* Header Mobile */}
      <header className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center border-b border-slate-800" id="mobile-header">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-600 rounded-lg text-white">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-xs font-black tracking-wider uppercase">Fitness Planner</h1>
            <span className="text-[8px] text-emerald-400 block">Calcul & Suivi</span>
          </div>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-200"
          id="toggle-mobile-menu"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Menu Hamburger Mobile déroulant ou drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-slate-900 border-b border-slate-800 text-slate-300 overflow-hidden"
            id="mobile-navigation-dropdown"
          >
            <nav className="p-4 space-y-1">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                      isActive ? 'bg-emerald-600 text-white' : 'hover:bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {item.label}
                  </button>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Zone principale de contenu */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6" id="app-workspace-body">
        {/* Contenu de la barre d'info de la page */}
        <div className="flex md:flex-row flex-col md:items-center justify-between gap-3 pb-4 border-b border-slate-200/50">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight capitalize">
              {sidebarItems.find((t) => t.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Suivi de forme rigoureux pour sculpter votre métabolisme et monitorer votre constance.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-mono font-medium">
              Aujourd'hui : {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}
            </span>
          </div>
        </div>

        {/* Rendu dynamique des panneaux */}
        <div className="min-h-[500px]" id="tab-renderer-workspace">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              sessions={sessions}
              weightEntries={weightEntries}
              hydrationLogs={hydrationLogs}
              profile={profile}
              targetWeight={targetWeight}
              onNavigateToTab={(tab) => setActiveTab(tab)}
              onQuickAddWater={handleAddHydration}
            />
          )}

          {activeTab === 'calendar' && (
            <WorkoutCalendar
              sessions={sessions}
              onAddSession={handleAddSession}
              onDeleteSession={handleDeleteSession}
              onUpdateSession={handleUpdateSession}
            />
          )}

          {activeTab === 'records' && (
            <RecordsTracker
              sessions={sessions}
              musculationRecords={musculationRecords}
              onAddMusculationRecord={handleAddMusculationRecord}
              onDeleteMusculationRecord={handleDeleteMusculationRecord}
            />
          )}

          {activeTab === 'weight' && (
            <WeightTracker
              weightEntries={weightEntries}
              onAddWeight={handleAddWeight}
              onDeleteWeight={handleDeleteWeight}
              heightCm={profile.height}
              targetWeight={targetWeight}
              onSetTargetWeight={setTargetWeight}
            />
          )}

          {activeTab === 'health' && (
            <CardioTracker
              hydrationLogs={hydrationLogs}
              cardioHealthEntries={cardioHealthEntries}
              profile={profile}
              onAddHydration={handleAddHydration}
              onDeleteHydration={handleDeleteHydration}
              onAddCardioHealth={handleAddCardioHealth}
              onDeleteCardioHealth={handleDeleteCardioHealth}
            />
          )}

          {activeTab === 'calculator' && (
            <MetabolismCalculator
              profile={profile}
              onProfileChange={setProfile}
            />
          )}
        </div>
      </main>
    </div>
  );
}
