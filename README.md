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

In 0.6.0 the Netflix website permission supports optional card hiding. Your browser may request renewed approval on upgrade. The feature is off by default. Only known IDs on recognised cards are matched. The extension does not disable playback or modify account preferences. TV apps, individual episodes and unfamiliar layouts are outside coverage.

When enabled and used, the extension checks the fixed public netflix-ids.json feed at most once per day. The feed contains only numbers as strings, with a local fallback. No viewing history is sent to the project. GitHub Pages receives a normal web request. Turn off the switch to restore cards.

Edit docs/catalogue.json after checking the connection and UK platforms, then run python build.py. The builder updates the HTML list, the published ID feed, the extension fallback and the downloadable ZIP. Avoid publishing unverified Netflix IDs. The weekly catalogue review runs separately from the extension.

