import React, { useState, useMemo } from 'react';
import { WorkoutSession, Exercise, CardioDetail, SetEntry } from '../types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Dumbbell,
  Clock,
  Heart,
  Flame,
  PlusCircle,
  X,
  FileText,
  Navigation,
  Check,
  Edit,
  Download,
  Bell,
  Volume2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WorkoutCalendarProps {
  sessions: WorkoutSession[];
  onAddSession: (session: WorkoutSession) => void;
  onDeleteSession: (id: string) => void;
  onUpdateSession: (session: WorkoutSession) => void;
}

export default function WorkoutCalendar({ sessions, onAddSession, onDeleteSession, onUpdateSession }: WorkoutCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(new Date().toISOString().split('T')[0]);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  // --- Notifications State & Logic ---
  const [remindersEnabled, setRemindersEnabled] = useState(() => {
    return localStorage.getItem('fit_reminders_enabled') === 'true';
  });
  const [reminderTime, setReminderTime] = useState(() => {
    return localStorage.getItem('fit_reminder_time') || '18:00';
  });
  const [reminderType, setReminderType] = useState<'daily' | 'event'>(() => {
    return (localStorage.getItem('fit_reminder_type') as 'daily' | 'event') || 'event';
  });
  const [notificationStatus, setNotificationStatus] = useState<string>('');

  const playNotificationSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      gain1.gain.setValueAtTime(0.12, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.25);

      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.frequency.setValueAtTime(880.00, ctx.currentTime); // A5
        gain2.gain.setValueAtTime(0.15, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.4);
      }, 120);
    } catch (e) {
      console.log("Audio not allowed yet", e);
    }
  };

  const handleToggleReminders = async (val: boolean) => {
    setRemindersEnabled(val);
    localStorage.setItem('fit_reminders_enabled', val ? 'true' : 'false');
    if (val) {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          setNotificationStatus("Notifications de bureau autorisées !");
          playNotificationSound();
        } else {
          setNotificationStatus("Autorisation refusée par le système.");
        }
      } else {
        setNotificationStatus("Notifications de bureau indisponibles.");
      }
    } else {
      setNotificationStatus('');
    }
  };

  const handleSetReminderTime = (time: string) => {
    setReminderTime(time);
    localStorage.setItem('fit_reminder_time', time);
  };

  const handleSetReminderType = (type: 'daily' | 'event') => {
    setReminderType(type);
    localStorage.setItem('fit_reminder_type', type);
  };

  const testReminderNotification = () => {
    playNotificationSound();
    
    const title = "Fitness Planner 🔔";
    const todayStr = new Date().toISOString().split('T')[0];
    const hasSessionToday = sessions.some(s => s.date === todayStr);
    
    let message = `C'est l'heure de votre rappel d'entraînement personnalisé !`;
    if (reminderType === 'event') {
      message = hasSessionToday
        ? `Aujourd'hui, vous avez une séance planifiée de ${sessions.find(s => s.date === todayStr)?.type === 'musculation' ? 'Musculation' : 'Cardio'} ! Préparez vos affaires !`
        : `Aucune séance planifiée aujourd'hui, mais pourquoi pas un peu d'étirements ou une marche active ?`;
    } else {
      message = `C'est l'heure de votre séance d'entraînement quotidienne programmée ! Restez régulier !`;
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: message,
          icon: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=128'
        });
        setNotificationStatus("Notification test envoyée avec succès !");
      } catch (err) {
        setNotificationStatus(`Rappel configuré ! Simulation active.`);
      }
    } else {
      setNotificationStatus(`Rappel simulé : "${message}"`);
    }

    setTimeout(() => setNotificationStatus(''), 4500);
  };

  // Formulaire d'ajout d'entraînement
  const [workoutType, setWorkoutType] = useState<'musculation' | 'cardio'>('musculation');
  const [notes, setNotes] = useState('');

  // Formulaire Musculation spécifique
  const [musculationFormat, setMusculationFormat] = useState<'program' | 'free_text'>('program');
  const [musculationFreeText, setMusculationFreeText] = useState('');
  const [musculationExercises, setMusculationExercises] = useState<{ id: string; name: string; sets: SetEntry[] }[]>([
    { id: '1', name: 'Développé Couché', sets: [{ reps: 10, weight: 60 }, { reps: 10, weight: 60 }, { reps: 10, weight: 60 }] }
  ]);

  // Formulaire Cardio spécifique
  const [cardioType, setCardioType] = useState('Course à pied');
  const [cardioDuration, setCardioDuration] = useState('30');
  const [cardioHeartRate, setCardioHeartRate] = useState('');
  const [cardioDistance, setCardioDistance] = useState('');
  const [cardioCalories, setCardioCalories] = useState('300');

  // Génération des jours du mois sélectionné pour l'affichage calendrier
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // Semaine commence le dimanche (0) en JS
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const totalDaysInPrevMonth = new Date(year, month, 0).getDate();

    const days = [];

    // Ajuster le premier jour de la semaine pour démarrer le lundi (1) au lieu du dimanche (0)
    // Lundi = 1, Mardi = 2, ..., Samedi = 6, Dimanche = 0
    let adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

    // Jours du mois précédent (pour combler la ligne)
    for (let i = adjustedFirstDay - 1; i >= 0; i--) {
      const d = totalDaysInPrevMonth - i;
      const date = new Date(year, month - 1, d);
      days.push({
        date,
        isCurrentMonth: false,
        dateString: date.toISOString().split('T')[0]
      });
    }

    // Jours du mois en cours
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const date = new Date(year, month, d);
      days.push({
        date,
        isCurrentMonth: true,
        dateString: date.toISOString().split('T')[0]
      });
    }

    // Jours du mois suivant
    const totalCellsUsed = days.length;
    const remainingCells = 42 - totalCellsUsed; // 6 lignes de 7 jours = 42 cases
    for (let d = 1; d <= remainingCells; d++) {
      const date = new Date(year, month + 1, d);
      days.push({
        date,
        isCurrentMonth: false,
        dateString: date.toISOString().split('T')[0]
      });
    }

    return days;
  }, [currentMonth]);

  // Les séances du jour sélectionné
  const selectedDaySessions = useMemo(() => {
    return sessions.filter((s) => s.date === selectedDateStr);
  }, [sessions, selectedDateStr]);

  // Dictionnaire regroupant les entraînements par date string pour affichage calendaire
  const sessionsByDate = useMemo(() => {
    const map: Record<string, WorkoutSession[]> = {};
    sessions.forEach((s) => {
      if (!map[s.date]) map[s.date] = [];
      map[s.date].push(s);
    });
    return map;
  }, [sessions]);

  // Estimation automatique des calories cardio selon la durée et le type de cardio
  const handleCardioTypeOrDurationChange = (type: string, durationStr: string) => {
    const minutes = parseFloat(durationStr) || 0;
    let multiplier = 8; // Défaut moyen

    if (type === 'Course à pied') multiplier = 10.5;
    else if (type === 'Vélo') multiplier = 7.5;
    else if (type === 'Natation') multiplier = 9.0;
    else if (type === 'Rameur') multiplier = 8.5;
    else if (type === 'Corde à sauter') multiplier = 12.0;
    else if (type === 'HIIT') multiplier = 11.0;

    const estimatedCalories = Math.round(minutes * multiplier);
    setCardioCalories(estimatedCalories.toString());
  };

  // Musculation : Ajouter un nouvel exercice
  const handleAddExerciseTemplate = () => {
    setMusculationExercises((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        name: 'Nouvel Exercice',
        sets: [{ reps: 10, weight: 20 }]
      }
    ]);
  };

  // Musculation : Mettre à jour le nom de l'exercice
  const handleExerciseNameChange = (id: string, name: string) => {
    setMusculationExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, name } : ex))
    );
  };

  // Musculation : Ajouter une série à un exercice
  const handleAddSet = (exerciseId: string) => {
    setMusculationExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1] || { reps: 10, weight: 20 };
        return {
          ...ex,
          sets: [...ex.sets, { reps: lastSet.reps, weight: lastSet.weight }]
        };
      })
    );
  };

  // Musculation : Supprimer une série d'un exercice
  const handleRemoveSet = (exerciseId: string, setIndex: number) => {
    setMusculationExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        if (ex.sets.length <= 1) return ex; // Conserver au moins une série
        return {
          ...ex,
          sets: ex.sets.filter((_, idx) => idx !== setIndex)
        };
      })
    );
  };

  // Musculation : Mettre à jour une série
  const handleSetChange = (exerciseId: string, setIndex: number, field: keyof SetEntry, val: number) => {
    setMusculationExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const updatedSets = ex.sets.map((set, sIdx) => {
          if (sIdx !== setIndex) return set;
          return { ...set, [field]: val };
        });
        return { ...ex, sets: updatedSets };
      })
    );
  };

  // Musculation : Supprimer entièrement un exercice de la séance
  const handleRemoveExercise = (id: string) => {
    setMusculationExercises((prev) => prev.filter((ex) => ex.id !== id));
  };

  // Exporter des séances au format iCalendar (.ics) pour intégration Mac, PC, Windows, iOS et Android
  const downloadCalendarICS = (sessionsToExport: WorkoutSession[]) => {
    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Fitness Planner App//NONSGML v1.0//FR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    sessionsToExport.forEach((s) => {
      const dateNoDashes = s.date.replace(/-/g, '');
      const dtstart = `${dateNoDashes}T090000`; // 09h00 par défaut
      const dtend = `${dateNoDashes}T100000`; // 10h00 par défaut
      
      let summary = '';
      let description = '';
      
      if (s.type === 'musculation') {
        if (s.musculationFormat === 'free_text') {
          summary = `🏋️ Séance Muscu : ${s.musculationFreeText || 'Musculation'}`;
          description = `Séance de musculation libre.\\nCible : ${s.musculationFreeText}`;
        } else {
          const exercisesList = s.musculationExercises?.map(e => e.name).join(', ') || '';
          summary = `🏋️ Séance Muscu : ${exercisesList || 'Musculation'}`;
          description = `Séance de musculation planifiée :\\n` + (s.musculationExercises?.map(e => {
            const setsStr = e.sets.map((st, i) => `Série ${i+1} : ${st.reps} réps x ${st.weight}kg`).join(', ');
            return `- ${e.name} : ${setsStr}`;
          }).join('\\n') || '');
        }
      } else if (s.type === 'cardio' && s.cardioDetail) {
        const detail = s.cardioDetail;
        summary = `🏃 Cardio : ${detail.type} (${detail.duration} min)`;
        description = `Séance de Cardio : ${detail.type}\\nDurée : ${detail.duration} minutes`;
        if (detail.distance) description += `\\nDistance : ${detail.distance} km`;
        if (detail.calories) description += `\\nCalories : ${detail.calories} kcal`;
        if (detail.heartRate) description += `\\nPulsations moyennes : ${detail.heartRate} bpm`;
      }

      if (s.notes) {
        description += `\\nRemarques : ${s.notes}`;
      }

      // Échapper les caractères problématiques pour l'ICS
      description = description.replace(/,/g, '\\,').replace(/;/g, '\\;');

      icsContent.push(
        'BEGIN:VEVENT',
        `UID:workout-session-${s.id}@fitnessplanner.app`,
        `DTSTART:${dtstart}`,
        `DTEND:${dtend}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${description}`,
        'END:VEVENT'
      );
    });

    icsContent.push('END:VCALENDAR');

    const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `calendrier-fitness-${new Date().toISOString().split('T')[0]}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Soumettre l'entraînement global (ajout ou mise à jour)
  const handleSaveWorkout = (e: React.FormEvent) => {
    e.preventDefault();

    const sessionData: WorkoutSession = {
      id: editingSessionId || Math.random().toString(36).substring(3, 9),
      date: selectedDateStr,
      type: workoutType,
      notes: notes.trim() || undefined
    };

    if (workoutType === 'musculation') {
      sessionData.musculationFormat = musculationFormat;
      if (musculationFormat === 'free_text') {
        if (!musculationFreeText.trim()) return;
        sessionData.musculationFreeText = musculationFreeText.trim();
      } else {
        if (musculationExercises.length === 0) return;
        sessionData.musculationExercises = musculationExercises.map((e) => ({
          id: e.id,
          name: e.name || 'Sans Nom',
          sets: e.sets
        }));
      }
    } else {
      sessionData.cardioDetail = {
        type: cardioType,
        duration: parseInt(cardioDuration) || 0,
        heartRate: cardioHeartRate ? parseInt(cardioHeartRate) : undefined,
        distance: cardioDistance ? parseFloat(cardioDistance) : undefined,
        calories: cardioCalories ? parseInt(cardioCalories) : undefined
      };
    }

    if (editingSessionId) {
      onUpdateSession(sessionData);
    } else {
      onAddSession(sessionData);
    }

    // Réinitialiser les états
    setNotes('');
    setMusculationFormat('program');
    setMusculationFreeText('');
    setMusculationExercises([{ id: '1', name: 'Développé Couché', sets: [{ reps: 10, weight: 60 }, { reps: 10, weight: 60 }, { reps: 10, weight: 60 }] }]);
    setIsAddingMode(false);
    setEditingSessionId(null);
  };

  const handleStartEditSession = (session: WorkoutSession) => {
    setEditingSessionId(session.id);
    setWorkoutType(session.type);
    setNotes(session.notes || '');

    if (session.type === 'musculation') {
      const format = session.musculationFormat || 'program';
      setMusculationFormat(format);
      setMusculationFreeText(session.musculationFreeText || '');
      setMusculationExercises(session.musculationExercises || [{ id: '1', name: 'Développé Couché', sets: [{ reps: 10, weight: 60 }, { reps: 10, weight: 60 }, { reps: 10, weight: 60 }] }]);
    } else if (session.type === 'cardio' && session.cardioDetail) {
      const detail = session.cardioDetail;
      setCardioType(detail.type);
      setCardioDuration(detail.duration.toString());
      setCardioHeartRate(detail.heartRate ? detail.heartRate.toString() : '');
      setCardioDistance(detail.distance ? detail.distance.toString() : '');
      setCardioCalories(detail.calories ? detail.calories.toString() : '');
    }
    setIsAddingMode(true);
  };

  // Gestion de la navigation entre mois du calendrier
  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const selectedFormattedDate = useMemo(() => {
    const d = new Date(selectedDateStr);
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }, [selectedDateStr]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="workout-calendar-area">
      {/* Partie gauche : Vue Calendrier de Cohérence */}
      <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between" id="calendar-left-pane">
        <div>
          {/* Navigation du Calendrier */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <CalendarIcon className="w-5 h-5" id="calendar-icon-indicator" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">
                  {currentMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                </h3>
                <p className="text-xs text-slate-400">Cliquez sur un jour pour planifier ou voir ses séances</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadCalendarICS(sessions)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-95 cursor-pointer"
                title="Télécharger tout le calendrier (.ics) pour Mac, Windows et téléphones"
                id="export-all-ics-btn"
              >
                <span>📅 Exporter (.ics)</span>
              </button>
              <div className="flex bg-slate-50 border border-slate-100 rounded-xl p-1">
              <button
                onClick={handlePrevMonth}
                className="p-1 px-2.5 hover:bg-white rounded-lg text-slate-600 transition"
                title="Mois précédent"
                id="prev-month-btn"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="p-1 px-2 hover:bg-white rounded-lg font-medium text-xs text-slate-600 transition"
                title="Aujourd'hui"
              >
                Auj.
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1 px-2.5 hover:bg-white rounded-lg text-slate-600 transition"
                title="Mois suivant"
                id="next-month-btn"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Jours de la semaine d'en-tête */}
          <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-400 mb-2 font-mono">
            <span>LUN</span>
            <span>MAR</span>
            <span>MER</span>
            <span>JEU</span>
            <span>VEN</span>
            <span>SAM</span>
            <span>DIM</span>
          </div>

          {/* Grille des jours */}
          <div className="grid grid-cols-7 gap-1" id="calendar-day-grid">
            {calendarDays.map((day, idx) => {
              const hasWorkouts = sessionsByDate[day.dateString]?.length > 0;
              const isSelected = selectedDateStr === day.dateString;
              const isToday = new Date().toISOString().split('T')[0] === day.dateString;
              const daySessions = sessionsByDate[day.dateString] || [];

              return (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedDateStr(day.dateString);
                    setIsAddingMode(false);
                  }}
                  className={`min-h-[75px] max-h-[100px] p-2 flex flex-col justify-between text-left rounded-xl transition-all border outline-none ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/20 shadow-sm ring-1 ring-emerald-500'
                      : 'border-slate-50 hover:bg-slate-50'
                  } ${day.isCurrentMonth ? 'text-slate-700' : 'text-slate-300'}`}
                  id={`day-cell-${day.dateString}`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span
                      className={`text-xs font-semibold h-5 w-5 flex items-center justify-center rounded-full ${
                        isToday
                          ? 'bg-emerald-600 text-white font-bold'
                          : isSelected
                          ? 'text-emerald-700 font-bold'
                          : ''
                      }`}
                    >
                      {day.date.getDate()}
                    </span>
                  </div>

                  {/* Badges d'entraînements dans le jour du calendrier */}
                  <div className="w-full space-y-0.5 mt-1 overflow-hidden" style={{ maxHeight: '45px' }}>
                    {daySessions.slice(0, 2).map((s) => (
                      <span
                        key={s.id}
                        className={`block text-[10px] py-0.5 px-1.5 rounded-md truncate font-medium ${
                          s.type === 'musculation'
                            ? 'bg-red-50 text-red-700 border border-red-100'
                            : 'bg-blue-50 text-blue-700 border border-blue-100'
                        }`}
                        title={s.type === 'musculation' ? 'Musculation' : s.cardioDetail?.type}
                      >
                        {s.type === 'musculation' ? '🏋️ Muscu' : `🏃 ${s.cardioDetail?.type}`}
                      </span>
                    ))}
                    {daySessions.length > 2 && (
                      <span className="block text-[8px] text-center text-slate-400 font-semibold uppercase">
                        +{daySessions.length - 2} séances
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bilan Consistance Rapide en bas */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
          <span>Total des entraînements prévus : <strong className="text-slate-700">{sessions.length}</strong></span>
          <div className="flex gap-4">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Musculation
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Cardio
            </span>
          </div>
        </div>
      </div>

      {/* Partie droite : Affichage de la journée sélectionnée / Éditeur */}
      <div className="lg:col-span-4 space-y-6" id="calendar-right-pane">
        <AnimatePresence mode="wait">
          {!isAddingMode ? (
            /* Liste des entraînements de la journée */
            <motion.div
              key="view-day"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm"
              id="selected-day-workouts-panel"
            >
              <div className="flex justify-between items-start mb-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Séances Planifiées</h3>
                  <p className="text-sm font-semibold text-slate-700 capitalize mt-1 text-emerald-700">{selectedFormattedDate}</p>
                </div>
                <button
                  onClick={() => setIsAddingMode(true)}
                  className="p-1 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow-sm transition active:scale-95"
                  id="add-workout-trigger"
                >
                  <Plus className="w-3.5 h-3.5" /> Séance
                </button>
              </div>

              {selectedDaySessions.length === 0 ? (
                <div className="text-center py-10" id="no-session-today">
                  <div className="flex justify-center mb-2 text-slate-300">
                    <Dumbbell className="w-10 h-10 stroke-[1.2]" />
                  </div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Aucune séance planifiée</p>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-[200px] mx-auto">
                    Restructurer votre journée en planifiant vos groupes musculaires ou votre cardio.
                  </p>
                </div>
              ) : (
                <div className="space-y-4" id="sessions-today-list">
                  {selectedDaySessions.map((session) => (
                    <div
                      key={session.id}
                      className={`p-4 rounded-xl border relative ${
                        session.type === 'musculation'
                          ? 'border-red-100 bg-red-50/20'
                          : 'border-blue-100 bg-blue-50/20'
                      }`}
                    >
                      <div className="absolute right-3 top-3 flex items-center gap-1">
                        <button
                          onClick={() => downloadCalendarICS([session])}
                          className="p-1 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-white border border-transparent hover:border-slate-100 transition"
                          title="Exporter cette séance au format .ics"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditSession(session)}
                          className="p-1 text-slate-400 hover:text-blue-500 rounded-lg hover:bg-white border border-transparent hover:border-slate-100 transition"
                          title="Modifier cette séance"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteSession(session.id)}
                          className="p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-white border border-transparent hover:border-slate-100 transition"
                          title="Supprimer cette séance"
                          id={`delete-session-${session.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mb-3">
                        {session.type === 'musculation' ? (
                          <div className="p-1.5 bg-red-100 text-red-700 rounded-lg">
                            <Dumbbell className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                            <Clock className="w-4 h-4" />
                          </div>
                        )}
                        <span className="font-semibold text-sm text-slate-800">
                          {session.type === 'musculation' ? 'Séance de Musculation' : 'Séance de Cardio'}
                        </span>
                      </div>

                      {session.notes && (
                        <p className="text-xs text-slate-500 bg-white/50 border border-slate-100 p-2 rounded-lg italic mb-3">
                          💡 {session.notes}
                        </p>
                      )}

                      {/* Corps des détails de la séance */}
                      {session.type === 'musculation' && (
                        session.musculationFormat === 'free_text' ? (
                          <div className="p-3 bg-white border border-red-50 rounded-xl text-xs text-slate-700 font-semibold flex items-center gap-2">
                            <span>💪 Zones :</span>
                            <span className="text-red-700 capitalize">{session.musculationFreeText}</span>
                          </div>
                        ) : (
                          session.musculationExercises && (
                            <div className="space-y-3">
                              {session.musculationExercises.map((ex, exIdx) => (
                                <div key={ex.id} className="text-xs">
                                  <span className="font-bold text-slate-700 block mb-1">
                                    {exIdx + 1}. {ex.name}
                                  </span>
                                  <div className="grid grid-cols-3 gap-1 bg-white p-2 border border-slate-100 rounded-lg font-mono text-[10px] text-slate-500">
                                    {ex.sets.map((set, sIdx) => (
                                      <div key={sIdx} className="text-center font-medium border-r border-slate-50 last:border-0">
                                        S{sIdx + 1} : {set.reps} × {set.weight}kg
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )
                        )
                      )}

                      {session.type === 'cardio' && session.cardioDetail && (
                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-white/60 p-2 border border-slate-100 rounded-lg">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-blue-500" />
                            <span>Durée : <strong>{session.cardioDetail.duration} min</strong></span>
                          </div>
                          {session.cardioDetail.calories !== undefined && (
                            <div className="flex items-center gap-1.5">
                              <Flame className="w-3.5 h-3.5 text-orange-500" />
                              <span>Brûlé : <strong>{session.cardioDetail.calories} kcal</strong></span>
                            </div>
                          )}
                          {session.cardioDetail.distance !== undefined && (
                            <div className="flex items-center gap-1.5">
                              <Navigation className="w-3.5 h-3.5 text-indigo-500" />
                              <span>Distance : <strong>{session.cardioDetail.distance} km</strong></span>
                            </div>
                          )}
                          {session.cardioDetail.heartRate !== undefined && (
                            <div className="flex items-center gap-1.5">
                              <Heart className="w-3.5 h-3.5 text-red-500" />
                              <span>Cardio : <strong>{session.cardioDetail.heartRate} bpm</strong></span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            /* Formulaire d'ajout d'entraînement */
            <motion.div
              key="add-workout-form-state"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm"
              id="workout-editor-form"
            >
              <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
                <span className="font-semibold text-slate-700 text-sm flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-emerald-600" /> Nouveau plan : {new Date(selectedDateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                </span>
                <button
                  onClick={() => setIsAddingMode(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
                  id="cancel-adding-workout"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Sélection du Type de séance */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-4">
                <button
                  type="button"
                  onClick={() => setWorkoutType('musculation')}
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    workoutType === 'musculation'
                      ? 'bg-white text-red-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                  id="choice-musculation-tab"
                >
                  <Dumbbell className="w-3.5 h-3.5" /> Musculation
                </button>
                <button
                  type="button"
                  onClick={() => setWorkoutType('cardio')}
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    workoutType === 'cardio'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                  id="choice-cardio-tab"
                >
                  <Clock className="w-3.5 h-3.5" /> Cardio
                </button>
              </div>

              <form onSubmit={handleSaveWorkout} className="space-y-4">
                {/* Entrées spécifiques musculation */}
                {workoutType === 'musculation' && (
                  <div className="space-y-4" id="musculation-composer">
                    {/* Switcher Format de musculation */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                        Format de la séance
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setMusculationFormat('program')}
                          className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                            musculationFormat === 'program'
                              ? 'bg-white text-red-600 shadow-sm'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          📋 Programme Structuré
                        </button>
                        <button
                          type="button"
                          onClick={() => setMusculationFormat('free_text')}
                          className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                            musculationFormat === 'free_text'
                              ? 'bg-white text-red-600 shadow-sm'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          ✍️ Saisie Libre
                        </button>
                      </div>
                    </div>

                    {musculationFormat === 'free_text' ? (
                      <div className="space-y-1">
                        <label htmlFor="musculation-free-text-input" className="block text-xs font-medium text-slate-500">
                          Description de la séance libre
                        </label>
                        <textarea
                          id="musculation-free-text-input"
                          value={musculationFreeText}
                          onChange={(e) => setMusculationFreeText(e.target.value)}
                          placeholder="Ex: Pectoraux et abdos, ou bien Séance de jambes et fessiers..."
                          rows={4}
                          required
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    ) : (
                      <div className="space-y-4" id="musculation-exercises-composer">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Exercices à réaliser</span>
                          <button
                            type="button"
                            onClick={handleAddExerciseTemplate}
                            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                            id="add-exercise-btn"
                          >
                            <Plus className="w-3.5 h-3.5" /> Ajouter
                          </button>
                        </div>

                        {musculationExercises.length === 0 ? (
                          <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-xl border border-dashed">
                            Aucun exercice. Cliquez sur Ajouter pour composer.
                          </p>
                        ) : (
                          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                            {musculationExercises.map((e, index) => (
                              <div key={e.id} className="p-3 bg-slate-50/50 rounded-xl border border-slate-100 relative">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveExercise(e.id)}
                                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-100"
                                  title="Décliner cet exercice"
                                  id={`remove-ex-btn-${e.id}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>

                                {/* Nom Exo */}
                                <div>
                                  <input
                                    id={`ex-name-input-${e.id}`}
                                    type="text"
                                    placeholder="Nom de l'exercice (ex: Squat)"
                                    required
                                    value={e.name}
                                    onChange={(evt) => handleExerciseNameChange(e.id, evt.target.value)}
                                    className="w-[85%] bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-500 font-semibold text-sm text-slate-700 py-0.5 outline-none "
                                  />
                                </div>

                                {/* Liste des séries */}
                                <div className="space-y-2 mt-3">
                                  <div className="grid grid-cols-12 text-[10px] font-semibold text-slate-400 uppercase text-center">
                                    <span className="col-span-2 text-left">Série</span>
                                    <span className="col-span-5">Répétitions</span>
                                    <span className="col-span-4">Poids (kg)</span>
                                    <span className="col-span-1"></span>
                                  </div>

                                  {e.sets.map((set, sIdx) => (
                                    <div key={sIdx} className="grid grid-cols-12 gap-1 items-center text-center">
                                      <span className="col-span-2 text-xs font-mono font-medium text-slate-500 text-left">
                                        #{sIdx + 1}
                                      </span>
                                      {/* Reps input */}
                                      <input
                                        id={`ex-${e.id}-set-${sIdx}-reps`}
                                        type="number"
                                        min="1"
                                        max="500"
                                        value={set.reps || ''}
                                        onChange={(evt) => handleSetChange(e.id, sIdx, 'reps', parseInt(evt.target.value) || 0)}
                                        className="col-span-5 px-1 py-0.5 border border-slate-200 rounded-lg text-xs text-center font-semibold text-slate-700 focus:ring-1 focus:ring-emerald-500"
                                        required
                                      />
                                      {/* Weight input */}
                                      <input
                                        id={`ex-${e.id}-set-${sIdx}-weight`}
                                        type="number"
                                        min="0"
                                        max="500"
                                        value={set.weight || ''}
                                        onChange={(evt) => handleSetChange(e.id, sIdx, 'weight', parseFloat(evt.target.value) || 0)}
                                        className="col-span-4 px-1 py-0.5 border border-slate-200 rounded-lg text-xs text-center font-semibold text-slate-700 focus:ring-1 focus:ring-emerald-500"
                                        required
                                      />
                                      {/* Delete set */}
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveSet(e.id, sIdx)}
                                        className="col-span-1 text-slate-300 hover:text-red-500 focus:outline-none transition-colors"
                                        disabled={e.sets.length <= 1}
                                      >
                                        <Trash2 className="w-3 h-3 mx-auto" />
                                      </button>
                                    </div>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleAddSet(e.id)}
                                  className="text-[11px] font-semibold text-slate-400 hover:text-emerald-600 flex items-center gap-1.5 mt-2 transition-colors duration-150"
                                  id={`add-set-link-${e.id}`}
                                >
                                  <PlusCircle className="w-3 h-3" /> Nouvelle Série
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Entrées spécifiques Cardio */}
                {workoutType === 'cardio' && (
                  <div className="space-y-3" id="cardio-composer">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">Détails de l'Entraînement</span>

                    {/* Activité */}
                    <div>
                      <label htmlFor="cardio-activity-select" className="block text-xs font-medium text-slate-500 mb-1">Type d'activité</label>
                      <select
                        id="cardio-activity-select"
                        value={cardioType}
                        onChange={(e) => {
                          setCardioType(e.target.value);
                          handleCardioTypeOrDurationChange(e.target.value, cardioDuration);
                        }}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="Course à pied">🏃 Course à pied</option>
                        <option value="Vélo">🚴 Vélo / Cyclisme</option>
                        <option value="Natation">🏊 Natation</option>
                        <option value="Rameur">🚣 Rameur</option>
                        <option value="Corde à sauter">🦘 Corde à sauter</option>
                        <option value="HIIT">🔥 HIIT / Interval Training</option>
                        <option value="Elliptique">🚲 Vélo Elliptique</option>
                      </select>
                    </div>

                    {/* Durée et Distance */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="cardio-duration-input" className="block text-xs font-medium text-slate-500 mb-1">Durée (min)</label>
                        <input
                          id="cardio-duration-input"
                          type="number"
                          min="1"
                          max="300"
                          value={cardioDuration}
                          onChange={(e) => {
                            setCardioDuration(e.target.value);
                            handleCardioTypeOrDurationChange(cardioType, e.target.value);
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="cardio-distance-input" className="block text-xs font-medium text-slate-500 mb-1">Distance (km - opt)</label>
                        <input
                          id="cardio-distance-input"
                          type="number"
                          step="0.01"
                          min="0"
                          value={cardioDistance || ''}
                          onChange={(e) => setCardioDistance(e.target.value)}
                          placeholder="Ex: 5"
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Frequence Cardique et Calories */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="cardio-hr-input" className="block text-xs font-medium text-slate-500 mb-1">Pulsations (bpm - opt)</label>
                        <input
                          id="cardio-hr-input"
                          type="number"
                          min="40"
                          max="220"
                          value={cardioHeartRate || ''}
                          onChange={(e) => setCardioHeartRate(e.target.value)}
                          placeholder="Ex: 145"
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="cardio-cal-input" className="block text-xs font-medium text-slate-500 mb-1">Calories (facultatif)</label>
                        <input
                          id="cardio-cal-input"
                          type="number"
                          min="0"
                          value={cardioCalories || ''}
                          placeholder="Calculé ou laisser vide"
                          onChange={(e) => setCardioCalories(e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-amber-700 bg-amber-50 border-amber-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          title="Modifier manuellement si vous disposez du chiffre exact"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Notes de séance */}
                <div>
                  <label htmlFor="workout-notes" className="block text-xs font-medium text-slate-500 mb-1 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-slate-400" /> Remarques / Ressenti (opt)
                  </label>
                  <textarea
                    id="workout-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Jambes fatiguées, séance productive..."
                    rows={2}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs rounded-xl transition active:scale-95 shadow-sm flex items-center justify-center gap-1.5"
                    id="save-workout-btn"
                  >
                    <Check className="w-4 h-4" /> Enregistrer la Séance
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingMode(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium text-xs rounded-xl transition"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Module de Notification & Rappels */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4 mt-6" id="notifications-setup-card">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <div className={remindersEnabled ? "p-2 rounded-xl transition bg-amber-50 text-amber-600 animate-pulse" : "p-2 rounded-xl transition bg-slate-100 text-slate-400"}>
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-xs">Rappels de Séance</h4>
              <p className="text-[10px] text-slate-400">{"Rappeler l'heure de s'entraîner"}</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between font-medium">
              <span className="text-slate-600">Activer les rappels de séance</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={remindersEnabled}
                  onChange={(e) => handleToggleReminders(e.target.checked)}
                  className="sr-only peer"
                  id="notifications-toggle"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:bg-emerald-600 after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all after:content-[''] peer-checked:after:translate-x-[16px] peer-checked:after:border-white"></div>
              </label>
            </div>

            {remindersEnabled && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-3 pt-2"
              >
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Type de alerte</label>
                  <select
                    value={reminderType}
                    onChange={(e) => handleSetReminderType(e.target.value as 'daily' | 'event')}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
                    id="reminder-type-select"
                  >
                    <option value="event">{"Les jours de séance planifiée 📅"}</option>
                    <option value="daily">{"Chaque jour (Régularité) 🔁"}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{"Heure programmée d'alerte"}</label>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => handleSetReminderTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-700 focus:outline-none"
                    id="reminder-time-input"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={testReminderNotification}
                    className="w-full py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                    id="test-notification-btn"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> Tester la notification
                  </button>
                </div>
              </motion.div>
            )}

            {notificationStatus && (
              <p className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 p-2 rounded-xl text-center border border-emerald-100">
                {notificationStatus}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
