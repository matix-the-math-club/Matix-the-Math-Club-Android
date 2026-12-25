package com.matixmathclubappandroid.app

import android.app.Application

/** Starts the crash reporter (MatixErrors.kt) before any window, so crashes while the app opens are seen too. */
class MatixApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        MatixErrors.start(this)
    }
}
