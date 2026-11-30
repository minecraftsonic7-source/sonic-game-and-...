package com.example

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class ExampleRobolectricTest {

  @Test
  fun `read string from context`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val appName = context.getString(R.string.app_name)
    assertEquals("Sonic Sprint", appName)
  }

  @Test
  fun `bundled phaser game assets exist`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val indexHtml = context.assets.open("game/index.html").bufferedReader().use { it.readText() }
    assertTrue(indexHtml.contains("game-container"))
    val jsAssets = context.assets.list("game/assets")?.toList().orEmpty()
    assertTrue(jsAssets.any { it.endsWith(".js") })
  }
}
