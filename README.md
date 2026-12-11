# Thedi (தேடி)

Thedi means "seeking" in Tamil. It is our entry for Code Relay 5.0 at IIT Bhubaneswar: Web2 track "AI for Bharat", sub-track Governance & Public Services. We are team Brahmastra from St. Joseph's College of Engineering, Chennai.

**Try the working sample:** https://vidhusanv17.github.io/thedi/

The failure path opens directly at https://vidhusanv17.github.io/thedi/?s=dispute

## The problem

A vehicle hits someone and drives away. If it is never identified, Section 161 of the Motor Vehicles Act gives the family ₹2,00,000 for a death and ₹50,000 for grievous hurt, through the Hit and Run Scheme of 2022. Most families never claim it. India recorded 68,584 hit-and-run accidents in 2024; in 2025-26, up to February, 7,348 claims were paid. To claim, a family has to know that the scheme exists, collect papers from the police station, the hospital, the local body and the bank, and fill forms printed in English or Hindi.

Every fact the claim needs is already in a government record. So Thedi takes the claim to the family, not the family to the offices.

## What Thedi does

An agent watches the accident records. If the vehicle is still not identified after 30 days, it drafts the notice the police must give the family. Once the station house officer signs it, the agent calls the family on a keypad phone, in their own language. After the family agrees, it builds the claim file from the records, each field marked with its source. A helper takes the signature at the family's door, without a network if need be. Three people sign: the station house officer (the notice), the RDO (who the rightful claimant is) and the Collector (the sanction). The agent prepares everything and decides nothing.

## What you can do in the sample

You play the family and the three officers. One button moves the clock and the agent, the keypad answers the calls, and the officer desk signs.

- **Usual path.** From the accident record on day 0 to the money in the account and the closing call on day 61.
- **Failure path: two people claim.** The victim's father rings about the same case. The agent stops before the bank step, keeps both statements, ranks nobody and puts a red flag at the top of the RDO's queue. Only the RDO can decide.
- **On any call,** key 9 stops the case: the file freezes and the call data is deleted. Key 0 hands the case to a person.
- **A missed call** makes the agent call back with the status.
- **"Let the agent try to sign"** shows the refusal, which also goes into the record of actions.
- **"What if the police now identify the vehicle?"** pauses the claim, because it then belongs to the accident claims tribunal.
- **The helper's tablet** saves the thumb impression without a network, syncs later, and ignores the same item if it arrives twice.

## What is real here and what is simulated

Real, and covered by tests: the rules. Eligibility and amounts, the clocks the Scheme sets, the consent record, the rule that only the named officer can sign, the stop on a claimant dispute, withdrawal, the offline sync that is safe to repeat, the record of every action, and the matching of a name written in Tamil against the same name in English letters.

Simulated:

- **The phone call.** A keypad on the page stands in for the voice call. No call is placed and no speech model runs. "Read aloud" uses the browser's own voice, and speaks Tamil only if your browser has a Tamil voice.
- **The government systems.** `src/data.js` holds one made-up case, shaped like the records that Form I of the Scheme draws on (eDAR, CCTNS, the hospital, the civil registration system, the bank). Nothing is fetched from a real system.
- **The officers and the calendar.** You are the officers, and a day counter stands in for time.

All data is made up. No real person, record number or account appears in this repository.

## Run it

It is a static page with no dependencies and no build step.

    git clone https://github.com/vidhusanv17/thedi.git
    cd thedi
    python3 -m http.server 8000      # then open http://localhost:8000
    node --test                      # the rule tests; we ran them on Node 24

Opening `index.html` straight from the disk does not work, because browsers do not load JavaScript modules from a file path.

## Where things are

| File | What it holds |
|---|---|
| `src/engine.js` | The case, the clocks, the three sign-offs, consent, claimant disputes |
| `src/file.js` | Building the file from records, the helper's offline items, payment, the paths that stop a case |
| `src/names.js` | Matching Tamil and English spellings of a name |
| `src/script.js` | What the family hears and reads, in Tamil and English |
| `src/data.js` | The made-up case |
| `src/view.js`, `src/app.js`, `styles.css`, `index.html` | The page |
| `tests/engine.test.js` | 16 tests of the rules |

## Sources for the figures

- Lok Sabha Unstarred Question 6419, answered on 2 April 2026 (accidents, claims).
- Supreme Court, S. Rajaseekaran v. Union of India, order of 12 January 2024 (the notice by the police after 30 days).
- Compensation to Victims of Hit and Run Motor Accidents Scheme, 2022 (amounts, forms, time limits).

## Licence

MIT. See `LICENSE`.
