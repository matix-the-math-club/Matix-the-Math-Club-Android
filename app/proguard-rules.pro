# R8 is on for release (shrink + optimize + obfuscate).
# The app talks to the website through androidx.webkit WebMessageListener (no reflection),
# so no extra keep rules are needed beyond the defaults.
-dontwarn org.json.**
# Readable crash stack traces in Play Console
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
