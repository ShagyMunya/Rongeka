package com.rongeka.app;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.content.ComponentName;
import android.provider.Settings;
import android.app.NotificationManager;
import android.view.View;
import androidx.webkit.WebViewAssetLoader;
import org.json.*;
public class MainActivity extends Activity {
 private WebView web;
 private ValueCallback<android.net.Uri[]> fileCallback;
 private static final int PICK_FILE=781;
 @Override public void onCreate(Bundle state){super.onCreate(state);
  web=new WebView(this);setContentView(web);WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams params){if(fileCallback!=null)fileCallback.onReceiveValue(null);fileCallback=callback;try{startActivityForResult(params.createIntent(),PICK_FILE);return true;}catch(Exception e){fileCallback.onReceiveValue(null);fileCallback=null;return false;}}
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){WebResourceResponse response=loader.shouldInterceptRequest(req.getUrl());if(response!=null)return response;return new WebResourceResponse("text/plain","UTF-8",new java.io.ByteArrayInputStream(new byte[0]));}
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return !("https".equals(request.getUrl().getScheme())&&"appassets.androidplatform.net".equals(request.getUrl().getHost())&&request.getUrl().getPath().startsWith("/assets/"));}
  });web.addJavascriptInterface(new Bridge(),"RongekaNative");web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
 }
 class Bridge {
  @JavascriptInterface public String status(){try{JSONObject o=new JSONObject();o.put("permission",getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(new ComponentName(MainActivity.this,PaymentListener.class)));o.put("rules",CaptureStore.rules(MainActivity.this));return o.toString();}catch(Exception e){return "{}";}}
  @JavascriptInterface public void openSettings(){runOnUiThread(()->startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));}
  @JavascriptInterface public boolean saveRules(String rules){return CaptureStore.setRules(MainActivity.this,rules);}
  @JavascriptInterface public String pending(){return CaptureStore.pending(MainActivity.this).toString();}
  @JavascriptInterface public boolean acknowledge(String ids){return CaptureStore.acknowledge(MainActivity.this,ids);}
  @JavascriptInterface public void clearPending(){CaptureStore.clear(MainActivity.this);}
 }
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==PICK_FILE&&fileCallback!=null){fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));fileCallback=null;}}
 @Override protected void onResume(){super.onResume();if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('rongeka-native-resume'))",null);}
}
