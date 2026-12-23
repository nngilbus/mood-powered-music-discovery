# Discovery Mode

**Live app:** https://mood-powered-music-discovery.lovable.app

## What it is
Discovery Mode turns music discovery into a conversation. Tell it how you feel in your own words, or tap a mood, and Spotty, a friendly avatar you can customize, suggests 7 songs that fit, each with a one-line reason. Open any song in Spotify, mark it ♥ or ✕, and tell Spotty what you think to get the next 7. It's for listeners who are tired of hearing the same songs on repeat.

It started as a Spotify product concept from user research I did with Jaime Wong Pagano, Mabel Teo and Saumya Lohia in another class (interviews plus 8 usability tests). This is my working build of its first release for ENGIN 170E.

## How to run it
1. Open https://mood-powered-music-discovery.lovable.app. No account needed.
2. Tap a mood card or type how you feel, then press Send.
3. Tap **Open in Spotify** on any song, mark songs ♥ or ✕, and type feedback (like "less mainstream") for 7 more.
4. Tap Spotty to change its look.

To run the code locally (needs Node.js):
```sh
git clone https://github.com/nngilbus/mood-powered-music-discovery
cd mood-powered-music-discovery
npm i
npm run dev
```

## How I used AI to build it
- I used **Lovable** to build the app from plain-language prompts and a screenshot of our high-fidelity Figma prototype, and **Claude** to scope the project, review the live site, and draft my course write-ups.
- **What I didn't accept:** when Claude reviewed the live site, it found that most picks were mainstream hits (Eminem, Queen, Avicii), even though finding lesser-known artists is the whole point. I decided that broke the core promise and had Lovable tighten the rules so every set includes at least 3 lesser-known artists.
- **What the testing caught:** Claude ran a distress message through the app, which replied kindly but offered no real help. I had Lovable add a support card with the 988 Suicide & Crisis Lifeline, and the app now shows fewer, gentler songs in that case.
- **What I removed:** All / Music / Podcasts tabs that looked clickable but did nothing.
- **What I kept and changed:** Spotty, the avatar from our Figma design. Usability testers had mixed reactions to a one-size avatar, so each listener can customize its skin tone, hair and eyes (saved only on their device). Spotty also reacts when you love or skip a song.
- My part was the decisions: which project to build, which AI suggestions to keep or reject, and keeping the scope small. Claude drafted the AI's song-picking rules and test plan from my user research.
- The app uses an AI model to pick songs and write the reasons. Album art comes from a public iTunes lookup.

## What it does not do yet
It doesn't connect to your Spotify account, so it can't auto-play songs, save playlists or learn from your listening history. The AI can occasionally suggest a song that doesn't exist, which is why every song opens a real Spotify search so you can check.
