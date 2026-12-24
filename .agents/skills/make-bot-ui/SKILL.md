---
name: make-bot-ui
description: >-
  Use when building a custom UI (page, dashboard, buttons) that should wake a
  Codex task over a webhook, when the user must provide a webhook sender key, or
  when exposing that UI on Tailscale.
disable-model-invocation: true
---
# How to make a bot UI

Build a page the user clicks. A server-side webhook receives the action and dispatches a Codex task. Keep the sender key on the server. Do not put the sender key in the browser, in chat, or in this skill.

## Set up the webhook receiver

Use an existing Codex-backed webhook receiver if the project provides one. Otherwise, add a server-side POST route in the app’s existing stack. Authenticate the request and validate a small JSON schema. Dispatch only a fixed set of actions, each mapped to a server-defined brief. Pass the validated fields to Codex as data. Use the available server-side Codex integration, or a noninteractive Codex CLI job in an explicitly scoped working directory. Use the feature role in **setup-pstack** when selecting a model and effort. Keep any credentials server-side and use the harness’s secret mechanism when user input is required.

## Host the page on this computer

Configure the receiver URL and any sender secret on the server. Have the browser POST the selected action to the app server. When the receiver runs separately, forward a JSON object with the documented fields and use the receiver’s authentication contract. Use a request timeout and verify the full path with a harmless test action before handing it back.

If the UI is meant for tailnet peers, bind its server to the tailnet interface or an appropriate non-loopback address and protect access as required by the app.

## Put the page on the tailnet

Agents on this computer share one Tailscale node. Do not create a second hostname on a node that is already online.

If `tailscale status` shows an online node, skip install. Read the hostname from `tailscale status`. Read the IPv4 address from `tailscale ip -4`. Give the user both URLs:

- `http://<hostname>.<tailnet>.ts.net:<port>`
- `http://<100.x.x.x>:<port>`

Use HTTP. Do not add HTTPS unless the user asks.

If Tailscale is not installed, install it:

```
curl -fsSL https://tailscale.com/install.sh | sudo sh
```

Then start the node with a short hostname:

```
sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false
```

The command prints a login URL. Send that URL to the user. The user approves the machine in the browser. Do not ask for Tailscale credentials. Do not type them.

After the node is online, confirm with `tailscale status` and `tailscale ip -4`.
Probe `http://<100.x.x.x>:<port>/` and expect HTTP 200.

If the login URL expires, run `tailscale up` again and send the new URL.
