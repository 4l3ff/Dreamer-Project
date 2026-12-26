import React, { createContext, useState, useEffect, useContext } from 'react';
import { initDB, getAllItems, updateItem } from '../utils/db';

const AppContext = createContext();

export const DEFAULT_USER_PREFERENCES = {
  firstDayOfWeek: 'monday',
  defaultRestEnabled: false,
  defaultRestTime: 60,
  notificationsEnabled: false,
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
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [routineDraft, setRoutineDraft] = useState(null);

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

    setUserProfile(profile);

    const [workoutsData, routinesData, exercisesData, foldersData, measurementsData] = await Promise.all([
      getAllItems('workouts'),
      getAllItems('routines'),
      getAllItems('exercises'),
      getAllItems('folders'),
      getAllItems('measurements'),
    ]);

    setWorkouts(workoutsData.sort((a, b) => new Date(b.date) - new Date(a.date)));
    setRoutines(routinesData);
    setExercises(exercisesData);
    setFolders(foldersData);
    setMeasurements(measurementsData.sort((a, b) => new Date(b.date) - new Date(a.date)));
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