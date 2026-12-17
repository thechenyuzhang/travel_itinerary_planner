# Travel itinerary planner · Which activity occupies 10:00?

**University of Toronto · CSC309 · Team 38**. A React editor, Flux stores and an Express API share one travel plan. The interesting case is a change to a plan that is already open.

| Illustrative action | Expected result |
| --- | --- |
| Put a museum visit at 10:00. | One activity in the slot |
| Choose a café for the same hour. | The café replaces the museum. |
| Reopen the first saved plan. | Index zero is a valid selection. |
| Receive an event for a deleted activity. | The current plan remains intact. |

Two boundaries matter here. The [itinerary store](src/components/userpage/itinerary/ItineraryStore.js) determines which edit is still meaningful. The server must separately decide which account can modify the plan. A correct screen is only one part of that guarantee.

## Offline check

Run `node --test check-venues.cjs` with Node 18 or newer. The [venue adapter](src/server/venues.js) accepts an injected transport. The tests use fictional locations and make no external requests. Missing provider settings disable suggestions. The 2019 Foursquare contract is retained for study and has not been checked against a current provider.

<details>
<summary>Configure the historical app for isolated use</summary>

## Local development

This is a historical React Scripts 2 application. Install from the lockfile with `npm ci` in a compatible environment. Start a disposable local MongoDB instance. Set a fresh `SESSION_SECRET` in the server process, then run `npm start` for the API on port 3001. A second terminal runs `npm run client`. The client proxies API requests to the server.

The default database is `itinerary_local` on the loopback interface. Override it with `MONGODB_URI` only in the server environment. Optional venue credentials belong in `FOURSQUARE_CLIENT_ID` and `FOURSQUARE_CLIENT_SECRET` on the server. Keep them out of React builds. Previously published credentials should be retired by their issuers.

Keep the archive local and use synthetic accounts. Old dependencies, in-memory sessions and the legacy data model need review before any public use. The original phase notes describe historical demo accounts and workflows, with no guarantee those accounts exist locally.

</details>

<details>
<summary>Original course notes and team workflow</summary>

## Course history

* CSC309 - Programming on the Web
  * Branch off of dev, submit PRs. Don't push to dev or master!
  * First time here? Take a look at the **[onboarding document](https://github.com/csc309-winter-2019/team38/wiki/Onboarding)**.
  * Check the **[Wiki](https://github.com/csc309-winter-2019/team38/wiki)**.
  * Track progress on the **[kanban board](https://github.com/csc309-winter-2019/team38/projects/2)**.

</details>
