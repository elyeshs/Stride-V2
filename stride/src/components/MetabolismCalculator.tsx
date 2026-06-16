import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { calculateMetabolism, getActivityLevelLabel, getGoalLabel } from '../utils/metabolism';
import { Flame, Calculator, Check, Dumbbell, Sparkles, Scale, Info } from 'lucide-react';
import { motion } from 'motion/react';

interface MetabolismCalculatorProps {
  profile: UserProfile;
  onProfileChange: (newProfile: UserProfile) => void;
}

export default function MetabolismCalculator({ profile, onProfileChange }: MetabolismCalculatorProps) {
  const [formData, setFormData] = useState<UserProfile>({ ...profile });
  const [isSaved, setIsSaved] = useState(false);

  // Recalculer temporairement pour l'écran actuel
  const results = calculateMetabolism(formData);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onProfileChange(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleInputChange = (name: keyof UserProfile, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Calculer l'indice de masse corporelle (IMC / BMI)
  const heightMeters = formData.height / 100;
  const imc = heightMeters > 0 ? (formData.weight / (heightMeters * heightMeters)).toFixed(1) : '0';
  const getImcLevel = (val: number) => {
    if (val < 18.5) return { label: 'Maigreur', color: 'text-amber-500 bg-amber-50 border-amber-200' };
    if (val < 25) return { label: 'Poids normal', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
    if (val < 30) return { label: 'Surpoids', color: 'text-orange-500 bg-orange-50 border-orange-200' };
    return { label: 'Obésité', color: 'text-red-500 bg-red-50 border-red-200' };
  };
  const imcInfo = getImcLevel(parseFloat(imc));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="metabolism-section">
      {/* Formulaire de saisie */}
      <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Calculator className="w-5 h-5" id="calc-icon" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-800">Paramètres Corporels</h2>
            <p className="text-xs text-slate-400">Renseignez vos données pour estimer vos besoins en calories</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Genre */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">Genre</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleInputChange('gender', 'homme')}
                className={`py-2 px-4 rounded-xl text-sm font-medium border transition-all ${
                  formData.gender === 'homme'
                    ? 'border-emerald-600 bg-emerald-50/50 text-emerald-700 font-semibold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                }`}
                id="gender-male-btn"
              >
                Homme
              </button>
              <button
                type="button"
                onClick={() => handleInputChange('gender', 'femme')}
                className={`py-2 px-4 rounded-xl text-sm font-medium border transition-all ${
                  formData.gender === 'femme'
                    ? 'border-emerald-600 bg-emerald-50/50 text-emerald-700 font-semibold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                }`}
                id="gender-female-btn"
              >
                Femme
              </button>
            </div>
          </div>

          {/* Age, Poids, Taille */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="age-input" className="block text-xs font-medium text-slate-500 mb-1">Âge</label>
              <input
                id="age-input"
                type="number"
                min="10"
                max="100"
                required
                value={formData.age || ''}
                onChange={(e) => handleInputChange('age', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div>
              <label htmlFor="weight-input" className="block text-xs font-medium text-slate-500 mb-1">Poids (kg)</label>
              <input
                id="weight-input"
                type="number"
                min="30"
                max="250"
                step="0.1"
                required
                value={formData.weight || ''}
                onChange={(e) => handleInputChange('weight', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div>
              <label htmlFor="height-input" className="block text-xs font-medium text-slate-500 mb-1">Taille (cm)</label>
              <input
                id="height-input"
                type="number"
                min="100"
                max="250"
                required
                value={formData.height || ''}
                onChange={(e) => handleInputChange('height', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Niveau d'activité physique */}
          <div>
            <label htmlFor="activity-select" className="block text-sm font-medium text-slate-600 mb-1.5">Niveau d'activité physique</label>
            <select
              id="activity-select"
              value={formData.activityLevel}
              onChange={(e) => handleInputChange('activityLevel', e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            >
              <option value="sedentaire">Sédentaire (Pas d'exercice, travail de bureau)</option>
              <option value="leger">Légèrement actif (1-3 h sport / semaine)</option>
              <option value="modere">Modérément actif (3-5 h sport / semaine)</option>
              <option value="actif">Actif (6-7 h sport intense / semaine)</option>
              <option value="tres_actif">Extrêmement actif (Métier physique + entraînement)</option>
            </select>
          </div>

          {/* Objectif personnel */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">Votre Objectif de Santé</label>
            <div className="space-y-2">
              {[
                { id: 'perte_poids', title: 'Perte de poids / Sèche', desc: 'Déficit énergétique modéré pour réduire la masse grasse.' },
                { id: 'maintien', title: 'Recomposition / Maintien', desc: 'Stabiliser le poids tout en modifiant sa silhouette.' },
                { id: 'prise_muscle', title: 'Prise de masse musculaire', desc: 'Surplus énergétique contrôlé avec entraînement de force d\'appui.' }
              ].map((obj) => (
                <label
                  key={obj.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    formData.goal === obj.id
                      ? 'border-emerald-500 bg-emerald-50/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="goal"
                    value={obj.id}
                    checked={formData.goal === obj.id}
                    onChange={() => handleInputChange('goal', obj.id)}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="block text-sm font-medium text-slate-800">{obj.title}</span>
                    <span className="block text-xs text-slate-400 mt-0.5">{obj.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Bouton de sauvegarde */}
          <button
            type="submit"
            className={`w-full py-3 px-4 rounded-xl font-medium text-white flex items-center justify-center gap-2 transition-all ${
              isSaved
                ? 'bg-emerald-600 shadow-md'
                : 'bg-slate-800 hover:bg-slate-900 active:scale-98 shadow-sm'
            }`}
            id="save-profile-btn"
          >
            {isSaved ? (
              <>
                <Check className="w-5 h-5 text-emerald-200" /> Profil Mis à Jour !
              </>
            ) : (
              <>Enregistrer & Appliquer au Profil</>
            )}
          </button>
        </form>

        {/* Bloc IMC */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-50 rounded-lg text-slate-500">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Indice de Masse Corporelle</span>
              <span className="font-semibold text-slate-700 text-sm">IMC : <span className="text-emerald-700">{imc}</span></span>
            </div>
          </div>
          <span className={`px-2.5 py-1 text-xs border font-medium rounded-full ${imcInfo.color}`}>
            {imcInfo.label}
          </span>
        </div>
      </div>

      {/* Affichage des Résultats Métaboliques */}
      <div className="lg:col-span-7 space-y-6">
        {/* Métabolisme & Besoins */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800 mb-5 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600" /> Votre Profil Énergétique
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-xl relative overflow-hidden">
              <span className="text-xs text-slate-400 block font-medium">Métabolisme de Base (BMR)</span>
              <span className="text-2xl font-bold text-slate-700 mt-1 block">
                {results.bmr} <span className="text-xs font-normal text-slate-400">kcal/jour</span>
              </span>
              <p className="text-[10px] text-slate-400 mt-2">Énergie dépensée au repos absolu par vos fonctions vitales.</p>
              <div className="absolute right-2 bottom-2 text-slate-100/30">
                <Info className="w-10 h-10 stroke-[1.5]" />
              </div>
            </div>

            <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-xl relative overflow-hidden">
              <span className="text-xs text-slate-400 block font-medium">Dépense Totale (TDEE)</span>
              <span className="text-2xl font-bold text-slate-700 mt-1 block">
                {results.tdee} <span className="text-xs font-normal text-slate-400">kcal/jour</span>
              </span>
              <p className="text-[10px] text-slate-400 mt-2">Énergie consommée quotidiennement selon vos mouvements et activités.</p>
              <div className="absolute right-2 bottom-2 text-slate-100/30">
                <Flame className="w-10 h-10 stroke-[1.5]" />
              </div>
            </div>

            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl relative overflow-hidden">
              <span className="text-xs text-emerald-600 block font-medium">Objectif Journalier</span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                {results.targetCalories} <span className="text-xs font-normal text-emerald-500">kcal/jour</span>
              </span>
              <p className="text-[10px] text-emerald-600/70 mt-2">Cible calorique recommandée pour atteindre : <span className="font-semibold">{getGoalLabel(formData.goal)}</span>.</p>
              <div className="absolute right-2 bottom-2 text-emerald-100/50">
                <Dumbbell className="w-10 h-10 stroke-[1.5]" />
              </div>
            </div>
          </div>

          <div className="p-4 border-l-4 border-emerald-500 bg-slate-50 rounded-r-xl">
            <p className="text-xs text-slate-500 leading-relaxed">
              <strong>Conseil Pro :</strong> Pour atteindre votre objectif de <span className="font-medium text-emerald-700">{getGoalLabel(formData.goal).toLowerCase()}</span>, l'alimentation constitue le pilier majeur. Veillez à associer l'apport de {results.targetCalories} kcal recommandé ci-dessous à un programme d'entraînement adapté et structuré dans votre calendrier.
            </p>
          </div>
        </div>

        {/* Répartition des Macronutriments */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-full">
          <h3 className="text-lg font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" /> Cible des Macronutriments
          </h3>

          <div className="space-y-6">
            {/* Protéines */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  Protéines (Bâtisseur des muscles)
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {results.macros.proteins} g <span className="text-xs font-normal text-slate-400">({results.macros.proteins * 4} kcal)</span>
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((results.macros.proteins * 4 / results.targetCalories) * 100 * 2, 100)}%` }}
                  transition={{ duration: 1 }}
                  className="bg-red-500 h-full rounded-full"
                ></motion.div>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Recommandé : ~{formData.goal === 'perte_poids' ? '2.0' : formData.goal === 'prise_muscle' ? '2.2' : '1.6'}g / kg pour soutenir votre métabolisme.</p>
            </div>

            {/* Glucides */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  Glucides (Énergie d'entraînement)
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {results.macros.carbs} g <span className="text-xs font-normal text-slate-400">({results.macros.carbs * 4} kcal)</span>
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((results.macros.carbs * 4 / results.targetCalories) * 100 * 1.5, 100)}%` }}
                  transition={{ duration: 1 }}
                  className="bg-amber-500 h-full rounded-full"
                ></motion.div>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Carburant prioritaire pour optimiser votre force musculaire et vos séances de cardio.</p>
            </div>

            {/* Lipides */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                  Lipides / Graisses saines
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {results.macros.lipids} g <span className="text-xs font-normal text-slate-400">({results.macros.lipids * 9} kcal)</span>
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((results.macros.lipids * 9 / results.targetCalories) * 100 * 2, 100)}%` }}
                  transition={{ duration: 1 }}
                  className="bg-blue-500 h-full rounded-full"
                ></motion.div>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Essentiels pour la régulation hormonale et l'assimilation des vitamines.</p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
            <div>
              <span className="text-xs text-slate-400 font-medium block">Protéines</span>
              <span className="text-sm font-bold text-red-600 block">{Math.round((results.macros.proteins * 4 / results.targetCalories) * 100)}%</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium block">Glucides</span>
              <span className="text-sm font-bold text-amber-600 block">{Math.round((results.macros.carbs * 4 / results.targetCalories) * 100)}%</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium block">Lipides</span>
              <span className="text-sm font-bold text-blue-600 block">{Math.round((results.macros.lipids * 9 / results.targetCalories) * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
