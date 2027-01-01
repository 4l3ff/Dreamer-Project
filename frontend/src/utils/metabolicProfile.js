export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentário', factor: 1.2 },
  { id: 'light', label: 'Levemente ativo', factor: 1.375 },
  { id: 'moderate', label: 'Moderadamente ativo', factor: 1.55 },
  { id: 'high', label: 'Muito ativo', factor: 1.725 },
  { id: 'veryHigh', label: 'Extremamente ativo', factor: 1.9 },
];

export const DEFAULT_NUTRITION_SETTINGS = {
  activity: '', goal: 'maintain', adjustment: '', intensity: 'light', protein: 20, carbs: 50, fat: 30,
};

export const nutritionSettingsFor = settings => ({
  ...DEFAULT_NUTRITION_SETTINGS,
  ...settings,
  ...(settings && !settings.intensity && Number(settings.adjustment) > 0 ? { intensity: 'custom' } : {}),
});

export const ADJUSTMENT_LEVELS = [
  { id: 'light', label: 'Leve', percent: 10 },
  { id: 'moderate', label: 'Moderado', percent: 15 },
  { id: 'custom', label: 'Personalizado' },
];

export const calculateAdjustment = (settings, tdee) => {
  if (settings.goal === 'maintain') return 0;
  const level = ADJUSTMENT_LEVELS.find(item => item.id === settings.intensity);
  const magnitude = level?.percent ? (tdee ? tdee * level.percent / 100 : 0) : Number(settings.adjustment);
  return Number.isFinite(magnitude) && magnitude > 0 ? magnitude * (settings.goal === 'deficit' ? -1 : 1) : null;
};

export const macroDistribution = settings => {
  const values = ['protein', 'carbs', 'fat'].map(key => Number(settings[key]) || 0);
  const total = values.reduce((sum, value) => sum + value, 0);
  return { total, remaining: 100 - total };
};

export const ageFromBirthDate = (birthDate, today = new Date()) => {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  if (!Number.isFinite(date.getTime())) return null;
  let age = today.getFullYear() - date.getFullYear();
  if (today.getMonth() < date.getMonth()
    || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())) age -= 1;
  return age >= 0 ? age : null;
};

export const latestMeasurement = (measurements, field) => [...(measurements || [])]
  .filter(item => Number.isFinite(Number(item[field])) && Number(item[field]) > 0)
  .sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null;

export const calculateMetabolicProfile = (profile, measurements, today = new Date()) => {
  const settings = nutritionSettingsFor(profile?.nutritionSettings);
  const age = ageFromBirthDate(profile?.birthDate, today);
  const weight = Number(latestMeasurement(measurements, 'weight')?.weight);
  const height = Number(profile?.height);
  const bmi = weight > 0 && height > 0 ? weight / ((height / 100) ** 2) : null;
  const activity = ACTIVITY_LEVELS.find(item => item.id === settings.activity);
  const adult = age !== null && age >= 19;
  const validSex = ['male', 'female'].includes(profile?.sex);
  const resting = adult && validSex && weight > 0 && height > 0
    ? 10 * weight + 6.25 * height - 5 * age + (profile.sex === 'male' ? 5 : -161) : null;
  const tdee = resting > 0 && activity ? resting * activity.factor : null;
  const signedAdjustment = calculateAdjustment(settings, tdee);
  const goal = tdee && signedAdjustment !== null ? tdee + signedAdjustment : null;
  const validMacros = [settings.protein, settings.carbs, settings.fat].every(value => Number.isFinite(Number(value)) && Number(value) > 0)
    && Math.abs(Number(settings.protein) + Number(settings.carbs) + Number(settings.fat) - 100) < 0.001;
  return {
    settings, age, weight: weight || null, height: height || null, bmi, adult, resting, tdee,
    goal: goal > 0 ? goal : null, adjustment: signedAdjustment,
    protein: goal > 0 && validMacros ? goal * Number(settings.protein) / 100 / 4 : null,
    carbs: goal > 0 && validMacros ? goal * Number(settings.carbs) / 100 / 4 : null,
    fat: goal > 0 && validMacros ? goal * Number(settings.fat) / 100 / 9 : null,
    fiber: goal > 0 ? goal * 14 / 1000 : null,
    water: adult && validSex ? (profile.sex === 'male' ? 3.7 : 2.7) : null,
  };
};
