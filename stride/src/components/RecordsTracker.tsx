import React, { useState, useMemo } from 'react';
import { MusculationRecord, WorkoutSession } from '../types';
import { Award, Trophy, Dumbbell, Heart, Plus, Trash2, Calendar, TrendingUp, Sparkles, Zap, Navigation, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RecordsTrackerProps {
  sessions: WorkoutSession[];
  musculationRecords: MusculationRecord[];
  onAddMusculationRecord: (record: MusculationRecord) => void;
  onDeleteMusculationRecord: (id: string) => void;
}

export default function RecordsTracker({
  sessions,
  musculationRecords,
  onAddMusculationRecord,
  onDeleteMusculationRecord
}: RecordsTrackerProps) {
  // States pour ajouter un record muscu
  const [exerciseName, setExerciseName] = useState('');
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showAddForm, setShowAddForm] = useState(false);

  // Soumettre un record muscu manuel
  const handleSubmitRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weight);
    if (exerciseName.trim() && !isNaN(w) && w > 0) {
      const newRecord: MusculationRecord = {
        id: Math.random().toString(36).substring(3, 9),
        exerciseName: exerciseName.trim(),
        weight: w,
        date: date || new Date().toISOString().split('T')[0]
      };
      onAddMusculationRecord(newRecord);
      setExerciseName('');
      setWeight('');
      setShowAddForm(false);
    }
  };

  // Calcul automatique des records Cardio depuis les séances
  const autoCardioRecords = useMemo(() => {
    const records: Record<string, { maxDistance?: { value: number; date: string }; maxDuration?: { value: number; date: string } }> = {};

    sessions.forEach((session) => {
      if (session.type === 'cardio' && session.cardioDetail) {
        const detail = session.cardioDetail;
        const type = detail.type; // ex: Course à pied, Vélo, etc.

        if (!records[type]) {
          records[type] = {};
        }

        // Distance max
        if (detail.distance !== undefined && detail.distance > 0) {
          if (!records[type].maxDistance || detail.distance > records[type].maxDistance!.value) {
            records[type].maxDistance = {
              value: detail.distance,
              date: session.date
            };
          }
        }

        // Durée max
        if (detail.duration !== undefined && detail.duration > 0) {
          if (!records[type].maxDuration || detail.duration > records[type].maxDuration!.value) {
            records[type].maxDuration = {
              value: detail.duration,
              date: session.date
            };
          }
        }
      }
    });

    return records;
  }, [sessions]);

  return (
    <div className="space-y-6" id="records-tracker-root">
      {/* En-tête de motivation */}
      <div className="bg-gradient-to-r from-teal-900 to-emerald-800 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden" id="records-hero-header">
        <div className="absolute top-0 right-0 transform translate-x-12 -translate-y-6 opacity-10">
          <Trophy className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500/30 text-emerald-300 text-[10px] font-black tracking-widest uppercase px-2.5 py-1 rounded-full border border-emerald-400/20">
                Performance hall
              </span>
              <Sparkles className="w-4 h-4 text-emerald-300 animate-pulse" />
            </div>
            <h3 className="text-xl md:text-2xl font-black tracking-tight text-white capitalize">
              Vos Records Personnels (PR)
            </h3>
            <p className="text-xs text-emerald-100/80 max-w-xl leading-relaxed">
              Consignez vos records musculaires manuellement (charge maximale relevée) et visualisez vos performances cardio enregistrées automatiquement au fil de vos entraînements réels.
            </p>
          </div>
          <div className="flex gap-3 text-center">
            <div className="bg-white/10 backdrop-blur-sm border border-white/10 p-3 rounded-2xl max-w-[124px]">
              <span className="text-xs text-emerald-200 block">Muscu</span>
              <strong className="text-xl font-black text-white">{musculationRecords.length}</strong>
              <span className="text-[9px] text-emerald-300 block font-semibold">PR saisis</span>
            </div>
            <div className="bg-white/10 backdrop-blur-sm border border-white/10 p-3 rounded-2xl max-w-[124px]">
              <span className="text-xs text-emerald-200 block">Cardio auto</span>
              <strong className="text-xl font-black text-white">{Object.keys(autoCardioRecords).length}</strong>
              <span className="text-[9px] text-emerald-300 block font-semibold">Activités</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="records-main-grid">
        {/* SECTION MUSCULATION (MANUELLE) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="musculation-records-panel">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Force & Musculation</h4>
                <p className="text-[10px] text-slate-400">Records saisis manuellement</p>
              </div>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="py-1 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-all"
              id="toggle-add-record-btn"
            >
              <Plus className="w-3.5 h-3.5" /> PR
            </button>
          </div>

          {/* Formulaire de saisie de Record Muscu */}
          <AnimatePresence>
            {showAddForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleSubmitRecord}
                className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3 overflow-hidden"
                id="add-record-form"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="record-ex-name" className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Exercice / Muscle</label>
                    <input
                      id="record-ex-name"
                      type="text"
                      placeholder="Ex: développé couché, biceps"
                      required
                      value={exerciseName}
                      onChange={(e) => setExerciseName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="record-weight" className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Poids max (kg)</label>
                    <input
                      id="record-weight"
                      type="number"
                      step="0.5"
                      min="1"
                      placeholder="Ex: 85"
                      required
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 items-end">
                  <div>
                    <label htmlFor="record-date" className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date du Record</label>
                    <input
                      id="record-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1.5 border border-slate-200 text-slate-500 hover:bg-white text-xs rounded-xl"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Liste des Records Muscu */}
          {musculationRecords.length === 0 ? (
            <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-100" id="empty-muscu-records">
              <Dumbbell className="w-10 h-10 text-slate-300 mx-auto mb-2 stroke-[1.2]" />
              <p className="text-xs font-semibold text-slate-500">Aucun record de force saisi</p>
              <p className="text-[10px] text-slate-400 max-w-[220px] mx-auto mt-1">
                Utilisez le bouton <strong>+ PR</strong> pour inscrire vos charges maximales sur vos exercices favoris.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1" id="muscu-records-list">
              {musculationRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 bg-red-50/10 hover:bg-red-50/30 border border-red-50 rounded-xl flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-100 text-red-700 rounded-lg">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 text-sm block capitalize">{rec.exerciseName}</span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-300" />
                        Obtenu le {new Date(rec.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-black text-base text-red-600 bg-red-50 px-3 py-1 rounded-xl">
                      {rec.weight} kg
                    </span>
                    <button
                      onClick={() => onDeleteMusculationRecord(rec.id)}
                      className="p-1 text-slate-300 hover:text-red-500 rounded-lg hover:bg-slate-100"
                      title="Supprimer ce record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION CARDIO (AUTOMATIQUE) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="cardio-records-panel">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Endurance & Cardio</h4>
              <p className="text-[10px] text-slate-400">Généré de façon automatique à partir des séances</p>
            </div>
          </div>

          {Object.keys(autoCardioRecords).length === 0 ? (
            <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-100" id="empty-cardio-records">
              <Zap className="w-10 h-10 text-slate-300 mx-auto mb-2 stroke-[1.2]" />
              <p className="text-xs font-semibold text-slate-500">Aucune séance de cardio enregistrée</p>
              <p className="text-[10px] text-slate-400 max-w-[220px] mx-auto mt-1">
                Planifiez et réalisez vos séances de cardio (ex: Course, Vélo) dans le calendrier. Vos meilleures performances s'afficheront ici automatiquement !
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1" id="cardio-records-list">
              {(Object.entries(autoCardioRecords) as [string, { maxDistance?: { value: number; date: string }; maxDuration?: { value: number; date: string } }][]).map(([activity, data]) => (
                <div
                  key={activity}
                  className="p-4 bg-blue-50/10 border border-blue-50 rounded-2xl space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">
                      {activity === 'Course à pied' ? '🏃' :
                       activity === 'Vélo' ? '🚴' :
                       activity === 'Natation' ? '🏊' :
                       activity === 'Rameur' ? '🚣' :
                       activity === 'Corde à sauter' ? '🦘' : '🔥'}
                    </span>
                    <h5 className="font-extrabold text-slate-800 text-xs tracking-wider uppercase">{activity}</h5>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Record Distance */}
                    {data.maxDistance ? (
                      <div className="bg-white p-3 border border-slate-100 rounded-xl flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 text-[9px] font-bold text-indigo-500 uppercase tracking-wider mb-2">
                          <Navigation className="w-3 h-3" /> Distance max
                        </div>
                        <div>
                          <span className="text-lg font-black text-slate-800 font-mono">
                            {data.maxDistance.value} <span className="text-[10px] font-bold text-slate-400 uppercase">km</span>
                          </span>
                          <span className="text-[8px] text-slate-400 block mt-1">
                            Le {new Date(data.maxDistance.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50/50 p-3 border border-dashed border-slate-100 rounded-xl flex flex-col justify-center text-center">
                        <span className="text-[8px] text-slate-400 italic">Aucune distance</span>
                      </div>
                    )}

                    {/* Record Durée */}
                    {data.maxDuration ? (
                      <div className="bg-white p-3 border border-slate-100 rounded-xl flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 text-[9px] font-bold text-blue-500 uppercase tracking-wider mb-2">
                          <Clock className="w-3 h-3" /> Durée max
                        </div>
                        <div>
                          <span className="text-lg font-black text-slate-800 font-mono">
                            {data.maxDuration.value} <span className="text-[10px] font-bold text-slate-400 uppercase">min</span>
                          </span>
                          <span className="text-[8px] text-slate-400 block mt-1">
                            Le {new Date(data.maxDuration.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50/50 p-3 border border-dashed border-slate-100 rounded-xl flex flex-col justify-center text-center">
                        <span className="text-[8px] text-slate-400 italic">Aucune durée</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
