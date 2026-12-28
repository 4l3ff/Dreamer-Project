import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createBrowserRouter, RouterProvider, Routes, Route, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AppProvider, useApp } from './contexts/AppContext';
import { Toaster } from './components/ui/sonner';
import { Clock3, Dumbbell, Play, Trash2 } from 'lucide-react';
import { calculateVolume } from './utils/calculations';
import { LocalNotifications } from '@capacitor/local-notifications';
import { toast } from 'sonner';
import { REST_NOTIFICATION_ID } from './utils/restNotifications';
import '@/App.css';

// Pages
import Home from './pages/Home';
import Treino from './pages/Treino';
import Profile from './pages/Profile';
import ActiveWorkout from './pages/ActiveWorkout';
import NewRoutine from './pages/NewRoutine';
import ExerciseLibrary from './pages/ExerciseLibrary';
import NewMeasurement from './pages/NewMeasurement';
import EditProfile from './pages/EditProfile';
import MetabolicProfile from './pages/MetabolicProfile';
import PersonalRecords from './pages/PersonalRecords';
import Settings from './pages/Settings';
import FolderManagement from './pages/FolderManagement';
import WorkoutDetails from './pages/WorkoutDetails';
import ExerciseDetails from './pages/ExerciseDetails';
import RestTimerManager from './components/RestTimerManager';
import WorkoutStatusDot from './components/WorkoutStatusDot';

const ActiveWorkoutMiniPlayer = () => {
  const { activeWorkout, setActiveWorkout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!activeWorkout?.startTime) return undefined;
    const updateElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.startTime).getTime()) / 1000)));
    };
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeWorkout?.startTime]);

  if (!activeWorkout || location.pathname === '/treino/ativo') return null;

  const isMainTab = ['/', '/treino', '/perfil'].includes(location.pathname);
  const duration = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')}`;
  const volume = calculateVolume(activeWorkout.exercises || []);
  const restSeconds = activeWorkout.restEndsAt
    ? Math.max(0, Math.ceil((activeWorkout.restEndsAt - Date.now()) / 1000))
    : activeWorkout.restTimer || 0;
  const restDuration = `${Math.floor(restSeconds / 60)}:${String(restSeconds % 60).padStart(2, '0')}`;

  const cancelWorkout = async () => {
    if (!window.confirm('Cancelar e apagar o treino em andamento? O progresso não poderá ser recuperado.')) return;

    let notificationError = null;
    if (Capacitor.isNativePlatform()) {
      try {
        await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION_ID }] });
      } catch (error) {
        notificationError = error;
        console.error('Não foi possível cancelar a notificação do treino:', error);
      }
    }
    setActiveWorkout(null);
    if (notificationError) {
      toast.error('Treino cancelado, mas não foi possível cancelar a notificação de descanso');
    } else {
      toast.success('Treino cancelado');
    }
  };

  return (
    <div
      className={`workout-mini-player fixed left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-[26rem] -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-blue-400/20 bg-gradient-to-r from-[#1b2638] to-[#171b25] px-2.5 py-2 shadow-[0_12px_35px_rgba(0,0,0,0.55)] transition hover:border-blue-400/40 ${
        isMainTab ? 'bottom-[76px]' : 'bottom-4'
      }`}
    >
      <button
        type="button"
        onClick={() => navigate('/treino/ativo', { state: { resume: true } })}
        aria-label={`Retomar treino ${activeWorkout.name}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1 py-0.5 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500 text-white shadow-lg shadow-blue-900/30">
          <Dumbbell size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <WorkoutStatusDot />
            <span className="truncate text-sm font-semibold text-white">{activeWorkout.name || 'Treino em andamento'}</span>
          </span>
          <span className="mt-0.5 flex items-center gap-3 text-[11px] text-gray-400">
            <span className="inline-flex items-center gap-1"><Clock3 size={12} />{duration}</span>
            <span>{volume.toLocaleString('pt-BR')} kg</span>
            {activeWorkout.isResting && restSeconds > 0 && (
              <span className="inline-flex items-center gap-1 text-blue-300">
                <Clock3 size={12} />{restDuration}
              </span>
            )}
          </span>
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-blue-300">
          <Play size={15} fill="currentColor" />
        </span>
      </button>
      <button
        type="button"
        onClick={cancelWorkout}
        aria-label="Cancelar e apagar treino em andamento"
        title="Cancelar treino"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-red-500/10 hover:text-red-300"
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
};

const AppContent = () => {
  const { dbReady, dbError, activeWorkout, activeWorkoutRestored } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const scrollPositions = useRef(new Map());
  const restorationHandled = useRef(false);

  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const scrollToEnd = sessionStorage.getItem('dreamer.scrollToEnd') === location.pathname;
    if (scrollToEnd) sessionStorage.removeItem('dreamer.scrollToEnd');
    const top = scrollToEnd ? document.documentElement.scrollHeight
      : navigationType === 'POP' ? (scrollPositions.current.get(location.key) || 0) : 0;
    window.scrollTo(0, top);
    const remember = () => scrollPositions.current.set(location.key, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [location.key, navigationType]);

  useEffect(() => {
    if (!dbReady || restorationHandled.current) return;
    restorationHandled.current = true;
    if (activeWorkoutRestored && activeWorkout && location.pathname === '/') {
      navigate('/treino/ativo', { replace: true, state: { resume: true } });
    }
  }, [dbReady, activeWorkout, activeWorkoutRestored, location.pathname, navigate]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let isMounted = true;
    let backButtonListener;
    CapacitorApp.addListener('backButton', () => {
      const path = location.pathname;
      const mainTabs = ['/', '/treino', '/perfil'];
      if (document.querySelector('[role="dialog"][data-state="open"]')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return;
      }
      if (window.history.state?.idx > 0 && !mainTabs.includes(path)) {
        navigate(-1);
        return;
      }

      if (mainTabs.includes(path)) {
        CapacitorApp.minimizeApp().catch(error => {
          console.error('Não foi possível minimizar o app:', error);
        });
        return;
      }

      if (path.startsWith('/exercicios/')) {
        navigate('/exercicios');
      } else if (path === '/exercicios' && location.state?.fromRoutine) {
        const routineId = location.state.routineData?.id;
        navigate(routineId ? `/rotina/${routineId}` : '/rotina/nova');
      } else if (path.startsWith('/perfil/') || path.startsWith('/medicoes/')) {
        navigate('/perfil');
      } else if (path.startsWith('/rotina/') || path.startsWith('/treino/')) {
        navigate('/treino');
      } else if (path === '/configuracoes') {
        navigate('/perfil');
      } else {
        navigate('/treino');
      }
    }).then(listener => {
      if (isMounted) backButtonListener = listener;
      else listener.remove();
    }).catch(error => {
      console.error('Não foi possível registrar o botão voltar do Android:', error);
    });

    return () => {
      isMounted = false;
      if (backButtonListener) backButtonListener.remove();
    };
  }, [location.pathname, location.state, navigate]);

  return (
    <div className="App">
      <div style={{ paddingBottom: activeWorkout && location.pathname !== '/treino/ativo' ? '96px' : 0 }}>
      {dbReady ? (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/treino" element={<Treino />} />
          <Route path="/treino/ativo" element={<ActiveWorkout />} />
          <Route path="/treino/:id" element={<WorkoutDetails />} />
          <Route path="/rotina/nova" element={<NewRoutine />} />
          <Route path="/rotina/:id" element={<NewRoutine />} />
          <Route path="/exercicios" element={<ExerciseLibrary />} />
          <Route path="/exercicios/:id" element={<ExerciseDetails />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/perfil/editar" element={<EditProfile />} />
          <Route path="/perfil/metabolismo" element={<MetabolicProfile />} />
          <Route path="/perfil/recordes" element={<PersonalRecords />} />
          <Route path="/medicoes/nova" element={<NewMeasurement />} />
          <Route path="/medicoes/:id" element={<NewMeasurement />} />
          <Route path="/configuracoes" element={<Settings />} />
          <Route path="/pastas" element={<FolderManagement />} />
        </Routes>
      ) : (
        <main className="min-h-screen bg-[#0a0a0b] text-white flex flex-col items-center justify-center px-6 text-center">
          <h1 className="text-2xl font-bold mb-2">
            {dbError ? 'Não foi possível abrir seus dados' : 'Carregando seus dados...'}
          </h1>
          {dbError && (
            <>
              <p className="text-gray-400 mb-5">{dbError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-600"
              >
                Tentar novamente
              </button>
            </>
          )}
        </main>
      )}
      </div>
      <ActiveWorkoutMiniPlayer />
      {dbReady && <RestTimerManager />}
      <Toaster richColors position="top-center" />
    </div>
  );
};

const router = createBrowserRouter([{ path: '*', element: <AppContent /> }]);

function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  );
}

export default App;
