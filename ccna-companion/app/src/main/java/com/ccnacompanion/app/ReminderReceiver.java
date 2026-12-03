package com.ccnacompanion.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class ReminderReceiver extends BroadcastReceiver {
    private static final String STUDY = "ccna.study";
    private static final String REVIEW = "ccna.review";
    private static final String MISSED = "ccna.missed";
    private static final String CHANNEL = "study_reminders";

    static void createChannel(Context context) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            NotificationChannel channel = new NotificationChannel(CHANNEL, "CCNA study reminders", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Study, review, and missed-day reminders");
            manager.createNotificationChannel(channel);
        }
    }

    private static JSONObject savedState(Context context) {
        try { return new JSONObject(CloudAccount.savedState(context)); }
        catch (Exception ignored) { return new JSONObject(); }
    }

    private static int requestCode(String type) { return STUDY.equals(type) ? 22 : REVIEW.equals(type) ? 24 : 25; }
    private static PendingIntent alarmIntent(Context context, String type) {
        Intent intent = new Intent(context, ReminderReceiver.class).setAction(type);
        return PendingIntent.getBroadcast(context, requestCode(type), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void cancel(Context context, String type) {
        context.getSystemService(AlarmManager.class).cancel(alarmIntent(context, type));
    }

    static void cancelAll(Context context) {
        cancel(context, STUDY); cancel(context, REVIEW); cancel(context, MISSED);
    }

    private static void schedule(Context context, String type, String time) {
        String[] parts = time.split(":");
        if (parts.length != 2) return;
        int hour, minute;
        try { hour = Integer.parseInt(parts[0]); minute = Integer.parseInt(parts[1]); }
        catch (NumberFormatException ignored) { return; }
        if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return;
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, hour); next.set(Calendar.MINUTE, minute);
        next.set(Calendar.SECOND, 0); next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) next.add(Calendar.DAY_OF_YEAR, 1);
        context.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), alarmIntent(context, type));
    }

    private static void scheduleOne(Context context, JSONObject state, String type) {
        if (!state.optBoolean("ready", false)) { cancel(context, type); return; }
        if (STUDY.equals(type)) {
            if (state.optBoolean("studyReminderEnabled", true)) schedule(context, type, state.optString("reminder", "20:00")); else cancel(context, type);
        } else if (REVIEW.equals(type)) {
            if (state.optBoolean("reviewReminderEnabled", true)) schedule(context, type, state.optString("reviewReminder", "18:00")); else cancel(context, type);
        } else if (state.optBoolean("missedReminderEnabled", false)) schedule(context, type, state.optString("missedReminder", "22:00")); else cancel(context, type);
    }

    static void scheduleFromState(Context context) {
        JSONObject state = savedState(context);
        scheduleOne(context, state, STUDY);
        scheduleOne(context, state, REVIEW);
        scheduleOne(context, state, MISSED);
    }

    private static boolean studyDay(JSONObject state) {
        JSONArray days = state.optJSONArray("days");
        if (days == null) return true;
        int today = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) - 1;
        for (int i = 0; i < days.length(); i++) if (days.optInt(i, -1) == today) return true;
        return false;
    }

    private static String today() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    private static int dueCount(JSONObject state) {
        JSONObject stats = state.optJSONObject("questionStats");
        if (stats == null) return 0;
        int due = 0; String day = today();
        JSONArray names = stats.names();
        if (names == null) return 0;
        for (int i = 0; i < names.length(); i++) {
            JSONObject stat = stats.optJSONObject(names.optString(i));
            if (stat != null && !stat.optString("nextDue", "9999-12-31").isEmpty() && stat.optString("nextDue").compareTo(day) <= 0) due++;
        }
        return due;
    }

    private static boolean studiedToday(JSONObject state) {
        JSONObject days = state.optJSONObject("studySecondsByDay");
        if (days != null && days.optLong(today(), 0) > 0) return true;
        JSONObject timer = state.optJSONObject("timer");
        return timer != null && timer.optLong("startedAt", 0) > 0;
    }

    @Override public void onReceive(Context context, Intent intent) {
        String type = intent.getAction();
        if (!STUDY.equals(type) && !REVIEW.equals(type) && !MISSED.equals(type)) return;
        JSONObject state = savedState(context);
        scheduleOne(context, state, type); // Rearm only the alarm that fired.
        if (!state.optBoolean("ready", false)) return;
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        int due = dueCount(state);
        boolean english = "en".equals(state.optString("lang"));
        String title, message;
        if (STUDY.equals(type)) {
            if (!state.optBoolean("studyReminderEnabled", true) || !studyDay(state)) return;
            title = english ? "Today's CCNA study" : "আজকের CCNA পড়া";
            message = english ? "Open today's study plan." : "আজকের পড়ার পরিকল্পনা খুলে দেখো।";
        } else if (REVIEW.equals(type)) {
            if (!state.optBoolean("reviewReminderEnabled", true) || due == 0) return;
            title = english ? "CCNA review due" : "CCNA রিভিশন বাকি";
            message = english ? due + " questions are ready to review." : due + "টি প্রশ্ন রিভিশন করো।";
        } else {
            if (!state.optBoolean("missedReminderEnabled", false) || !studyDay(state) || studiedToday(state)) return;
            title = english ? "Study day reminder" : "পড়ার দিনের মনে করানো";
            message = english ? "No timed study yet today. A short session still counts." : "আজ timer দিয়ে পড়া হয়নি। অল্প সময় হলেও শুরু করতে পারো।";
        }
        createChannel(context);
        Intent open = new Intent(context, MainActivity.class);
        PendingIntent pending = PendingIntent.getActivity(context, 23, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(context, CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title).setContentText(message).setContentIntent(pending).setAutoCancel(true).build();
        context.getSystemService(NotificationManager.class).notify(requestCode(type), notification);
    }
}
