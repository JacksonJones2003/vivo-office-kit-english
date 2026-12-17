# Third-party software

## scrcpy

Wi-Fi phone audio uses **scrcpy** by Genymobile (Romain Vimont and contributors): <https://github.com/Genymobile/scrcpy>

scrcpy is not included in this patch. The first time you choose Wi-Fi audio, the patch downloads the official scrcpy release (v5.0.1, `scrcpy-win64-v5.0.1.zip`) from scrcpy's GitHub releases. It checks the download against its published SHA-256 before using it, and keeps it in `%LOCALAPPDATA%\vivo-office-kit-english-watcher\scrcpy`. That folder includes scrcpy's own `LICENSE.txt`.

scrcpy is licensed under the Apache License, Version 2.0:

    Copyright (C) 2018 Genymobile
    Copyright (C) 2018-2026 Romain Vimont

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

        http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.

The scrcpy download also contains Android's `adb` and other components under their own licenses, listed in scrcpy's release.

## iCloud Photos service components

The Windows iCloud service executable is built with these third-party components:

- **Python 3.12** — Python Software Foundation License 2.0.
- **PyInstaller** — GPL-2.0-or-later with its bootloader exception.
- **pyicloud** — MIT License; <https://github.com/timlaing/pyicloud>.
- **Pillow** — HPND License; **pillow-heif** — BSD-3-Clause; used only to convert HEIC previews.
- **keyring** — MIT; **cryptography** — Apache-2.0 or BSD-3-Clause; **requests** — Apache-2.0; **fido2** — BSD-3-Clause; **srp** — MIT; **pydantic** — MIT; **protobuf** — BSD-3-Clause.

The executable embeds the corresponding package metadata and licenses. This project is not affiliated with or endorsed by Apple.

## Google Photos mark

The Google Photos pinwheel used by the Windows launcher card and sidebar entry is adapted from the [`googlephotos` icon](https://github.com/simple-icons/simple-icons/blob/develop/icons/googlephotos.svg) in **Simple Icons**, which is released under CC0 1.0. Google Photos and the Google Photos logo are trademarks of Google LLC. This project is unofficial and is not affiliated with or endorsed by Google.
