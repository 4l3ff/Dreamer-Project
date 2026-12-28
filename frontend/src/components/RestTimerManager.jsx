import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '../contexts/AppContext';
import { ensureRestNotificationChannel, REST_NOTIFICATION_ID } from '../utils/restNotifications';

const RestTimerManager = () => {
  const { activeWorkout, setActiveWorkout, userProfile } = useApp();
  const location = useLocation();
  const audioContextRef = useRef(null);
  const completedTimerRef = useRef(null);
  const notificationRequestRef = useRef(0);
  const notificationQueueRef = useRef(Promise.resolve());
  const isNative = Capacitor.isNativePlatform();
  const notificationsEnabled = userProfile?.preferences?.notificationsEnabled === true;
  const soundEnabled = userProfile?.preferences?.notificationsSoundEnabled !== false;
  const soundUri = userProfile?.preferences?.restSoundUri;
  const soundChannelId = userProfile?.preferences?.restSoundChannelId;
  const soundName = userProfile?.preferences?.restSoundName;
  const restEndsAt = activeWorkout?.restEndsAt;
  const isResting = activeWorkout?.isResting === true;
  const timerKey = restEndsAt ? `${activeWorkout?.id}:${restEndsAt}` : null;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.AudioContext) return undefined;

    const unlockAudio = () => {
      if (!audioContextRef.current) audioContextRef.current = new window.AudioContext();
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(error => {
          console.error('Não foi possível habilitar o áudio do descanso:', error);
        });
      }
    };

    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  useEffect(() => {
    const requestId = ++notificationRequestRef.current;
    if (!isNative) return undefined;

    const syncNotification = async () => {
      try {
        const timerHasElapsed = !isResting && restEndsAt && Number(restEndsAt) <= Date.now();
        if (notificationsEnabled && timerHasElapsed) return;
        if (!notificationsEnabled || !isResting || !restEndsAt || Number(restEndsAt) <= Date.now()) {
          await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION_ID }] });
          return;
        }

        await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION_ID }] });
        const platform = Capacitor.getPlatform();
        const channelId = platform === 'android'
          ? await ensureRestNotificationChannel(soundEnabled, {
            restSoundUri: soundUri,
            restSoundChannelId: soundChannelId,
            restSoundName: soundName,
          })
          : undefined;
        let exactAlarmGranted = false;
        if (platform === 'android') {
          try {
            const { exact_alarm: exactAlarm } = await LocalNotifications.checkExactNotificationSetting();
            exactAlarmGranted = exactAlarm === 'granted';
          } catch (error) {
            console.error('Não foi possível verificar a permissão de alarmes exatos:', error);
          }
        }

        if (requestId !== notificationRequestRef.current) return;

        await LocalNotifications.schedule({
          notifications: [{
            id: REST_NOTIFICATION_ID,
            foreground: true,
            title: 'Descanso finalizado',
            body: 'Pronto para a próxima série.',
            ...(channelId ? { channelId } : {}),
            ...(platform === 'ios' && soundEnabled ? { sound: 'default' } : {}),
            schedule: {
              at: new Date(Number(restEndsAt)),
              allowWhileIdle: true,
            },
            ...(platform === 'android' ? {
              isExactNotification: exactAlarmGranted,
              isExactMandatory: false,
            } : {}),
          }],
        });
      } catch (error) {
        console.error('Não foi possível programar a notificação de descanso:', error);
        toast.error('Não foi possível programar a notificação de descanso');
      }
    };

    // Serialize native operations when a rest duration changes rapidly.
    notificationQueueRef.current = notificationQueueRef.current.then(() => {
      if (requestId === notificationRequestRef.current) return syncNotification();
      return undefined;
    });
    return undefined;
  }, [isNative, notificationsEnabled, isResting, restEndsAt, soundEnabled, soundUri, soundChannelId, soundName]);

  useEffect(() => {
    if (!isResting || !restEndsAt || !timerKey) {
      completedTimerRef.current = null;
      return undefined;
    }

    let timeoutId;
    const checkRestTimer = () => {
      const remainingSeconds = Math.max(0, Math.ceil((Number(restEndsAt) - Date.now()) / 1000));
      if (remainingSeconds > 0) {
        timeoutId = window.setTimeout(checkRestTimer, Math.min(1000, remainingSeconds * 1000));
        return;
      }

      if (completedTimerRef.current === timerKey) return;
      completedTimerRef.current = timerKey;
      setActiveWorkout(currentWorkout => {
        if (
          !currentWorkout?.isResting
          || Number(currentWorkout.restEndsAt) !== Number(restEndsAt)
        ) return currentWorkout;
        return {
          ...currentWorkout,
          isResting: false,
          restTimer: 0,
        };
      });

      const onWorkoutScreen = location.pathname === '/treino/ativo';

      if (soundEnabled && (!isNative || !notificationsEnabled)) {
        const audioContext = audioContextRef.current;
        if (audioContext) {
          const playTone = () => {
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            const now = audioContext.currentTime;
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(880, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
            oscillator.connect(gain);
            gain.connect(audioContext.destination);
            oscillator.start(now);
            oscillator.stop(now + 0.36);
          };

          if (audioContext.state === 'suspended') {
            audioContext.resume().then(playTone).catch(error => {
              console.error('Não foi possível reproduzir o aviso de descanso:', error);
            });
          } else {
            playTone();
          }
        }
      }

      if (!onWorkoutScreen && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([200, 100, 200]);
      if (!isNative && notificationsEnabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const options = { body: 'Pronto para a próxima série.', icon: '/logo192.png' };
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then(registration => registration.showNotification('Descanso finalizado', options))
            .catch(error => console.error('Não foi possível exibir a notificação de descanso:', error));
        } else {
          new Notification('Descanso finalizado', options);
        }
      }
      if (!onWorkoutScreen) toast.success('Tempo de descanso finalizado!');
    };

    checkRestTimer();
    return () => window.clearTimeout(timeoutId);
  }, [isResting, restEndsAt, timerKey, isNative, notificationsEnabled, soundEnabled, setActiveWorkout, location.pathname]);

  return null;
};

export default RestTimerManager;
