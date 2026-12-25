package com.aura.audio

import android.media.MediaPlayer
import android.media.MediaRecorder
import android.os.Build
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import java.io.File

/**
 * Push-to-talk recording and in-order playback of spoken sentences.
 * Everything runs on the UI thread, so the recorder and queue need no locks.
 */
class AuraAudioModule(private val context: ReactApplicationContext) : NativeAuraAudioSpec(context) {
  private var recorder: MediaRecorder? = null
  private var player: MediaPlayer? = null
  private val queue = ArrayDeque<Pair<File, Promise>>()
  private val recording get() = File(context.cacheDir, "aura-question.m4a")
  private var clips = 0

  override fun start(promise: Promise) = onUi {
    stopAll()
    releaseRecorder()
    try {
      val next =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(context)
        else @Suppress("DEPRECATION") MediaRecorder()
      recorder = next
      next.setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION)
      next.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
      next.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
      next.setAudioSamplingRate(16000)
      next.setAudioEncodingBitRate(64000)
      next.setOutputFile(recording.absolutePath)
      next.prepare()
      next.start()
      promise.resolve(null)
    } catch (error: Exception) {
      releaseRecorder()
      promise.reject("mic_failed", error)
    }
  }

  override fun stop(promise: Promise) = onUi {
    val current = recorder
    if (current == null) {
      promise.reject("mic_failed", "Not recording")
      return@onUi
    }
    try {
      current.stop()
      promise.resolve(Base64.encodeToString(recording.readBytes(), Base64.NO_WRAP))
    } catch (error: Exception) {
      promise.reject("mic_failed", error)
    } finally {
      releaseRecorder()
    }
  }

  override fun cancel() = onUi { releaseRecorder() }

  override fun getLevel(promise: Promise) = onUi {
    val peak = try { recorder?.maxAmplitude ?: 0 } catch (error: Exception) { 0 }
    promise.resolve(peak / 32767.0)
  }

  override fun play(sound: String, promise: Promise) = onUi {
    try {
      val file = File(context.cacheDir, "aura-reply-${clips++}.wav")
      file.writeBytes(Base64.decode(sound, Base64.DEFAULT))
      queue.addLast(file to promise)
      if (player == null) playNext()
    } catch (error: Exception) {
      promise.reject("play_failed", error)
    }
  }

  override fun stopPlayback() = onUi { stopAll() }

  override fun invalidate() {
    onUi {
      releaseRecorder()
      stopAll()
    }
    super.invalidate()
  }

  private fun playNext() {
    val (file, promise) = queue.firstOrNull() ?: return
    val next = MediaPlayer()
    player = next
    val finish = {
      next.release()
      player = null
      queue.removeFirst()
      file.delete()
      promise.resolve(null)
      playNext()
    }
    next.setOnCompletionListener { finish() }
    next.setOnErrorListener { _, _, _ ->
      finish()
      true
    }
    try {
      next.setDataSource(file.absolutePath)
      next.prepare()
      next.start()
    } catch (error: Exception) {
      finish()
    }
  }

  private fun stopAll() {
    player?.release()
    player = null
    while (queue.isNotEmpty()) {
      val (file, promise) = queue.removeFirst()
      file.delete()
      promise.resolve(null)
    }
  }

  private fun releaseRecorder() {
    recorder?.release()
    recorder = null
    recording.delete()
  }

  private fun onUi(block: () -> Unit) {
    UiThreadUtil.runOnUiThread(block)
  }

  companion object {
    const val NAME = NativeAuraAudioSpec.NAME
  }
}
