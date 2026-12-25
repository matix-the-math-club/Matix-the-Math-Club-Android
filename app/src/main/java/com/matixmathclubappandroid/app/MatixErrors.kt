package com.matixmathclubappandroid.app

import android.content.Context
import com.posthog.PersonProfiles
import com.posthog.PostHog
import com.posthog.PostHogEvent
import com.posthog.PostHogInternal
import com.posthog.android.PostHogAndroid
import com.posthog.android.PostHogAndroidConfig
import com.posthog.internal.PostHogMemoryPreferences
import java.io.File
import java.util.UUID

/**
 * Crashes of the native Android side, sent to PostHog (project matix, EU, through our own address).
 * The page (app.html) sends its own errors through js/matix-stats.js.
 *
 * Privacy first, many members are children:
 *  - only crashes are sent: no screens, taps, app opens, replay, surveys, flags or push tokens
 *  - no id is kept on the device: the SDK's settings stay in memory, and every crash gets its own new
 *    random id, so two crashes can't be linked. No person profiles, identify() is never called.
 *    The only thing written is a crash that still has to be sent (in the cache folder).
 *  - a crash holds the exception, the stack, the Matix version, the device model and the Android
 *    version (KEEP); messages and stacks go through [scrub]
 *  - "Allow anonymous usage stats" and Do Not Track turn it off: the page says so with {t:'stats'}
 */
@OptIn(PostHogInternal::class)
object MatixErrors {
    /** Public by design: it can only send events (the same key as js/matix-stats.js). */
    private const val KEY = "phc_uW9cFRcjpGrJMHege6S2uRkjTf8QhUkzTjgYT39ASJvY"
    private const val HOST = "https://t.matixthemathclub.com"
    private const val PREFS = "matix_errors"
    private const val PREF_ON = "on"

    @Volatile private var on = true
    private var started = false

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun queue(c: Context) = File(c.cacheDir, "matix-crash-queue")

    /** From MatixApplication, before any window, so crashes while the app opens are seen too. */
    @Synchronized
    fun start(c: Context) {
        try {
            on = prefs(c).getBoolean(PREF_ON, true)
            if (!on || started) return
            val config = PostHogAndroidConfig(
                projectToken = KEY,
                host = HOST,
                captureApplicationLifecycleEvents = false,
                captureDeepLinks = false,
                captureScreenViews = false,
                capturePushNotificationSubscriptions = false,
                capturePushNotificationOpened = false,
            ).apply {
                errorTrackingConfig.autoCapture = true
                personProfiles = PersonProfiles.NEVER
                setDefaultPersonProperties = false
                sessionReplay = false
                surveys = false
                preloadFeatureFlags = false
                sendFeatureFlagEvent = false
                disableGeoIp = true
                persistOptOut = false
                cachePreferences = PostHogMemoryPreferences()
                storagePrefix = queue(c).absolutePath
                addBeforeSend { clean(it) }
            }
            PostHogAndroid.setup(c.applicationContext, config)
            started = true
        } catch (_: Throwable) {
            // Error reporting must never stop the app from starting.
        }
    }

    /** The switch in the page. Off also deletes a crash that was not sent yet. */
    @Synchronized
    fun allow(c: Context, allowed: Boolean) {
        if (allowed == on) return
        try {
            on = allowed
            prefs(c).edit().putBoolean(PREF_ON, allowed).apply()
            if (!allowed) {
                if (started) PostHog.optOut()
                queue(c).deleteRecursively()
            } else if (started) PostHog.optIn() else start(c)
        } catch (_: Throwable) {
        }
    }

    // ---------- the privacy filter ----------

    private val KEEP = setOf(
        "\$exception_level", "\$app_version", "\$app_build", "\$device_type", "\$device_manufacturer",
        "\$device_model", "\$os_name", "\$os_version", "\$lib", "\$lib_version", "\$geoip_disable",
    )

    /** Everything the SDK wants to send comes through here. If anything goes wrong, nothing is sent. */
    private fun clean(e: PostHogEvent): PostHogEvent? = try {
        if (!on || !e.isExceptionEvent()) null
        else {
            val p = mutableMapOf<String, Any>()
            e.properties?.forEach { (k, v) -> if (k in KEEP) p[k] = v }
            p["\$exception_list"] = scrubAll(e.properties?.get("\$exception_list")) ?: emptyList<Any>()
            p["platform"] = "android"
            p["app_version"] = BuildConfig.VERSION_NAME
            e.copy(distinctId = UUID.randomUUID().toString(), properties = p, set = null)
        }
    } catch (_: Throwable) {
        null
    }

    /** The exception list: every piece of text in it, however deep. */
    private fun scrubAll(v: Any?): Any? = when (v) {
        is String -> scrub(v)?.take(1000)
        is Map<*, *> -> v.entries.filter { it.value != null }.associate { (k, x) -> k.toString() to scrubAll(x) }
        is Iterable<*> -> v.map { scrubAll(it) }
        else -> v
    }

    private val DB_URL = Regex("""(https?://[^/\s"'<>]*(?:firebaseio\.com|firebasedatabase\.app))(/[^\s"'<>?#]*)?(\?[^\s"'<>#]*)?(#[^\s"'<>]*)?""", RegexOption.IGNORE_CASE)
    private val EMAIL = Regex("""[A-Za-z0-9._%+\-]+(?:@|%40)[A-Za-z0-9.\-]+\.[A-Za-z]{2,}""")
    private val AUTH = Regex("""((?:[?&#]|\b)(?:auth|access_token|id_token|idToken|token|key)=)[^&#\s"'<>]+""", RegexOption.IGNORE_CASE)
    private val BEARER = Regex("""(Bearer\s+)[A-Za-z0-9._\-]+""", RegexOption.IGNORE_CASE)
    private val CODE8_DASH = Regex("""\b[2-9A-HJKMNP-Z]{4}[\-‐-― ][2-9A-HJKMNP-Z]{4}\b""", RegexOption.IGNORE_CASE)
    private val CODE8 = Regex("""\b[2-9A-HJKMNP-Za-hjkmnp-z]{8}\b""")
    private val CODE6 = Regex("""\b\d{6}\b""")
    private val USER_PATH = Regex("""(/(?:members|authCodes|emailIndex|profiles|roles|bans|points|follows|friends|friendReq|chats|notifications|e2eKeys|teachers|school_admins|student_of|site_prefs|deletion_backups|member_notes|profile_comments|progress|learn))/[^\s"'<>]*""")

    /** Text from messages, exception values and breadcrumbs, with private bits taken out. */
    fun scrub(s: String?): String? {
        if (s.isNullOrEmpty()) return s
        var t: String = DB_URL.replace(s) { m ->
            val first = (m.groupValues[2]).split('/').firstOrNull { it.isNotEmpty() }?.removeSuffix(".json").orEmpty()
            m.groupValues[1] + if (first.isEmpty()) "" else "/$first"
        }
        t = EMAIL.replace(t, "[email]")
        t = AUTH.replace(t, "$1[filtered]")
        t = BEARER.replace(t, "$1[filtered]")
        t = USER_PATH.replace(t, "$1/[filtered]")
        t = CODE8_DASH.replace(t, "[code]")
        t = CODE8.replace(t) { m -> if (m.value.any { it.isDigit() } || m.value == m.value.uppercase()) "[code]" else m.value }
        t = CODE6.replace(t, "[code]")
        return t
    }
}
