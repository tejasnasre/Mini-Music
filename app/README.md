# Mini Music app

The mobile app, built with Expo SDK 58. It needs the [API](../api/README.md) to be running or deployed.

## Running locally

Create `.env` in this folder:

```bash
EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000   # or your deployed API
```

```bash
bun install
bun run android   # or: bun run ios
```

Expo Go doesn't work, because the player and storage use native code. After the first build, `bun start` is enough unless a native package or `app.json` changes.

## Building the APK

Builds run on [EAS](https://expo.dev/eas), so Android Studio isn't needed.

### First time only

1. Log in:

   ```bash
   bunx eas-cli login
   ```

2. If you forked this repo, link your own Expo project. Remove `owner` and `extra.eas` from `app.json`, change `android.package`, then run:

   ```bash
   bunx eas-cli project:init
   ```

3. Save the address of your deployed API in EAS. `.env` isn't uploaded, and without this the app can't load any music:

   ```bash
   bunx eas-cli env:set production --name EXPO_PUBLIC_API_URL --value https://<your-api> --visibility plaintext
   ```

### Every build

Commit your changes, then run:

```bash
bunx eas-cli build --platform android --profile production
```

Say yes if it offers to create a keystore on the first build. When it finishes, open the link on your phone to install the APK. The version code goes up by itself; change `version` in `app.json` for a new version name.

### Which profile

| Profile | Use it for |
| --- | --- |
| `production` | The final APK to install and use |
| `preview` | Testing a release build before the final one |
| `development` | Coding, with the dev menu and fast refresh |

`production` and `preview` make the same size of APK. Each reads its own EAS environment, so set `EXPO_PUBLIC_API_URL` for `preview` too if you use it.

### Keeping it small

These are set in `app.json` under `expo-build-properties`:

- `buildArchs`: only `arm64-v8a`, which covers nearly all current phones. Add `armeabi-v7a` for old 32-bit phones; the APK gets bigger.
- `useLegacyPackaging`: compresses native libraries. The APK is smaller, but it takes more space once installed.
- `enableMinifyInReleaseBuilds` and `enableShrinkResourcesInReleaseBuilds`: remove unused code and resources.

### Updating and signing

Android only updates the app if the new APK is signed with the same key. EAS keeps that key, so **don't delete the Expo project**. To save a backup, run `bunx eas-cli credentials` and never commit the file.

A development build is signed with a different key. Uninstall it before installing the APK, which also deletes its playlists and downloads.
