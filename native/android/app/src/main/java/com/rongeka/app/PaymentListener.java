package com.rongeka.app;
import android.app.Notification;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.os.Bundle;
import org.json.*;
import java.util.*;
import java.util.regex.*;
import java.text.SimpleDateFormat;
import java.security.MessageDigest;
public class PaymentListener extends NotificationListenerService {
 private static final Pattern BLOCK=Pattern.compile("\\b(otp|one.time password|verification code|security code|password|pin code|failed|declined|pending|reversed|reversal|cancelled|canceled|unsuccessful|payment request|awaiting|scheduled|will receive|not received)\\b",Pattern.CASE_INSENSITIVE);
 private static final Pattern IN=Pattern.compile("\\b(received|credited|credit alert|deposited|money in|paid to you|incoming payment)\\b",Pattern.CASE_INSENSITIVE);
 private static final Pattern OUT=Pattern.compile("\\b(debited|sent|withdrawn|withdrawal|paid|payment to|purchase|money out|transferred to)\\b",Pattern.CASE_INSENSITIVE);
 private static final Pattern AMOUNT=Pattern.compile("(?:\\b(USD|ZWG|ZiG|ZAR|EUR|GBP|KES|ZWL|BWP)\\s*|(?:US\\$|\\$)\\s*)(\\d+(?:,\\d{3})*(?:\\.\\d{1,2})?)(?!\\d|[.,]\\d)",Pattern.CASE_INSENSITIVE);
 private static final Pattern REF=Pattern.compile("\\b(?:transaction\\s*(?:id|ref(?:erence)?)|txn\\s*(?:id|ref)|ref(?:erence)?)\\s*[:#=]?\\s*([a-z0-9-]{5,40})\\b",Pattern.CASE_INSENSITIVE);
 @Override public void onNotificationPosted(StatusBarNotification sbn){try{
  if(sbn==null||sbn.getNotification()==null||(sbn.getNotification().flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
  JSONArray rules=CaptureStore.rules(this);JSONObject rule=null;Bundle extra=sbn.getNotification().extras;if(extra==null)return;
  String pkg=sbn.getPackageName();String title=String.valueOf(extra.getCharSequence(Notification.EXTRA_TITLE,"")).trim();
  for(int i=0;i<rules.length();i++){JSONObject r=rules.getJSONObject(i);if(pkg.equals(r.getString("package"))&&title.equalsIgnoreCase(r.getString("sender"))){rule=r;break;}}
  if(rule==null)return; // No processing or retention for non-allowlisted senders.
  String body=String.valueOf(extra.getCharSequence(Notification.EXTRA_BIG_TEXT,extra.getCharSequence(Notification.EXTRA_TEXT,""))).trim();
  if(body.isEmpty()||body.length()>5000||BLOCK.matcher(body).find())return;
  boolean in=IN.matcher(body).find(),out=OUT.matcher(body.replaceAll("(?i)paid to you","")).find();if(!in&&!out)return;
  String segment=body.split("(?i)\\b(?:available balance|new balance|balance|transaction fee|fee|charges)\\s*[:=]?",2)[0];
  Matcher m=AMOUNT.matcher(segment);String curr="",token="";double amount=0;Set<String> found=new HashSet<>();
  while(m.find()){String c=m.group(1);c=c==null?(m.group().toUpperCase(Locale.ROOT).startsWith("US$")?"USD":rule.optString("currencyHint")):c.toUpperCase(Locale.ROOT);if(c.equals("ZIG"))c="ZWG";double a=Double.parseDouble(m.group(2).replace(",",""));if(a<=0||!Double.isFinite(a))return;found.add(c+":"+a);curr=c;amount=a;token=m.group();}
  if(found.size()!=1)return;
  Matcher ref=REF.matcher(body);String reference=ref.find()?ref.group(1).toUpperCase(Locale.ROOT):"";
  String date=new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(new Date(sbn.getPostTime()));
  String type=in&&!out?"Income":out&&!in?"Expense":"";
  boolean ambiguous=in==out||Pattern.compile("\\b(own account|self transfer|internal transfer|cash out|cash in|loan|refund|reimbursement)\\b",Pattern.CASE_INSENSITIVE).matcher(body).find();
  String identity=pkg+"|"+sbn.getKey()+"|"+sbn.getPostTime()+"|"+curr+"|"+amount+"|"+reference;
  byte[] hash=MessageDigest.getInstance("SHA-256").digest(identity.getBytes(java.nio.charset.StandardCharsets.UTF_8));StringBuilder id=new StringBuilder();for(byte b:hash)id.append(String.format(Locale.ROOT,"%02x",b&255));
  JSONObject p=new JSONObject().put("captureId",id.toString()).put("source",title.substring(0,Math.min(80,title.length()))).put("date",date).put("type",type).put("amount",amount).put("currency",curr).put("reference",reference).put("ambiguous",ambiguous).put("description",type.equals("Income")?"Payment received":type.equals("Expense")?"Payment sent":"Payment to review");
  CaptureStore.add(this,p);
 }catch(Exception ignored){/* Never log notification contents. */}}
}
