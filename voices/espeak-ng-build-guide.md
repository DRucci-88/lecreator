# Building eSpeak NG from source on Windows (learning exercise)

Source: `C:\dev\espeak-ng` (git clone, commit 5790a03d, 2026-12-10, version 1.52.0-752).
Method: CMake + Visual Studio compiler, the same commands upstream CI uses
(`.github/workflows/windows.yml` in the clone).

> Kokoro does **not** need this. Its `misaki[en]` dependency installs `espeakng-loader`, a Python
> package that ships its own eSpeak NG library and data inside `.venv`. This build is for learning
> how a C project is compiled on Windows, and gives you a working `espeak-ng.exe` to play with.

## What's on this laptop (checked 2026-12-13)
- CMake 4.5.1 at `C:\Program Files\CMake\bin` (not yet on PATH in the terminal I checked)
- Visual Studio Build Tools 2019 with the MSVC C compiler 14.29 (toolset v142)
- Windows SDK 10.0.19041

## The big picture

```
CMake (configure) → Visual Studio solution in build\ → MSBuild + MSVC compile the C code
→ espeak-ng.exe + libespeak-ng.dll → the new exe compiles dictsource\ into espeak-ng-data\
```

- **CMake is not a compiler.** It's a *build-system generator*: it reads `CMakeLists.txt` and writes
  project files for a real build tool (here, Visual Studio's MSBuild).
- **MSVC (`cl.exe`)** is the actual C compiler, from the VS Build Tools.
- **espeak-ng-data** is the voice data (phoneme tables, dictionaries per language). It's compiled from
  the text sources in `dictsource\` and `phsource\` *by the espeak-ng program you just built*.

## Step 1: Open a fresh PowerShell and check the tools

```powershell
cmake --version
```
Expect `cmake version 4.5.1`. If PowerShell says "not recognized", the installer didn't add CMake to
PATH: re-run the CMake `.msi` and choose "Add CMake to the system PATH", or call it by full path
`& "C:\Program Files\CMake\bin\cmake.exe" --version`.

You do **not** need the "Developer PowerShell": CMake finds Visual Studio by itself.

## Step 2: Configure

```powershell
cd C:\dev\espeak-ng
cmake -B build -A x64 -DUSE_ASYNC=OFF -DBUILD_SHARED_LIBS=ON
```

| Flag | Meaning |
|---|---|
| `-B build` | Put all generated/compiled files in `build\` ("out-of-source build"). The source stays clean; delete `build\` to start over. |
| `-A x64` | Build 64-bit. |
| `-DUSE_ASYNC=OFF` | Turn off asynchronous audio playback, which needs the extra `pcaudiolib` library. Upstream's Windows CI does the same. Side effect: no live audio, so you write WAV files with `-w`. |
| `-DBUILD_SHARED_LIBS=ON` | Also produce `libespeak-ng.dll`, the library other programs (like Python phonemizers) load. |

Good output includes lines like:
```
-- Building for: Visual Studio 16 2019
-- The C compiler identification is MSVC 19.29...
-- Configuring done
-- Generating done
```
Look inside `build\`: there is now an `espeak-ng.sln`. That's what CMake generated.

## Step 3: Compile

```powershell
cmake --build build --config Release
```
- Visual Studio is a *multi-config* generator: one `build\` folder holds both Debug and Release.
  `--config Release` picks the optimized one.
- Takes a few minutes. Many compiler warnings are normal; only lines with `error` matter.
- At the end it also compiles the language data.

If you want to be sure the data is built:
```powershell
cmake --build build --config Release --target data
```

## Step 4: Run the test suite

```powershell
ctest --test-dir build -C Release --output-on-failure
```
`ctest` runs the project's own tests. Expect a summary like `100% tests passed` (or a list of failures).

## Step 5: Find what you built

```powershell
Get-ChildItem build -Recurse -Include espeak-ng.exe, libespeak-ng.dll | Select-Object FullName
Get-ChildItem build -Directory -Recurse -Filter espeak-ng-data | Select-Object FullName
```

## Step 6: Use it

Replace `<exe>` with the `espeak-ng.exe` path from Step 5.
`--path` points to the folder that **contains** `espeak-ng-data`.

```powershell
# English to a WAV file, then play it
& "<exe>" --path=C:\dev\espeak-ng\build -w C:\dev\hello-en.wav "Hello from my own build of eSpeak."
Invoke-Item C:\dev\hello-en.wav

# Indonesian voice
& "<exe>" --path=C:\dev\espeak-ng\build -v id -w C:\dev\halo-id.wav "Selamat pagi. Dikotomi kendali adalah ide sederhana."
Invoke-Item C:\dev\halo-id.wav

# Show the phonemes (IPA) instead of speaking: this is exactly the job eSpeak does for Kokoro
& "<exe>" --path=C:\dev\espeak-ng\build -q --ipa "Epictetus and Marcus Aurelius"
& "<exe>" --path=C:\dev\espeak-ng\build -v id -q --ipa "Henry Manampiring, Filosofi Teras"

# List all voices/languages
& "<exe>" --path=C:\dev\espeak-ng\build --voices
```

It will sound robotic. That's expected: eSpeak is a rule-based *formant* synthesizer from the
pre-neural era. Its strength is turning text into phonemes for many languages (including
Indonesian), which is why modern neural TTS models still use it as a helper.

## Step 7 (optional): Install to a fixed folder

```powershell
cmake --install build --config Release --prefix C:\dev\espeak-ng-install
```
Copies the exe, dll and data into one clean folder. Add `C:\dev\espeak-ng-install\bin` to your PATH
if you want to type `espeak-ng` anywhere.

## Troubleshooting

| Message | Cause | Fix |
|---|---|---|
| `cmake : The term 'cmake' is not recognized` | CMake not on PATH | See Step 1 |
| `No CMAKE_C_COMPILER could be found` | VS Build Tools missing the C++ workload | Visual Studio Installer → Build Tools 2019 → Modify → "Desktop development with C++" |
| `Windows SDK ... not found` | SDK missing | Same installer, add a Windows 10/11 SDK |
| Weird errors after changing flags | Stale configuration | Delete `build\` and repeat Step 2 |
| `espeak-ng` says it can't find data | Wrong `--path` | Point `--path` at the folder that *contains* `espeak-ng-data` |
