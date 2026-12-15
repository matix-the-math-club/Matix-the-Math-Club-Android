package com.matixmathclubappandroid.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability

/**
 * Google Play in-app updates.
 *
 * The release's in-app update priority (0 to 5, inAppUpdatePriority in the Play Developer API) picks the flow:
 * - 4 or 5: immediate. Play's full-screen update page, asked every time Matix starts.
 * - 0 to 3: flexible. Play asks once a day at most, downloads while the user keeps using Matix,
 *   then Matix offers to restart.
 *
 * Copies not installed from Play (debug builds, sideloaded files) get an error from Play, and nothing is shown.
 * This is separate from the minimum-version page (js/matix-update.js), which nobody can skip.
 */
class MatixUpdate(
    private val activity: Activity,
    private val launcher: ActivityResultLauncher<IntentSenderRequest>,
    private val manager: AppUpdateManager = AppUpdateManagerFactory.create(activity.applicationContext)
) {
    private val prefs = activity.getSharedPreferences("matix_update", Context.MODE_PRIVATE)
    /** A new update is offered once per start of the app, not every time it comes back on screen. */
    private var offered = false
    /** Play's own page is open; don't start a second one when it closes. */
    private var flowOpen = false
    private var restartDialog: AlertDialog? = null

    private val downloadListener = InstallStateUpdatedListener { state ->
        if (state.installStatus() == InstallStatus.DOWNLOADED) askToRestart()
    }

    init { manager.registerListener(downloadListener) }

    fun onResume() {
        if (flowOpen) return
        manager.appUpdateInfo.addOnSuccessListener { info ->
            if (flowOpen || activity.isFinishing || activity.isDestroyed) return@addOnSuccessListener
            val urgent = info.updatePriority() >= URGENT
            when {
                // A flexible update finished downloading, maybe while Matix was closed.
                info.installStatus() == InstallStatus.DOWNLOADED -> askToRestart()
                // An immediate update was started and left half way: go back to it.
                // (A flexible download also reports "in progress"; that one is left alone.)
                info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS ->
                    if (urgent) start(info, AppUpdateType.IMMEDIATE)
                info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE && !offered -> {
                    offered = true
                    if (urgent && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) start(info, AppUpdateType.IMMEDIATE)
                    else if (info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE) && (urgent || dayPassed())) start(info, AppUpdateType.FLEXIBLE)
                }
            }
        } // No failure listener: without Play or a network, Matix simply opens as normal.
    }

    fun onFlowResult(resultCode: Int) {
        flowOpen = false
        if (resultCode != Activity.RESULT_OK) prefs.edit().putLong(ASKED_AT, System.currentTimeMillis()).apply()
    }

    fun onDestroy() {
        manager.unregisterListener(downloadListener)
        restartDialog?.dismiss()
        restartDialog = null
    }

    private fun start(info: AppUpdateInfo, type: Int) {
        flowOpen = try {
            manager.startUpdateFlowForResult(info, launcher, AppUpdateOptions.newBuilder(type).build())
        } catch (_: Exception) { // Play could not open its page
            false
        }
    }

    /** After "No thanks", a normal update is offered again a day later at the earliest. */
    private fun dayPassed(): Boolean {
        val ago = System.currentTimeMillis() - prefs.getLong(ASKED_AT, 0L)
        return ago < 0 || ago > DAY_MS
    }

    private fun askToRestart() {
        if (restartDialog?.isShowing == true || activity.isFinishing || activity.isDestroyed) return
        restartDialog = AlertDialog.Builder(activity)
            .setTitle(R.string.update_ready_title)
            .setMessage(R.string.update_ready_text)
            .setPositiveButton(R.string.update_restart) { _, _ -> manager.completeUpdate() }
            .setNegativeButton(R.string.update_later, null)
            .show()
    }

    private companion object {
        const val URGENT = 4
        const val ASKED_AT = "asked_at"
        const val DAY_MS = 24 * 60 * 60 * 1000L
    }
}
