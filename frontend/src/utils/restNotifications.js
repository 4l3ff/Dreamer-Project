import { LocalNotifications } from '@capacitor/local-notifications';
import { registerPlugin } from '@capacitor/core';

export const RestSounds = registerPlugin('RestSounds');

export const REST_NOTIFICATION_ID = 8241;

export const REST_NOTIFICATION_CHANNELS = {
  sound: 'rest_timer_sound_v2',
  silent: 'rest_timer_silent',
};

export const ensureRestNotificationChannel = async (soundEnabled, preferences = {}) => {
  if (soundEnabled && preferences.restSoundUri && preferences.restSoundChannelId) {
    await RestSounds.ensureChannel({
      uri: preferences.restSoundUri,
      channelId: preferences.restSoundChannelId,
      name: preferences.restSoundName || 'Som escolhido',
    });
    return preferences.restSoundChannelId;
  }
  const channel = soundEnabled
    ? {
      id: REST_NOTIFICATION_CHANNELS.sound,
      name: 'Descanso com som',
      description: 'Avisos sonoros ao terminar o descanso.',
      sound: 'rest_timer',
      importance: 4,
      visibility: 1,
      vibration: true,
    }
    : {
      id: REST_NOTIFICATION_CHANNELS.silent,
      name: 'Descanso silencioso',
      description: 'Avisos de descanso sem som ou vibração.',
      importance: 2,
      visibility: 1,
      vibration: false,
    };

  await LocalNotifications.createChannel(channel);
  return channel.id;
};
