# Gun sound credits

`guns.mp3` holds every gunshot, reload and dry-fire sound in the game. All of them are real recordings from
**The Free Firearm Sound Library** by **Still North Media** (Ben Jaszczak), funded on Kickstarter in 2014 and released
into the public domain under **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/). No attribution is
required, but credit where it is due.

- Original project: https://www.kickstarter.com/projects/bjjaszcz/the-firearm-sound-library
- Mirror used: https://github.com/buddingmonkey/FreeFirearmsSFXLibrary (CC0-1.0, includes the master sheet)

Clips were trimmed, faded, normalised and packed into one mono MP3 by `scripts/gun-audio.py`.

| In game | Recording used |
| --- | --- |
| 9mm pistol, dual 9mms | Walther PPQ 9mm, near (X_39P); mag out/in, slide release, dry fire (X_3, X_4, X_11, X_18) |
| Silenced 9mm | Walther PPQ 9mm suppressed, mic at muzzle (X_43) |
| .357 Magnum | Smith & Wesson 642 .38 Special (V_27P); cylinder open, extract, load, close, dry fire (V_9, V_3, V_2, V_10, V_5) |
| Pump shotgun | Charles Daly pump 12 gauge (H_21P); shell into breach, full cycle, dry fire (H_7, H_6, H_8) |
| Double barrel | Benelli Nova 12 gauge (O_21P); open/insert/close action (O_0, O_7, O_1) stand in for the break-open |
| Uzi | Carl Gustav M45 "Swedish K" 9mm SMG (G_31P); mag out/in, bolt (G_9, G_8, G_2) |
| M16 | AR-15 5.56 (D_32P); mag out/in, bolt drop, dry fire (D_3, D_4, D_13, D_16) |
| Golden AK-47 | AK-47 7.62x39 (C_28P); mag out/in, charging handle (C_11, C_10, C_14) |
| Golden Deagles | Colt 1911 .45 shot pitched down (A_42P); mag out/in, slide (A_3, A_4, A_11) |
| Gold grenade launcher | Mossberg 190 12 gauge shot pitched down into a thump (N_30P); Nova action sounds |

The shell-casing tinkle after a shot is still synthesized in code.

# Car crash

`crash.mp3` is **"Crash.wav" by CogFireStudios** on Freesound (https://freesound.org/people/CogFireStudios/sounds/420356/),
released under **CC0 1.0**. The file is Freesound's HQ preview, used as is. js/carsound.js plays it for every car crash
(softer, duller and cut short for a nudge). Picked by Tristan 2026-12-06.

# Engines

`engines/*.wav` are seamless loops (and one start) cut from Freesound HQ previews, all released under **CC0 1.0**,
mono 32 kHz, rms-normalised. js/enginesound.js crossfades and pitches them by the revs. Cut by `tools/engines/extract.js`
(spec in `tools/engines/spec.json`). Picked 2026-12-07 after Tristan asked for real recordings. van_3700 and sport_rev were cut from an
engine that was speeding up; `tools/engines/flatten.py` takes that climb out (2026-12-25).

| File | Used for | Recording |
| --- | --- | --- |
| van_start | the Oofmobiel starting | "T4-19TD-2000-Start.wav" by grauxonen (VW T4 1.9 TD van), https://freesound.org/people/grauxonen/sounds/679694/ |
| van_idle | van idle | "T4-19TD-2000-Engine-Loop.wav" by grauxonen (VW T4 1.9 TD van), https://freesound.org/people/grauxonen/sounds/679693/ |
| van_1400, van_2900 | van driving | "Diesel-drive.wav" by fastson (TDI, mic in the engine bay), https://freesound.org/people/fastson/sounds/243783/ (134-137 s, 113-117 s) |
| van_3700 | van high revs | "3008gtrevving.wav" by Mihacappy (1.5 BlueHDi turbo diesel), https://freesound.org/people/Mihacappy/sounds/865222/ (16.5 s) |
| car_idle | Kever, T3 | "Vehicle_Car_Peugeot_308_Idle_Exterior_Loop_Mono_02.wav" by Nox_Sound, https://freesound.org/people/Nox_Sound/sounds/522225/ |
| car_idle2 | petrol cars, Eend, Daf | "car idle" by seth-m (2002 Mini Cooper 1.6), https://freesound.org/people/seth-m/sounds/269771/ |
| sport_idle, sport_rev | Countach, Phantom | "Car, BMW M6, Start, Idle, Accelerate" by Kinoton, https://freesound.org/people/Kinoton/sounds/478597/ (2.4 s, 17 s) |
| truck_idle | trucks idling | "engine_idle_loop.wav" by ReadeOnly, https://freesound.org/people/ReadeOnly/sounds/186935/ |
| truck_load | trucks pulling | "truck big diesel engine work up a hill sustained rev and pass by2" by kyles, https://freesound.org/people/kyles/sounds/637914/ |
| road | tyres/wind under every moving car, the electric politie | "electric car - bmw i3 - driving - M+S 48k24b.WAV" by tferrino, https://freesound.org/people/tferrino/sounds/405285/ |
