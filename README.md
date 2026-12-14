# private-gaming-club

Simple static website for a private members gaming club (social / non-real-money by default). Inspired by patterns from licensed operators, private clubs, and social platforms. Includes membership info, events, activities, and responsible-play resources.

**Important:** Calling a club “private” does not make gambling lawful. Requirements depend on jurisdiction, whether real money or prizes are involved, operations, licensing, payments, privacy, and responsible-gambling rules. This is not legal advice — consult a qualified local professional.

## Pages
- `index.html` — Home
- `membership.html` — Membership / onboarding
- `events.html` — Events calendar placeholder
- `activities.html` — Activities / games information
- `responsible.html` — Responsible play resources
- `about.html` — About and disclaimers
- `styles.css` — Shared styles
- `.nojekyll` — Skip Jekyll processing

## Deploy to GitHub Pages
1. Go to the repository **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, select **Deploy from a branch**.
3. Choose branch **main** and folder **/(root)**.
4. Click **Save**.
5. After a few minutes the site will be available at:
   **https://galger66.github.io/private-gaming-club/**

All content is placeholder and for early-stage planning only.

## Music
`music.js` adds a glowing NEON BEATS control: play/pause, four original procedural synthwave tracks, volume, and a level meter. Nothing is a third-party recording. Browsers start sound only after a click.

## Play chips
Enter Club lets a visitor pick or randomize a character and username. A new name starts with 5,000.00 play chips, saved only in that browser. Chips have no cash value and cannot be redeemed. This is not a real-money account.

## Chip loop
- New name: 5,000.00 play chips.
- Free chips stop at 5,000.00.
- Event seat: 25 chips burned. Not paid to the club.
- At zero, that character is out. Restart requires a different character. A new username can use any character and starts at 5,000.00.
- Games: Blackjack / 21 with Inez, craps with Benny, Texas Hold'em with Cass. Play chips only. No rake, no cash-out.
- The header shows the last change, such as `seat fee −25.00` or `out of chips`.
- No shop, no rake, no cash-out, no automatic refill.
