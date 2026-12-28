package com.dreamer.app;

import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RestSounds")
public class RestSoundsPlugin extends Plugin {
    @PluginMethod
    public void pickSound(PluginCall call) {
        Intent intent = new Intent(RingtoneManager.ACTION_RINGTONE_PICKER);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_NOTIFICATION);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Som do descanso");
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
        String current = call.getString("uri");
        if (current != null && !current.isEmpty()) {
            intent.putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, Uri.parse(current));
        }
        startActivityForResult(call, intent, "onSoundPicked");
    }

    @ActivityCallback
    private void onSoundPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        Uri uri = result.getData().getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
        if (uri == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        try {
            Ringtone ringtone = RingtoneManager.getRingtone(getContext(), uri);
            String title = ringtone != null ? ringtone.getTitle(getContext()) : "Som escolhido";
            String channelId = "rest_custom_" + System.currentTimeMillis();
            createSoundChannel(channelId, uri, title);
            call.resolve(new JSObject().put("cancelled", false)
                .put("uri", uri.toString()).put("name", title).put("channelId", channelId));
        } catch (Exception error) {
            call.reject("Não foi possível aplicar o som escolhido.", error);
        }
    }

    @PluginMethod
    public void ensureChannel(PluginCall call) {
        String uri = call.getString("uri");
        String id = call.getString("channelId");
        if (uri == null || id == null) {
            call.reject("Som do descanso não informado.");
            return;
        }
        try {
            createSoundChannel(id, Uri.parse(uri), call.getString("name", "Som escolhido"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Não foi possível criar o canal de som.", error);
        }
    }

    private void createSoundChannel(String id, Uri uri, String name) {
        NotificationManager manager = (NotificationManager) getContext()
            .getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager.getNotificationChannel(id) != null) return;
        NotificationChannel channel = new NotificationChannel(
            id, "Descanso · " + name, NotificationManager.IMPORTANCE_HIGH);
        AudioAttributes attributes = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        channel.setSound(uri, attributes);
        channel.enableVibration(true);
        manager.createNotificationChannel(channel);
    }
}
