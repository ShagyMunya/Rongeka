package com.rongeka.app;
import android.content.Context;
import android.content.SharedPreferences;
import org.json.*;
import java.util.*;
final class CaptureStore {
 private static SharedPreferences prefs(Context c){return c.getSharedPreferences("rongeka_capture",Context.MODE_PRIVATE);}
 static synchronized JSONArray rules(Context c){try{return new JSONArray(prefs(c).getString("rules","[]"));}catch(Exception e){return new JSONArray();}}
 static synchronized boolean setRules(Context c,String raw){try{JSONArray arr=new JSONArray(raw),out=new JSONArray();if(arr.length()>30)return false;
 for(int i=0;i<arr.length();i++){JSONObject r=arr.getJSONObject(i);String pkg=r.getString("package").trim(),sender=r.optString("sender").trim(),hint=r.optString("currencyHint").trim().toUpperCase(Locale.ROOT);
 if(!pkg.matches("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+")||sender.isEmpty()||sender.length()>100||(!hint.isEmpty()&&!hint.matches("[A-Z]{3}")))return false;
 out.put(new JSONObject().put("package",pkg).put("sender",sender).put("currencyHint",hint));}
 return prefs(c).edit().putString("rules",out.toString()).commit();}catch(Exception e){return false;}}
 static synchronized JSONArray pending(Context c){try{return new JSONArray(prefs(c).getString("pending","[]"));}catch(Exception e){return new JSONArray();}}
 static synchronized void add(Context c,JSONObject record){JSONArray arr=pending(c);String id=record.optString("captureId");for(int i=0;i<arr.length();i++)if(id.equals(arr.optJSONObject(i).optString("captureId")))return;if(arr.length()>=500)return;arr.put(record);prefs(c).edit().putString("pending",arr.toString()).commit();}
 static synchronized boolean acknowledge(Context c,String ids){try{JSONArray input=new JSONArray(ids),arr=pending(c),out=new JSONArray();Set<String> set=new HashSet<>();for(int i=0;i<input.length();i++)set.add(input.getString(i));for(int i=0;i<arr.length();i++)if(!set.contains(arr.getJSONObject(i).optString("captureId")))out.put(arr.getJSONObject(i));return prefs(c).edit().putString("pending",out.toString()).commit();}catch(Exception e){return false;}}
 static synchronized void clear(Context c){prefs(c).edit().remove("pending").commit();}
}
