# Casefiles Dullsville test builds

The website for sharing test builds of Casefiles Dullsville, a pixel detective game for Android and Windows.

It's online at https://casefiles-dullsville.gh0stfish.workers.dev

The game files are under [Releases](../../releases), not in the code here.

## Adding a new build

1. Make a new release here and upload the Android `.apk` and the Windows `.zip`.
2. Open `builds.js`, copy the newest entry, paste it at the top of the list and change it. Put in the links to the two files, their sizes, the date and what changed.
3. Save it. The page draws itself from that list, so nothing else on the page needs changing.
4. Put the changed files online. The site isn't linked to this repository, so saving here doesn't change it by itself.

## The report form

Testers can record a voice message or type. `cloudflare/worker.js` takes what they send and keeps it. Opened from a folder or from GitHub Pages, the page looks right but reports can't be sent.

The developer reads and listens to them at `/reports`, with a password. The password isn't in this repository.

## How it's hosted

A Cloudflare Worker called `casefiles-dullsville`. The page and its pictures are its static files (everything here except `cloudflare/`, this file and `.gitignore`). `cloudflare/worker.js` is its code, and it needs these bindings:

| Name | What it is |
| --- | --- |
| `REPORTS` | KV namespace `casefiles-dullsville-reports`, where reports are kept |
| `SENDING` | Rate limit, 10 a minute |
| `READING` | Rate limit, 60 a minute |
| `REPORTS_PASSWORD` | Secret, 12 letters or longer. `/reports` stays closed without it |
