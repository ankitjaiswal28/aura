package com.aura

import android.graphics.drawable.Animatable
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ImageView
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "AURA"

  /**
   * Returns the instance of the [ReactActivityDelegate].
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    showLoadingSplash()
  }

  /**
   * The system splash ends before JavaScript has drawn anything. This keeps the AURA mark
   * moving on top until the app's first screen is there.
   */
  private fun showLoadingSplash() {
    val content = findViewById<ViewGroup>(android.R.id.content)
    val mark = ImageView(this).apply { setImageResource(R.drawable.splash_loop) }
    // The same size and place as the system splash icon, so the hand-over does not jump.
    val size = (288 * resources.displayMetrics.density).toInt()
    val cover = FrameLayout(this).apply {
      setBackgroundColor(getColor(R.color.launch_background))
      addView(mark, FrameLayout.LayoutParams(size, size, Gravity.CENTER))
    }
    addContentView(cover, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    (mark.drawable as Animatable).start()

    val shownAt = SystemClock.uptimeMillis()
    cover.post(object : Runnable {
      override fun run() {
        val app = content.getChildAt(0) as? ViewGroup
        // Give up after a minute, so a load error is never hidden for good.
        val ready = (app?.childCount ?: 0) > 0 || SystemClock.uptimeMillis() - shownAt > 60_000
        if (!ready) {
          cover.postDelayed(this, 100)
          return
        }
        cover.animate().alpha(0f).setStartDelay(150).setDuration(250)
            .withEndAction { (cover.parent as? ViewGroup)?.removeView(cover) }
      }
    })
  }
}
