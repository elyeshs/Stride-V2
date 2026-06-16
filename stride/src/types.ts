/**
 * Types pour l'application de Planification d'Entraînement et Suivi de Santé
 */

export type WorkoutType = 'musculation' | 'cardio';

export interface SetEntry {
  reps: number;
  weight: number; // en kg
}

export interface Exercise {
  id: string;
  name: string;
  sets: SetEntry[];
}

export interface CardioDetail {
  type: string; // Course, Vélo, Natation, Rameur, Elliptique, etc.
  duration: number; // en minutes
  heartRate?: number; // Pulsations par minute (optionnel)
  distance?: number; // en km (optionnel)
  calories?: number; // Calories brûlées (optionnel)
}

export interface WorkoutSession {
  id: string;
  date: string; // Format YYYY-MM-DD
  type: WorkoutType;
  musculationFormat?: 'program' | 'free_text';
  musculationFreeText?: string;
  musculationExercises?: Exercise[];
  cardioDetail?: CardioDetail;
  notes?: string;
}

export interface MusculationRecord {
  id: string;
  exerciseName: string;
  weight: number;
  date: string;
}

export interface WeightEntry {
  id: string;
  date: string; // Format YYYY-MM-DD
  weight: number; // en kg
}

export interface HydrationLog {
  id: string;
  date: string; // Format YYYY-MM-DD
  amountMl: number; // ml ajoutés
  timestamp: string; // Heure locale (HH:MM)
}

export interface UserProfile {
  age: number;
  weight: number; // en kg
  height: number; // en cm
  gender: 'homme' | 'femme';
  activityLevel: 'sedentaire' | 'leger' | 'modere' | 'actif' | 'tres_actif';
  goal: 'perte_poids' | 'maintien' | 'prise_muscle';
}

export interface CardioHealthEntry {
  id: string;
  date: string; // Format YYYY-MM-DD
  restingHeartRate: number; // fc de repos
  maxHeartRate?: number; // fc max atteinte
  notes?: string;
}
