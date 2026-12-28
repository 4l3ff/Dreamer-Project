import React, { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';
import { initDB, getAllItems, updateItem, removeLegacyExerciseMedia } from '../utils/db';
import { createMuscleLookup, fillSnapshotMuscles } from '../utils/catalogMuscles';
import { applyCatalogMedia } from '../utils/catalogMedia';

const AppContext = createContext();
const ACTIVE_WORKOUT_STORAGE_KEY = 'dreamer.activeWorkout';

const readStoredActiveWorkout = () => {
  try {
    const serializedWorkout = window.localStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY);
    if (!serializedWorkout) return null;

    const workout = JSON.parse(serializedWorkout);
    if (
      !workout
      || typeof workout !== 'object'
      || typeof workout.id !== 'string'
      || typeof workout.startTime !== 'string'
      || !Array.isArray(workout.exercises)
    ) {
      throw new Error('O treino salvo possui um formato inválido.');
    }
    return workout;
  } catch (error) {
    console.error('Não foi possível restaurar o treino em andamento:', error);
    return null;
  }
};

export const DEFAULT_USER_PREFERENCES = {
  firstDayOfWeek: 'monday',
  defaultRestEnabled: false,
  defaultRestTime: 60,
  notificationsEnabled: false,
  notificationsSoundEnabled: true,
};

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [folders, setFolders] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [restoredActiveWorkout] = useState(readStoredActiveWorkout);
  const [activeWorkout, setActiveWorkoutState] = useState(restoredActiveWorkout);
  const activeWorkoutRef = useRef(restoredActiveWorkout);
  const [routineDraft, setRoutineDraft] = useState(null);

  const setActiveWorkout = useCallback((workoutOrUpdater) => {
    const nextWorkout = typeof workoutOrUpdater === 'function'
      ? workoutOrUpdater(activeWorkoutRef.current)
      : workoutOrUpdater;
    activeWorkoutRef.current = nextWorkout;
    try {
      if (nextWorkout) {
        window.localStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(nextWorkout));
      } else {
        window.localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
      }
    } catch (error) {
      console.error('Não foi possível salvar o treino em andamento:', error);
    }
    setActiveWorkoutState(nextWorkout);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        await initDB();
        await loadData();
      } catch (error) {
        console.error('Error initializing DB:', error);
        if (isMounted) {
          setDbError(error.message || 'Não foi possível carregar seus dados.');
        }
        return;
      }

      if (isMounted) {
        setDbError(null);
        setDbReady(true);
      }
    };
    init();

    return () => {
      isMounted = false;
    };
  }, []);

  const loadData = async () => {
    const profiles = await getAllItems('userProfile');
    const storedProfile = profiles[0];
    const profile = {
      ...(storedProfile || {
        id: 'main',
        name: 'Usuário',
        weight: 70,
        height: 170,
        birthDate: null,
        photo: null,
      }),
      preferences: {
        ...DEFAULT_USER_PREFERENCES,
        ...(storedProfile?.preferences || {}),
      },
    };
    if (!storedProfile || !storedProfile.preferences) {
      await updateItem('userProfile', profile);
    }

    const [workoutsData, routinesData, storedExercises, foldersData, measurementsData] = await Promise.all([
      getAllItems('workouts'),
      getAllItems('routines'),
      getAllItems('exercises'),
      getAllItems('folders'),
      getAllItems('measurements'),
    ]);
    const exercisesData = storedExercises.map(applyCatalogMedia);

    const currentWorkout = activeWorkoutRef.current;
    if (Array.isArray(currentWorkout?.exercises)) {
      const lookup = createMuscleLookup(exercisesData);
      const exercises = currentWorkout.exercises.map(exercise =>
        fillSnapshotMuscles(removeLegacyExerciseMedia(exercise), lookup));
      if (exercises.some((exercise, index) => exercise !== currentWorkout.exercises[index])) {
        setActiveWorkout({ ...currentWorkout, exercises });
      }
    }

    const sortedMeasurements = measurementsData.sort((a, b) => new Date(b.date) - new Date(a.date));
    const latestWeightMeasurement = sortedMeasurements.find(measurement => (
      measurement.weight !== null
      && measurement.weight !== undefined
      && measurement.weight !== ''
      && Number.isFinite(Number(measurement.weight))
      && Number(measurement.weight) > 0
    ));
    setUserProfile(latestWeightMeasurement
      ? { ...profile, weight: Number(latestWeightMeasurement.weight) }
      : profile);
    setWorkouts(workoutsData.sort((a, b) => new Date(b.date) - new Date(a.date)));
    setRoutines(routinesData);
    setExercises(exercisesData);
    setFolders(foldersData);
    setMeasurements(sortedMeasurements);
  };

  const refreshData = async () => {
    await loadData();
  };

  return (
    <AppContext.Provider
      value={{
        dbReady,
        dbError,
        userProfile,
        setUserProfile,
        workouts,
        routines,
        exercises,
        folders,
        measurements,
        activeWorkout,
        activeWorkoutRestored: Boolean(restoredActiveWorkout),
        setActiveWorkout,
        routineDraft,
        setRoutineDraft,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
