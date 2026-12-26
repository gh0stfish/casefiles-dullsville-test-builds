# Casefiles Dullsville test builds

The website for sharing test builds of Casefiles Dullsville, a pixel detective game for Android and Windows.

The game files are under [Releases](../../releases), not in the code here.

## Adding a new build

1. Make a new release here and upload the Android `.apk` and the Windows `.zip`.
2. Open `builds.js`, copy the newest entry, paste it at the top of the list and change it. Put in the links to the two files, their sizes, the date and what changed.
3. Save it. The page draws itself from that list, so nothing else needs changing.

## The report form

Testers can record a voice message or type. The form is made for Netlify, which keeps what people send. It only works when the site is hosted there with form detection turned on. Opened from a folder or from GitHub Pages, the page looks right but reports can't be sent.
