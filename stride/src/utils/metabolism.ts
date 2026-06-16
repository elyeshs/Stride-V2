import { UserProfile } from '../types';

export interface MetabolismResult {
  bmr: number; // Métabolisme de base
  tdee: number; // Dépense énergétique journalière totale (TDEE)
  targetCalories: number; // Calories recommandées selon l'objectif
  macros: {
    proteins: number; // en g
    carbs: number; // en g
    lipids: number; // en g
  };
}

/**
 * Calcule le BMR (Mifflin-St Jeor), le TDEE, les calories cibles et la répartition des macros.
 */
export function calculateMetabolism(profile: UserProfile): MetabolismResult {
  const { age, weight, height, gender, activityLevel, goal } = profile;

  // 1. Calcul du Métabolisme de Base (BMR) - Formule de Mifflin-St Jeor
  let bmr = 0;
  if (gender === 'homme') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }

  // Arrondi à l'entier le plus proche
  bmr = Math.round(bmr);

  // 2. Facteurs d'activité pour le TDEE
  const activityFactors = {
    sedentaire: 1.2,
    leger: 1.375,
    modere: 1.55,
    actif: 1.725,
    tres_actif: 1.9,
  };

  const factor = activityFactors[activityLevel] || 1.2;
  const tdee = Math.round(bmr * factor);

  // 3. Ajustement selon l'objectif
  let targetCalories = tdee;
  if (goal === 'perte_poids') {
    targetCalories = Math.round(tdee * 0.81); // Déficit d'environ 19%
  } else if (goal === 'prise_muscle') {
    targetCalories = Math.round(tdee * 1.12); // Surplus d'environ 12%
  }

  // Ne pas descendre en dessous du BMR pour raisons de sécurité métabolique sauf extrême sédentarité ou consigne
  if (targetCalories < bmr && goal === 'perte_poids') {
    targetCalories = Math.max(targetCalories, Math.round(bmr * 0.95));
  }

  // 4. Répartition des macronutriments (g)
  // Recommandations standards en fitness scientifique :
  // Protéines : Légère variation selon l'objectif
  let proteinPerKg = 1.6; // Maintien
  if (goal === 'perte_poids') {
    proteinPerKg = 2.0; // Conserver la masse maigre en déficit
  } else if (goal === 'prise_muscle') {
    proteinPerKg = 2.2; // Maximiser la synthèse protéique
  }

  const proteins = Math.round(weight * proteinPerKg);
  const proteinCalories = proteins * 4;

  // Lipides : ~25% des calories totales pour le maintien hormonal
  const lipidCalories = targetCalories * 0.25;
  const lipids = Math.round(lipidCalories / 9);

  // Glucides : Le reste des calories
  const remainingCalories = targetCalories - (proteinCalories + lipidCalories);
  const carbs = Math.round(Math.max(remainingCalories, 0) / 4);

  return {
    bmr,
    tdee,
    targetCalories,
    macros: {
      proteins,
      carbs,
      lipids,
    },
  };
}

export function getActivityLevelLabel(level: UserProfile['activityLevel']): string {
  switch (level) {
    case 'sedentaire': return 'Sédentaire (Peu ou pas d\'exercice)';
    case 'leger': return 'Légèrement actif (1-3 h d\'entraînement/semaine)';
    case 'modere': return 'Modérément actif (3-5 h d\'entraînement/semaine)';
    case 'actif': return 'Très actif (6-7 h de sport intense/semaine)';
    case 'tres_actif': return 'Extrêmement actif (Métier physique ou double entraînement)';
    default: return '';
  }
}

export function getGoalLabel(goal: UserProfile['goal']): string {
  switch (goal) {
    case 'perte_poids': return 'Perte de poids / Sèche';
    case 'maintien': return 'Recomposition / Maintien';
    case 'prise_muscle': return 'Prise de masse musculaire';
    default: return '';
  }
}
