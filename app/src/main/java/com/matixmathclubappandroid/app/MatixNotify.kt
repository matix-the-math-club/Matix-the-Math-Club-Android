package com.matixmathclubappandroid.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.concurrent.TimeUnit

/**
 * Math Chat notifications (1.2.2).
 *
 * When someone sends a Math Chat message, the app also writes a small "ping"
 * to /chatPing/<receiver>/<sender> = {at, name}. Messages are end-to-end
 * encrypted, so a notification only says who wrote, never what they wrote.
 *  - App open: the web code watches the pings and asks us to show a notification
 *    (unless you are already in that chat).
 *  - App closed: [ChatPingWorker] checks the pings about every 15 minutes.
 *
 * On January 1 the same worker also checks if an owner is on during the New Year event (1.2.9, MAT-70).
 */
object MatixNotify {
    const val CHANNEL_CHAT = "math_chat"
    const val EXTRA_OPEN_CHAT = "matix_open_chat"
    private const val PREFS = "matix_notify"
    private const val KEY_USER = "user"
    private const val KEY_SEEN = "seen_at"
    private const val KEY_FOREGROUND = "foreground"
    private const val KEY_OWNER_TOLD = "owner_told_at"
    private const val FROM_EVENT = "matix-event" // the page opens the live event for this sender
    private const val WORK = "matix_chat_pings"
    private const val DB = "https://matix-1d538-default-rtdb.firebaseio.com"

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun allowed(c: Context): Boolean {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return false
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    }

    fun createChannel(c: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val ch = NotificationChannel(CHANNEL_CHAT, c.getString(R.string.notify_channel_chat), NotificationManager.IMPORTANCE_HIGH)
        ch.description = c.getString(R.string.notify_channel_chat_desc)
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
    }

    /** Who is signed in (null when signed out: background checks stop). */
    fun setUser(c: Context, user: String?) {
        val p = prefs(c)
        if (user.isNullOrBlank()) {
            p.edit().remove(KEY_USER).apply()
            WorkManager.getInstance(c).cancelUniqueWork(WORK)
            return
        }
        if (p.getString(KEY_USER, null) != user) p.edit().putString(KEY_USER, user).putLong(KEY_SEEN, System.currentTimeMillis()).apply()
        schedule(c)
    }

    fun markSeen(c: Context, at: Long) {
        val p = prefs(c)
        if (at > p.getLong(KEY_SEEN, 0)) p.edit().putLong(KEY_SEEN, at).apply()
    }

    fun setForeground(c: Context, on: Boolean) = prefs(c).edit().putBoolean(KEY_FOREGROUND, on).apply()

    private fun schedule(c: Context) {
        val req = PeriodicWorkRequestBuilder<ChatPingWorker>(15, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(c).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, req)
    }

    /** One notification per sender; a newer message from the same person replaces it. */
    fun showChat(c: Context, from: String, name: String, title: String?, body: String?) {
        if (!allowed(c)) return
        val open = Intent(c, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(EXTRA_OPEN_CHAT, from)
        val pi = PendingIntent.getActivity(c, from.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(c, CHANNEL_CHAT)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(title ?: "🧮 $name")
            .setContentText(body ?: c.getString(R.string.notify_new_message))
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()
        try { NotificationManagerCompat.from(c).notify("chat:$from", 1, n) } catch (_: SecurityException) {}
    }

    /** January 1 only: one tiny read, and at most one notification every 3 hours. */
    suspend fun checkOwner(c: Context): Unit = withContext(Dispatchers.IO) {
        val day = Calendar.getInstance()
        if (day.get(Calendar.MONTH) != Calendar.JANUARY || day.get(Calendar.DAY_OF_MONTH) != 1) return@withContext
        val p = prefs(c)
        val user = p.getString(KEY_USER, null) ?: return@withContext
        val now = System.currentTimeMillis()
        if (p.getBoolean(KEY_FOREGROUND, false) || !allowed(c) || now - p.getLong(KEY_OWNER_TOLD, 0) < 3 * 3_600_000L) return@withContext
        try {
            val conn = URL("$DB/events/nyowner.json").openConnection() as HttpURLConnection
            conn.connectTimeout = 10_000
            conn.readTimeout = 10_000
            try {
                if (conn.responseCode != 200) return@withContext
                val text = conn.inputStream.bufferedReader().use { it.readText() }
                if (text.isBlank() || text == "null") return@withContext
                val o = JSONObject(text)
                if (o.optString("by") == user || now - o.optLong("at", 0) > 10 * 60_000L) return@withContext
                p.edit().putLong(KEY_OWNER_TOLD, now).apply()
                showChat(c, FROM_EVENT, "Matix", c.getString(R.string.notify_owner_on), c.getString(R.string.notify_owner_on_body))
            } finally {
                conn.disconnect()
            }
        } catch (_: Exception) {
            // no connection: the next check tries again
        }
    }

    /** Reads /chatPing/<user> and notifies for every sender newer than the last one seen. */
    suspend fun checkPings(c: Context): Boolean = withContext(Dispatchers.IO) {
        val p = prefs(c)
        val user = p.getString(KEY_USER, null) ?: return@withContext true
        if (p.getBoolean(KEY_FOREGROUND, false)) return@withContext true // the open app shows them itself
        val seen = p.getLong(KEY_SEEN, 0)
        val conn = URL("$DB/chatPing/${Uri.encode(user)}.json").openConnection() as HttpURLConnection
        conn.connectTimeout = 10_000
        conn.readTimeout = 10_000
        try {
            if (conn.responseCode != 200) return@withContext false
            val text = conn.inputStream.bufferedReader().use { it.readText() }
            if (text.isBlank() || text == "null") return@withContext true
            val o = JSONObject(text)
            var newest = seen
            for (from in o.keys()) {
                val e = o.optJSONObject(from) ?: continue
                val at = e.optLong("at", 0)
                if (at > seen) {
                    showChat(c, from, e.optString("name", from).ifBlank { from }, null, null)
                    if (at > newest) newest = at
                }
            }
            if (newest > seen) p.edit().putLong(KEY_SEEN, newest).apply()
            true
        } catch (_: Exception) {
            false
        } finally {
            conn.disconnect()
        }
    }
}

class ChatPingWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        MatixNotify.checkOwner(applicationContext)
        return if (MatixNotify.checkPings(applicationContext)) Result.success() else Result.retry()
    }
}
