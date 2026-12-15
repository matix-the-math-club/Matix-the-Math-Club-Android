package com.matixmathclubappandroid.app

import android.app.Activity
import android.app.AlertDialog
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability

/**
 * Google Play in-app updates. Nothing opens by itself: the page asks if there is a newer version ([check]) and
 * shows its Update button (js/matix-update.js); tapping it calls [start].
 * - Normal (flexible): Play downloads while the user keeps using Matix, then Matix offers to restart.
 * - Required by the owner (immediate): Play's full-screen update.
 *
 * Copies not installed from Play get an error from Play: no button is shown, and [start] opens the Play Store.
 */
class MatixUpdate(
    private val activity: Activity,
    private val launcher: ActivityResultLauncher<IntentSenderRequest>,
    private val openStore: () -> Unit
) {
    private val manager = AppUpdateManagerFactory.create(activity.applicationContext)
    private var restartDialog: AlertDialog? = null
    /** "Restart now?" is asked once per start of the app. */
    private var askedToRestart = false

    private val downloadListener = InstallStateUpdatedListener { state ->
        if (state.installStatus() == InstallStatus.DOWNLOADED) askToRestart()
    }

    init { manager.registerListener(downloadListener) }

    private val gone get() = activity.isFinishing || activity.isDestroyed

    /** Calls [found] if Google Play has a newer version for this phone. */
    fun check(found: () -> Unit) {
        manager.appUpdateInfo.addOnSuccessListener { info ->
            if (!gone && info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE) found()
        }
    }

    /** The user tapped Update. */
    fun start(must: Boolean) {
        manager.appUpdateInfo.addOnSuccessListener { info ->
            if (gone) return@addOnSuccessListener
            if (info.installStatus() == InstallStatus.DOWNLOADED) {
                manager.completeUpdate()
                return@addOnSuccessListener
            }
            val type = if (must) AppUpdateType.IMMEDIATE else AppUpdateType.FLEXIBLE
            val started = info.isUpdateTypeAllowed(type) && try {
                manager.startUpdateFlowForResult(info, launcher, AppUpdateOptions.newBuilder(type).build())
            } catch (_: Exception) { false }
            if (!started) openStore()
        }.addOnFailureListener { if (!gone) openStore() }
    }

    /** An update may have finished downloading while Matix was in the background. */
    fun onResume() {
        manager.appUpdateInfo.addOnSuccessListener { info ->
            if (info.installStatus() == InstallStatus.DOWNLOADED) askToRestart()
        }
    }

    fun onDestroy() {
        manager.unregisterListener(downloadListener)
        restartDialog?.dismiss()
        restartDialog = null
    }

    private fun askToRestart() {
        if (askedToRestart || gone) return
        askedToRestart = true
        restartDialog = AlertDialog.Builder(activity)
            .setTitle(R.string.update_ready_title)
            .setMessage(R.string.update_ready_text)
            .setPositiveButton(R.string.update_restart) { _, _ -> manager.completeUpdate() }
            .setNegativeButton(R.string.update_later, null)
            .show()
    }
}
