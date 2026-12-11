package com.matixmathclubappandroid.app

import android.app.Application
import io.sentry.Breadcrumb
import io.sentry.SentryEvent
import io.sentry.android.core.SentryAndroid

/**
 * MAT-24: starts Sentry error reporting (crashes and ANRs) for the native Android side.
 * The web layer (app.html) reports through js/matix-sentry.js to the same project.
 *
 * Privacy first, many members are children:
 *  - no default PII, no user id, no screenshots or view hierarchy, no replay, no profiling
 *  - beforeSend / beforeBreadcrumb remove email addresses, one-time codes (6 digits or
 *    8 characters with or without the dash), auth tokens, and cut database URLs down to
 *    the host and the first path part (/members, never /members/<name>)
 *  - console (logcat) breadcrumbs are dropped
 */
class MatixApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        try {
            SentryAndroid.init(this) { o ->
                o.dsn = DSN
                o.release = "matix@1.2.5+35"
                o.environment = "production"
                o.isSendDefaultPii = false
                o.sampleRate = 1.0
                o.tracesSampleRate = 0.1
                o.profilesSampleRate = null
                o.isAnrEnabled = true
                o.isAttachScreenshot = false
                o.isAttachViewHierarchy = false
                o.isEnableUserInteractionBreadcrumbs = false
                o.isEnableUserInteractionTracing = false
                o.setTag("platform", "android")
                o.beforeSend = io.sentry.SentryOptions.BeforeSendCallback { event, _ -> scrubEvent(event) }
                o.beforeBreadcrumb = io.sentry.SentryOptions.BeforeBreadcrumbCallback { crumb, _ -> scrubCrumb(crumb) }
            }
            // TEMPORARY (MAT-24 check): a debug build sends one test event, once per install. Remove after the check.
            if (BuildConfig.DEBUG) {
                val prefs = getSharedPreferences("mx_sentry_test", MODE_PRIVATE)
                if (!prefs.getBoolean("sent", false)) {
                    io.sentry.Sentry.captureMessage("matix android test")
                    prefs.edit().putBoolean("sent", true).apply()
                }
            }
        } catch (_: Throwable) {
            // Error reporting must never stop the app from starting.
        }
    }

    companion object {
        private const val DSN =
            "https://e69210ea1ed5fc1e04f403665d1a41dc@o4512582216515584.ingest.de.sentry.io/4512582281527376"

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

        private fun scrubEvent(event: SentryEvent): SentryEvent {
            try {
                event.user = null
                event.message?.let { m ->
                    m.formatted = scrub(m.formatted)
                    m.message = scrub(m.message)
                    m.params = m.params?.map { scrub(it) ?: "" }
                }
                event.exceptions?.forEach { it.value = scrub(it.value) }
                event.request?.let { r ->
                    r.url = scrub(r.url)
                    r.queryString = null
                    r.cookies = null
                }
                event.transaction = scrub(event.transaction)
                event.breadcrumbs = event.breadcrumbs?.mapNotNull { scrubCrumb(it) }?.toMutableList()
                event.extras?.keys?.toList()?.forEach { k ->
                    val v = event.getExtra(k)
                    if (v is String) event.setExtra(k, scrub(v) ?: "")
                }
            } catch (_: Throwable) {
            }
            return event
        }

        private fun scrubCrumb(b: Breadcrumb): Breadcrumb? {
            val cat = b.category ?: ""
            if (cat == "console" || cat == "logcat" || cat.startsWith("console.")) return null
            try {
                b.message = scrub(b.message)
                b.data.keys.toList().forEach { k ->
                    val v = b.data[k]
                    if (v is String) b.setData(k, scrub(v) ?: "")
                }
            } catch (_: Throwable) {
            }
            return b
        }
    }
}
