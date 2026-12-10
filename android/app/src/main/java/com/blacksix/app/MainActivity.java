package com.blacksix.app;

import android.content.Intent;
import android.location.LocationManager;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import androidx.core.location.LocationManagerCompat;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Location services switch: the WebView only reports "position unavailable" when the system location is off.
        getBridge().getWebView().addJavascriptInterface(new Object() {
            @JavascriptInterface
            public boolean isLocationEnabled() {
                LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
                return lm != null && LocationManagerCompat.isLocationEnabled(lm);
            }

            @JavascriptInterface
            public void openLocationSettings() {
                startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS));
            }
        }, "BsNative");
        // Back button / gesture: let the web nav stack pop a screen; only leave the app from the root screen.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("window.bsBack ? window.bsBack() : false", (handled) -> {
                    if (!"true".equals(handled)) finish();
                });
            }
        });
    }
}
