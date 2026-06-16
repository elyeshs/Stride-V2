import React, { useState, useMemo } from 'react';
import { WeightEntry } from '../types';
import { Plus, Trash2, TrendingDown, Target, HelpCircle, Activity, ChevronRight, Calendar, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface WeightTrackerProps {
  weightEntries: WeightEntry[];
  onAddWeight: (weight: number, date: string) => void;
  onDeleteWeight: (id: string) => void;
  heightCm: number; // Taille en cm du profil pour l'IMC dynamique
  targetWeight?: number;
  onSetTargetWeight?: (weight: number) => void;
}

export default function WeightTracker({
  weightEntries,
  onAddWeight,
  onDeleteWeight,
  heightCm,
  targetWeight = 70,
  onSetTargetWeight,
}: WeightTrackerProps) {
  const [newWeight, setNewWeight] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [goalWeightInput, setGoalWeightInput] = useState(targetWeight.toString());
  const [isUpdatingGoal, setIsUpdatingGoal] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; val: number; date: string } | null>(null);

  // Trier les entrées par date
  const sortedEntries = useMemo(() => {
    return [...weightEntries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [weightEntries]);

  // Statistiques de poids
  const stats = useMemo(() => {
    if (sortedEntries.length === 0) return { current: 0, min: 0, max: 0, diff: 0, direction: 'stable' };
    const current = sortedEntries[sortedEntries.length - 1].weight;
    const initial = sortedEntries[0].weight;
    const weights = sortedEntries.map((e) => e.weight);
    const min = Math.min(...weights);
    const max = Math.max(...weights);
    const diff = current - initial;
    const direction = diff < 0 ? 'down' : diff > 0 ? 'up' : 'stable';

    return { current, min, max, diff: Math.abs(diff), direction };
  }, [sortedEntries]);

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weightVal = parseFloat(newWeight);
    if (!isNaN(weightVal) && weightVal > 0 && newDate) {
      onAddWeight(weightVal, newDate);
      setNewWeight('');
    }
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(goalWeightInput);
    if (!isNaN(val) && val > 0 && onSetTargetWeight) {
      onSetTargetWeight(val);
      setIsUpdatingGoal(false);
    }
  };

  // Calcul du tracé SVG pour le graphique
  const chartData = useMemo(() => {
    if (sortedEntries.length < 2) return null;

    // Dimensions fixes du viewBox SVG
    const width = 600;
    const height = 300;
    const padding = 40;

    const dates = sortedEntries.map((e) => new Date(e.date).getTime());
    const minTime = Math.min(...dates);
    const maxTime = Math.max(...dates);
    const timeRange = maxTime - minTime || 86400000; // éviter div par 0

    const weights = sortedEntries.map((e) => e.weight);
    if (targetWeight) {
      weights.push(targetWeight);
    }
    const minW = Math.min(...weights) - 2;
    const maxW = Math.max(...weights) + 2;
    const wRange = maxW - minW || 1;

    // Projection vers les coordonnées graphiques
    const points = sortedEntries.map((e) => {
      const t = new Date(e.date).getTime();
      const x = padding + ((t - minTime) / timeRange) * (width - padding * 2);
      const y = height - padding - ((e.weight - minW) / wRange) * (height - padding * 2);
      return { x, y, val: e.weight, date: e.date };
    });

    // Générer la ligne lissée (cubic-bezier) ou simple polyline
    let pathD = '';
    if (points.length > 0) {
      pathD = `M ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        const xc = (points[i - 1].x + points[i].x) / 2;
        const yc = (points[i - 1].y + points[i].y) / 2;
        pathD += ` Q ${points[i - 1].x} ${points[i - 1].y}, ${xc} ${yc} T ${points[i].x} ${points[i].y}`;
      }
    }

    // Ligne d'objectif
    let targetY = 0;
    if (targetWeight) {
      targetY = height - padding - ((targetWeight - minW) / wRange) * (height - padding * 2);
    }

    return { points, pathD, targetY, width, height, padding, minW, maxW };
  }, [sortedEntries, targetWeight]);

  // IMC actuel
  const heightMeters = heightCm / 100;
  const currentImc = stats.current > 0 && heightMeters > 0 ? (stats.current / (heightMeters * heightMeters)).toFixed(1) : '—';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="weight-tracker-container">
      {/* Colonne de gauche : Saisie et Stats rapides */}
      <div className="lg:col-span-4 space-y-6">
        {/* Ajouter une pesée */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="add-weight-card">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" id="plus-weight-icon" /> Nouvelle Pesée
          </h3>
          <form onSubmit={handleWeightSubmit} className="space-y-4">
            <div>
              <label htmlFor="weight-input-field" className="block text-xs font-semibold text-slate-500 mb-1">Date</label>
              <div className="relative">
                <input
                  id="weight-input-field"
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label htmlFor="weight-kg-input" className="block text-xs font-semibold text-slate-500 mb-1">Poids (kg)</label>
              <div className="flex gap-2">
                <input
                  id="weight-kg-input"
                  type="number"
                  step="0.1"
                  min="30"
                  max="250"
                  required
                  placeholder="Ex: 74.5"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-xl transition-all shadow-sm active:scale-95"
                >
                  Ajouter
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Objectif de Poids */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-4 h-4 text-emerald-600" /> Objectif Personnel
            </h3>
            {!isUpdatingGoal ? (
              <button
                onClick={() => setIsUpdatingGoal(true)}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                id="edit-weight-goal-btn"
              >
                Modifier
              </button>
            ) : null}
          </div>

          {isUpdatingGoal ? (
            <form onSubmit={handleGoalSubmit} className="flex gap-2 items-center">
              <input
                type="number"
                step="0.1"
                min="30"
                max="250"
                value={goalWeightInput}
                onChange={(e) => setGoalWeightInput(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                id="goal-weight-edit"
                autoFocus
                required
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-xl hover:bg-emerald-700"
              >
                Valider
              </button>
              <button
                type="button"
                onClick={() => {
                  setGoalWeightInput(targetWeight.toString());
                  setIsUpdatingGoal(false);
                }}
                className="text-xs text-slate-400 font-medium px-2 py-1.5"
              >
                Annuler
              </button>
            </form>
          ) : (
            <div>
              <span className="text-3xl font-extrabold text-slate-700">
                {targetWeight} <span className="text-xs font-normal text-slate-400">kg</span>
              </span>
              <p className="text-xs text-slate-400 mt-2">
                {stats.current > 0 ? (
                  stats.current > targetWeight ? (
                    <span>Encore <strong className="text-orange-600">{(stats.current - targetWeight).toFixed(1)} kg</strong> à perdre pour atteindre votre cible.</span>
                  ) : stats.current < targetWeight ? (
                    <span>Encore <strong className="text-blue-600">{(targetWeight - stats.current).toFixed(1)} kg</strong> à acquérir pour atteindre votre cible.</span>
                  ) : (
                    <span className="text-emerald-600 font-medium">Objectif atteint ! Félicitations ! 🎉</span>
                  )
                ) : (
                  'Entrez votre poids actuel pour suivre la distance restante.'
                )}
              </p>
            </div>
          )}
        </div>

        {/* Bloc IMC Dynamique */}
        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
          <div className="flex gap-3 items-center">
            <div className="p-2 bg-emerald-100/50 text-emerald-700 rounded-lg">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium block">Indice de Masse Corporelle</span>
              <span className="text-xl font-bold text-slate-700">IMC : {currentImc}</span>
            </div>
          </div>
          {stats.current > 0 ? (
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              Basé sur votre taille déclarée de <strong className="text-slate-700">{heightCm} cm</strong> et votre dernier pesé de <strong className="text-slate-700">{stats.current} kg</strong>.
            </p>
          ) : (
            <p className="text-xs text-slate-400 mt-2">Veuillez entrer une pesée pour mettre à jour l'IMC.</p>
          )}
        </div>
      </div>

      {/* Colonne de droite : Graphique et historique */}
      <div className="lg:col-span-8 space-y-6">
        {/* Graphique de Poids */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="weight-chart-region">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-emerald-600" /> Courbe d'Évolution
              </h3>
              <p className="text-xs text-slate-400">Progression temporelle de vos bilans de pesée corporelle</p>
            </div>

            {weightEntries.length > 0 && (
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-400">Sensation :</span>
                {stats.direction === 'down' ? (
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                    Baisse (-{stats.diff.toFixed(1)} kg)
                  </span>
                ) : stats.direction === 'up' ? (
                  <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                    Hausse (+{stats.diff.toFixed(1)} kg)
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-full">
                    Stable
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Condition : Pas assez d'entrées */}
          {sortedEntries.length < 2 ? (
            <div className="h-[250px] bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center p-6 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-700 mb-1">Pas assez de données de pesée</p>
              <p className="text-xs text-slate-400 max-w-[320px]">
                Pour tracer une courbe d'évolution dynamique, saisissez au moins <strong>deux pesées</strong> à des dates différentes.
              </p>
            </div>
          ) : (
            <div className="relative">
              {chartData && (
                <>
                  <svg
                    viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                    className="w-full h-[250px] overflow-visible"
                    id="weight-svg-chart"
                  >
                    <defs>
                      <linearGradient id="weight-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Grille horizontale (Arrière-plan) */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                      const yVal = chartData.padding + ratio * (chartData.height - chartData.padding * 2);
                      const weightAtY = chartData.maxW - ratio * (chartData.maxW - chartData.minW);
                      return (
                        <g key={idx}>
                          <line
                            x1={chartData.padding}
                            y1={yVal}
                            x2={chartData.width - chartData.padding}
                            y2={yVal}
                            stroke="#f1f5f9"
                            strokeWidth="1"
                          />
                          <text
                            x={chartData.padding - 8}
                            y={yVal + 3}
                            textAnchor="end"
                            fontSize="9"
                            fill="#94a3b8"
                            className="font-mono text-[9px]"
                          >
                            {weightAtY.toFixed(1)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Ligne d'objectif pointillée */}
                    {targetWeight && (
                      <g>
                        <line
                          x1={chartData.padding}
                          y1={chartData.targetY}
                          x2={chartData.width - chartData.padding}
                          y2={chartData.targetY}
                          stroke="#10b981"
                          strokeWidth="1.2"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={chartData.width - chartData.padding + 5}
                          y={chartData.targetY + 3}
                          fontSize="9"
                          fill="#059669"
                          fontWeight="bold"
                          className="font-mono text-[9px]"
                        >
                          Cible
                        </text>
                      </g>
                    )}

                    {/* Ombrage dégradé sous la courbe */}
                    {chartData.points.length > 0 && (
                      <path
                        d={`${chartData.pathD} L ${chartData.points[chartData.points.length - 1].x} ${chartData.height - chartData.padding} L ${chartData.points[0].x} ${chartData.height - chartData.padding} Z`}
                        fill="url(#weight-gradient)"
                      />
                    )}

                    {/* Courbe principale */}
                    <path
                      d={chartData.pathD}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Cercles de points de pesée */}
                    {chartData.points.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r="4"
                        fill="#ffffff"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() => setHoveredPoint(pt)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                    ))}
                  </svg>

                  {/* Tooltip interactif */}
                  {hoveredPoint && (
                    <div
                      className="absolute bg-slate-800 text-white rounded-lg p-2 text-xs shadow-lg flex flex-col pointer-events-none"
                      style={{
                        left: `${(hoveredPoint.x / 600) * 100}%`,
                        top: `${(hoveredPoint.y / 300) * 100 - 24}%`,
                        transform: 'translate(-50%, -100%)',
                      }}
                    >
                      <span className="font-semibold">{hoveredPoint.val} kg</span>
                      <span className="text-[9px] text-slate-300">
                        {new Date(hoveredPoint.date).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Historique des pesées */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="weight-history-area">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" /> Historique des Pesées
          </h3>

          {weightEntries.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">Aucun enregistrement de poids pour le moment.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Date de pesée</th>
                    <th className="py-3 px-4">Poids enregistré</th>
                    <th className="py-3 px-4 text-center">Évolution</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm text-slate-600">
                  {[...sortedEntries].reverse().map((entry, idx, arr) => {
                    // Calcul d'évolution par rapport au précédent chronologique
                    let changePercent = null;
                    let changeVal = 0;
                    if (idx < arr.length - 1) {
                      const nextChrono = arr[idx + 1]; // Dans la liste renversée, le suivant est l'élément plus ancien
                      changeVal = entry.weight - nextChrono.weight;
                    }

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3 px-4 font-medium text-slate-700">
                          {new Date(entry.date).toLocaleDateString('fr-FR', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">
                          {entry.weight} kg
                        </td>
                        <td className="py-3 px-4 text-center">
                          {idx === arr.length - 1 ? (
                            <span className="text-xs text-slate-400 italic">Pesée initiale</span>
                          ) : changeVal > 0 ? (
                            <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
                              +{changeVal.toFixed(1)} kg
                            </span>
                          ) : changeVal < 0 ? (
                            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                              {changeVal.toFixed(1)} kg
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 bg-slate-50 px-2 px-0.5 rounded-full">
                              =
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => onDeleteWeight(entry.id)}
                            className="p-1 px-2.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                            title="Supprimer cette pesée"
                            id={`trash-weight-${entry.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
