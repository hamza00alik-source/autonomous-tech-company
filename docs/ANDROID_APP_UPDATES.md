# AIIT Android app updates

## In-app updater

The Owner app's **App update** tab checks the latest GitHub Release for this repository. It only accepts an APK asset named `AIIT.apk` hosted under this repository's official GitHub Releases URL. Before opening Android's installer it checks that the APK is valid, uses the AIIT package ID, and has a higher version code than the installed app.

Android owns the final install confirmation. The user must approve the install in Android. The updater never installs silently and never downloads APKs from arbitrary hosts.

A compatible in-place update keeps app-private files (including the downloaded local model) and WebView local records. Android will reject an update if its signing certificate differs from the installed app.

## Permanent release signing is required

Do not publish a signed release until one permanent keystore has been created and safely backed up. Never commit the keystore or its passwords to this repository.

AIIT's permanent signing keystore has already been generated and supplied to the owner in a private ZIP package. Use that exact `aiit-release.jks` file and the matching values in `github-secrets.txt`; do not generate a replacement key. Its alias is `aiitrelease`. In GitHub, open **Settings → Secrets and variables → Actions** and create these four repository secrets using the exact values from that file:

- `AIIT_RELEASE_KEYSTORE_BASE64`: complete one-line base64 value
- `AIIT_RELEASE_STORE_PASSWORD`: keystore password
- `AIIT_RELEASE_KEY_ALIAS`: `aiitrelease`
- `AIIT_RELEASE_KEY_PASSWORD`: key password

Keep the JKS file and both passwords in a secure private backup. Never commit or share them. If any secret was entered incorrectly, correct it using the original private package; do not generate a new key.

Do not share these values in issues, commits, chat, or workflow logs. The signed release workflow intentionally fails if any secret is missing.

## Publishing an update

1. Increment `versionCode` and `versionName` in `mobile/app/build.gradle`. The numeric release tag must correspond to the app version: e.g. versionName `0.3.0` maps to versionCode `300` and tag `v0.3.0`; `0.3.1` maps to `301` and tag `v0.3.1`.
2. Push a tag matching the version (for example `v0.3.0`). The signed release workflow builds the APK and publishes it as `AIIT.apk`.
3. Open AIIT → **App update** → **Check for updates** → **Download and install update**. Confirm the Android installer prompt.

## One-time migration warning

The earlier CI debug APKs were not configured with a persistent signing key. A release signed with the new permanent key may not install over an older debug-signed copy. Do not uninstall the currently installed app until you have exported a backup of local records and accepted that the model may need to be downloaded again. After the one-time migration, every future release must use the same permanent keystore.

The current debug APK remains for CI/testing only. It is not the signed release channel used by the in-app updater.
