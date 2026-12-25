# R8 is on for release in full mode. AGP 9's strict keep rules and optimized resource shrinking are OFF again
# (gradle.properties): in 1.2.7 (41) strict mode removed constructors WorkManager creates by name and the app
# could not open. Turn them on again only with a test on a real device or emulator first.
# The app talks to the website through androidx.webkit WebMessageListener (no reflection, no @JavascriptInterface),
# and every resource is used through R.* or the manifest, so only one rule of our own is needed.

# MAT-41: WorkManager saves this worker's class name in its own database and creates it by name later
# (Math Chat notifications every 15 minutes). Keep the name and the constructor WorkManager calls, so work
# scheduled by an earlier build still runs after an update. (work-runtime's own rules keep it today; this pins it.)
-keep class com.matixmathclubappandroid.app.ChatPingWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-dontwarn org.json.**
# Readable crash stack traces in Play Console
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
# Our own class and function names stay readable in PostHog crash reports without uploading a mapping file
-keepnames class com.matixmathclubappandroid.app.** { *; }
