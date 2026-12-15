# app.kasnak.org

This repository puts **Kasnak Web**, embroidery design in your browser, online at **https://app.kasnak.org**.

There is no app code here. The source, issues and releases are in [Kasnak/Kasnak](https://github.com/Kasnak/Kasnak)
(`apps/web`), under the AGPL-3.0 licence.

## How it stays up to date

Twice an hour, [publish.yml](.github/workflows/publish.yml) compares the version on Kasnak's `main` branch with the one
online ([version.txt](version.txt)). When it changed, it builds the app from that code, runs its tests, starts it in a
browser ([smoke.mjs](smoke.mjs)) and publishes it. If any step fails, the old version stays online.

To publish `main` right away: **Actions ▸ Publish Kasnak Web ▸ Run workflow**.

Your designs are kept in your own browser. Kasnak Web has no server and sends them nowhere.
