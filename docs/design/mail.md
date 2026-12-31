# Emails

Three layouts, by what the email is for. The code is in
`apps/api/src/modules/shared-modules/mail`.

| Layout | Emails | Looks like |
|---|---|---|
| **Card** (`cardMail`) | The three codes, a message from us, a new operator | One cream card on a plain colour: a small drawing, the title, what to do. The code sits in a pale box of the same colour. |
| **Ticket** (`ticketMail`) | Week, month and year recaps, and a quiet one ("Blank") | The share ticket, straight, on pink. Days active is the number; the stub has the dates and what they did most. |
| **Front page** (`frontPageMail`) | A contest ends: you won, you earned an accolade, someone else won, nobody did | Newsprint, one block of colour with the news in it, one headline. |

Tickets and front pages are for moments people share. Codes and plain messages
stay on the card and stay simple: the title says what the email is for, no jokes.

| Email | Colour | Drawing |
|---|---|---|
| Confirm your email | mint | envelope with a tick |
| Reset your password | teal | padlock |
| Confirm your new email | yellow | two envelopes |
| A message from us | violet | megaphone |
| New operator | pink | key |

**Rules**

- **The subject carries the news:** "481920 is your Beatset code", "Your week: 6 days active", "Ada won Office push-ups".
- **The code is one piece of real text,** so it can be copied and phones can offer to fill it in.
- **Nothing important is a picture.** With pictures blocked, every email still says everything.
- **No SVG and no pictures written into the page.** Email apps drop them. Drawings are PNGs the API serves at `/mail-art/v1/…` (`art/mail-art-data.ts`), so they ship with the emails. Change the version when a picture changes.
- **Archivo Black only loads in some apps** (Apple Mail). Gmail and Outlook show their heaviest plain face, so sizes leave room for it.
- Nothing is tilted: Gmail ignores it.
- Names and accolades shrink to stay on one line (`fitWord`).
- Tables and inline styles only. 420 wide at most.
- Every email also has a plain version.
