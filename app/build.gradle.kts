plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.matixmathclubappandroid.app"
    compileSdk = 37
    buildFeatures { buildConfig = true }

    defaultConfig {
        applicationId = "com.matixmathclubappandroid.app"
        minSdk = 26
        targetSdk = 37 // Retained as explicitly requested; raise for a new Play submission.
        // One build for open testing and production: upload the same AAB to both tracks.
        versionCode = 50
        versionName = "1.3.0"
    }

    // Release signing stays in Android Studio or your own CI environment.
    val ksPath = System.getenv("KEYSTORE_PATH")
    signingConfigs {
        if (!ksPath.isNullOrBlank() && file(ksPath).exists()) {
            create("release") {
                storeFile = file(ksPath)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS")
                keyPassword = System.getenv("KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        debug { isDebuggable = true }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (!ksPath.isNullOrBlank() && file(ksPath).exists()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }
    // Bundles ~500 MB of local videos in assets/vids (1.0.7 added the Math Basics lessons). Keep them stored (not deflated) so the
    // app can stream them with byte ranges via AssetManager.openFd() and they install faster.
    // lesson videos live in the vids_pack asset pack (see vids_pack/build.gradle.kts)
    assetPacks += listOf(":vids_pack")
    androidResources {
        noCompress += listOf("mp4", "m4v", "webm")
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    lint {
        abortOnError = true
        checkReleaseBuilds = true
        // The only suppressed error is the intentionally requested legacy target SDK.
        // This does NOT waive Google Play's current target-API requirements.
        disable += "ExpiredTargetSdkVersion"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.2")
    implementation("androidx.webkit:webkit:1.11.0")
    // Math Chat notifications when the app is closed (checks about every 15 minutes)
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    // Google Play in-app updates (MatixUpdate.kt)
    implementation("com.google.android.play:app-update:2.1.0")
    // app-update brings a very old Fragment library (lint error with registerForActivityResult): use a current one
    constraints { implementation("androidx.fragment:fragment:1.8.4") }
    // MAT-24: Sentry error reporting (crashes and ANRs). No NDK package: the app ships no native code of its own.
    implementation("io.sentry:sentry-android-core:8.68.0")
}
