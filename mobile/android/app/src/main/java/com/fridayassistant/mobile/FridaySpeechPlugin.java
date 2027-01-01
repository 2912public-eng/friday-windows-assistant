package com.fridayassistant.mobile;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

/** One foreground, on-device speech turn. Android 12 or newer is required. */
@CapacitorPlugin(name = "FridaySpeech", permissions = {
    @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
})
public class FridaySpeechPlugin extends Plugin {
    private SpeechRecognizer recognizer;
    private PluginCall pending;
    private TextToSpeech tts;
    private boolean ttsReady;

    @PluginMethod
    public void available(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text.isEmpty()) { call.resolve(); return; }
        getActivity().runOnUiThread(() -> {
            if (ttsReady && tts != null) { speakLocal(call, text); return; }
            if (tts != null) { call.reject("Device voice is still starting."); return; }
            tts = new TextToSpeech(getContext(), status -> getActivity().runOnUiThread(() -> {
                if (status != TextToSpeech.SUCCESS || tts == null) {
                    if (tts != null) { tts.shutdown(); tts = null; }
                    call.reject("Device voice is unavailable.");
                    return;
                }
                ttsReady = true;
                speakLocal(call, text);
            }));
        });
    }

    private void speakLocal(PluginCall call, String text) {
        Voice local = null;
        if (tts.getVoices() != null) for (Voice voice : tts.getVoices()) {
            if (!voice.isNetworkConnectionRequired() && voice.getLocale().getLanguage().equals("en")) {
                local = voice; break;
            }
        }
        if (local == null || tts.setVoice(local) != TextToSpeech.SUCCESS) {
            call.reject("No local English voice is installed."); return;
        }
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "friday-reply") == TextToSpeech.ERROR)
            call.reject("Device voice could not speak.");
        else call.resolve();
    }

    @PluginMethod
    public void listen(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
                !SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext())) {
            call.reject("On-device speech recognition is unavailable on this phone.");
            return;
        }
        if (getPermissionState("microphone") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermissionResult");
            return;
        }
        begin(call);
    }

    @PermissionCallback
    private void micPermissionResult(PluginCall call) {
        if (getPermissionState("microphone") != com.getcapacitor.PermissionState.GRANTED) {
            call.reject("Microphone permission was not granted.");
            return;
        }
        begin(call);
    }

    private void finish(String error, String text) {
        PluginCall call = pending;
        pending = null;
        if (recognizer != null) { recognizer.destroy(); recognizer = null; }
        if (call == null) return;
        if (error != null) call.reject(error);
        else { JSObject result = new JSObject(); result.put("text", text); call.resolve(result); }
    }

    private void begin(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (pending != null) { call.reject("Speech input is already running."); return; }
            pending = call;
            try {
                recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
                recognizer.setRecognitionListener(new RecognitionListener() {
                    public void onReadyForSpeech(Bundle params) {}
                    public void onBeginningOfSpeech() {}
                    public void onRmsChanged(float rmsdB) {}
                    public void onBufferReceived(byte[] buffer) {}
                    public void onEndOfSpeech() {}
                    public void onError(int error) { finish("Speech recognition failed (" + error + ").", null); }
                    public void onResults(Bundle results) {
                        ArrayList<String> texts = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (texts == null || texts.isEmpty()) finish("No speech was recognized.", null);
                        else finish(null, texts.get(0));
                    }
                    public void onPartialResults(Bundle partialResults) {}
                    public void onEvent(int eventType, Bundle params) {}
                });
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
                intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                recognizer.startListening(intent);
            } catch (Exception e) { finish("Could not start local speech input.", null); }
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (recognizer != null) { recognizer.destroy(); recognizer = null; }
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        pending = null;
    }
}
