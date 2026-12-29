# BBC Blocker

[Read the campaign](https://adamjsmith197-bot.github.io/bbc-blocker/) or [download the extension](https://adamjsmith197-bot.github.io/bbc-blocker/BBC-Blocker.zip).

An independent UK campaign for viewer choice and stronger safeguarding. The page includes non-graphic discussion of child sexual abuse. Sources appear alongside the findings. Please use issues for factual corrections and include a public source. Do not post personal accounts, identifying details of survivors or private documents.

## Browser setup

Extract the ZIP, open Manage extensions in Chrome or Edge, enable Developer mode and choose Load unpacked. Select the directory containing manifest.json. The same files are in the extension directory. Review the permissions first. This is an unpacked extension, with manual updates. To uninstall use Remove.

## BBC Sounds

Turn on Allow BBC Sounds in the popup and reload the Sounds tab. This opt-in exception permits Sounds pages, resources within them and related account hosts. Other BBC pages still redirect. If using Home Control DNS, also enable the Home Sounds exception. DNS access is shared across clients using that Home rule. Clients without this browser extension may regain access to other BBC services. Turn both options off to restore full blocking, then close any open player tabs.

## Behaviour and privacy

Core rules redirect top-level GET visits for 11 domains and subdomains to one fixed GitHub Pages URL. Embedded requests and other methods are blocked. Eight partner domains are optional. The extension can hide links on selected search engines and YouTube. These heuristics can miss content or hide unrelated results. DNS filtering is separate and cannot display a campaign page on its own.

The extension stores switch preferences and the cached ID list locally. It does not append visited paths or queries to the campaign address. Ordinary browser request metadata can reach GitHub Pages, which logs IP addresses for security. No custom analytics or tracking scripts are included. The calculator runs locally.

## Updating the site

Publish the docs directory on main with GitHub Pages. When changing extension files, bump the manifest version and rebuild docs/BBC-Blocker.zip from the contents of extension with manifest.json at the archive root.
## UK streaming guide and Netflix option

The guide records selected UK listings with a check date, platform source and a separate source for the BBC connection. A broadcast credit does not establish a production credit or financial interest. See the guide for attribution. Broadcast metadata from TVmaze is available under CC BY-SA 4.0.

## Netflix profile filtering · 0.7.0

[Try the interactive demo](https://adamjsmith197-bot.github.io/bbc-blocker/netflix-demo.html) without a Netflix account. It uses fictional profiles, keeps changes in memory and resets on reload.

1. Extract the new ZIP and load the folder in Chrome or Edge. For an existing installation update the files, reload the extension and refresh Netflix tabs.
2. Open the extension popup and choose **Profiles & title checklist**. Select everyone or add exact, unique profile display names in selected mode. Each list has separate exceptions. Switch on filtering.
3. Choose your Netflix profile in that tab and check the popup for its status. Visible profile names and profile selections are used when available. An unknown name leaves the tab unfiltered in selected mode. Duplicate names, multiple accounts or switching profiles in another tab can cause incorrect detection.
4. The extension hides recognised cards and covers matching title or watch URLs, attempting to pause media. UK series IDs are not individual episode IDs. This is a browser preference, not parental enforcement. Changes to Netflix layouts and other devices can bypass it.
5. For TVs and apps, choose the same profile in [Netflix parental controls](https://www.netflix.com/settings/restrictions), verify on Netflix and enter the titles. The checklist is manual. Marking Done never modifies your account. Related titles can be affected. See [Netflix guidance](https://help.netflix.com/en/node/114276).

No credentials are collected. Selected names, exceptions, checklist entries and cached catalogue data stay in extension storage in this browser. In selected mode a profile hint can be held in session storage per tab. The extension sends no profile names or viewing history to the project. The fixed public netflix-titles.json feed contains titles, years and IDs only. It is checked daily when enabled and in use, with a manual refresh, hourly retries on failure and cached or bundled fallback. The old netflix-ids.json feed remains for earlier releases.

Edit docs/catalogue.json only after checking the BBC connection and current UK listings. Run python build.py to rebuild the directory, both feeds, standalone demo and extension ZIP. Keep manifest.json at the ZIP root. Test with python test_profiles.py using Playwright Chromium. The weekly review runs separately from the extension.

## Streaming services in 0.8.0

[Try sample profiles](https://adamjsmith197-bot.github.io/bbc-blocker/streaming-demo.html?service=prime). Extract the ZIP, load or reload its folder in Chrome or Edge, then open Manage streaming services. Choose Prime Video, Disney+, Paramount+, NOW, Acorn TV or U. Enable each separately, accept the site prompt if shown and reload the service tab. Netflix settings are preserved. Sky Go has a checklist only.

Choose everyone or add exact profile names. Each service has independent local exceptions and checklists. Selected mode relies on visible names or the last recognised profile in a tab and can miss a switch. The filter hides cards and attempts to cover and pause playback for known links only. Different seasons, episodes, regions, layouts and apps may bypass it. These integrations were tested on simulated pages. They do not manage accounts or provide enforced parental controls.

Prime requests site access including www.amazon.co.uk, with injection there limited to /gp/video/, /Amazon-Video/ and /primevideo/. U uses existing partner-site access. Disable whole-site U blocking in the extension and DNS before using individual filters. Turn off a service and reload open tabs to stop filtering.

The extension checks the shared UK feed daily while in use. No profile names or viewing history are sent. Keep verified service URL identifiers in streamIds in docs/catalogue.json. Leave uncertain identifiers out for checklist-only listings. Run python build.py, python test_profiles.py and python test_streaming.py before release.
