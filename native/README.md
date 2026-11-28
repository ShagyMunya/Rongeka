# Rongeka mobile payment capture

## Android prototype
Android's notification listener is opt-in. In the installed app, open **More > Transaction inbox > Automatic capture**. Configure the exact notification app package and sender title (for SMS notifications the package is your SMS client, not the payment provider). A rule might look like:
```json
[{"package":"com.google.android.apps.messaging","sender":"Your payment sender","currencyHint":"USD"}]
```
This is illustrative, not a verified EcoCash sender. Use exact titles shown on your own device. Empty rules disable processing. Grant notification access in Android Settings, then send a genuine test payment and reopen Rongeka or tap Sync detected payments. Confirm the amount, direction and currency before posting. Never grant access to an app you do not trust. Android grants broad listener access; this implementation ignores notifications outside configured app/title pairs and discards raw bodies after parsing. No SMS database permission is requested. No payment messages are sent to OpenAI.

The prototype detects new notifications; it does not read historical SMS. Android may redact notification contents or group SMS alerts; unsupported messages require manual entry. Duplicate references are blocked; without a reference, similar amounts require review. Transfers between your own accounts should be dismissed or reconciled, not treated as new income. Currency conversion is not automatic.

### Build
Requires Node, Java 17, Android SDK platform 35 and Gradle 8.11.1.
From repo root:
```sh
npm install
npm test
npm run build -- --base=./
mkdir -p native/android/app/src/main/assets
cp -r dist/. native/android/app/src/main/assets/
gradle -p native/android assembleDebug
```
Windows PowerShell: use npm.cmd and Copy-Item dist/* native/android/app/src/main/assets -Recurse after creating the directory.
APK: native/android/app/build/outputs/apk/debug/app-debug.apk. The GitHub Android workflow also uploads a debug APK if successful.
The native app has separate local storage from the browser and is an offline prototype. The current local Vite OpenAI endpoint is not available inside the native app. No release signing, store publication, physical-device testing or production security review is claimed.

## iPhone
iOS does not expose an Android-style notification listener. Use a sender-specific Message personal automation in Apple Shortcuts where the OS makes the incoming message available, or manually share/copy the confirmation. Configure a Shortcut to construct a dictionary with the message text, provider name, local date as yyyy-MM-dd, and optional currency hint. Save the dictionary as a JSON file in Files. Import it in Rongeka's Transaction inbox > Import from iPhone Shortcuts. Example file:
```json
{"source":"My bank","message":"Received USD 25.00. Ref ABC123456","date":"2026-11-28","currencyHint":"USD"}
```
An array of up to 100 entries is accepted. Do not include unrelated messages, passwords or codes. Shortcut automation behavior depends on iOS version, sender and available inputs. The file import works in the browser; a native iOS app/share extension and fully automatic iOS capture are not yet implemented.
