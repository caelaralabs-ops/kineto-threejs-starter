# Kineto Three.js starter

A small three-lane running game in plain JavaScript and [Three.js](https://threejs.org), with the six calls of the [Kineto](https://kinetosdk.xyz) script tag already wired in. There is no build step.

This one is for one player. For two players in one hosted room, take the [Three.js room starter](https://kinetosdk.xyz/starters/kineto-threejs.zip).

## Run it

```sh
git clone https://github.com/kingefman1-cmyk/kineto-threejs-starter
cd kineto-threejs-starter
npx serve -l 8080
```

Open http://localhost:8080. Any static server on `localhost` works, such as `python -m http.server 8080`. Opening the file directly does not.

Steer with the arrow keys, A and D, or tap the side you want.

## What each call does here

All of them are in [`kineto.js`](kineto.js), one function each.

| Call | In the game |
|---|---|
| `Kineto.verify` | Checks the score when a run ends, and gives back a signed receipt |
| `Kineto.runCard` | Draws a picture of the run to share, from that receipt |
| `Kineto.invite` | Makes a link to the same street, so a friend runs the course you ran |
| `Kineto.buy` | Sells the gold skin |
| `Kineto.radio.mount` | Puts a small radio on the page |
| `Kineto.stream` | Lets a live chat steer with `!left` and `!right` |

The reference, with every option and error code, is at https://kinetosdk.xyz/sdk/llms.txt.

## Make it yours

The App ID in this repository is a public sandbox. It works on `localhost`, and everything it makes is marked `test`. No money moves.

1. Register your game at https://kinetosdk.xyz. It is free and needs no account and no wallet.
2. Put the script tag you get in [`index.html`](index.html), and replace [`kineto.json`](kineto.json) with the one you get.
3. Set the most points a run can earn in a second to suit your game. A score that rises faster is refused. Here a light is worth 10, and the ceiling is 100 a second.
4. Host the folder at an address of its own: your domain, or a free static host such as Cloudflare Pages, Vercel, Netlify or GitHub Pages, with `kineto.json` at the root of the address. An invite link then opens your game itself. On itch.io it opens the frame the game runs in, and stops working when you upload a new version.
5. Press "Check and go live" on the same page. Going live is free and needs no wallet.

If you have an MCP client, the tool `kineto_attach` at `https://kinetosdk.xyz/mcp` writes steps 1 and 2 as a diff for you to read.

## Before you sell anything

- `buySkin` in `kineto.js` has no wallet code. A live purchase needs yours: pay what the intent asks for and return the transaction's signature.
- Live payments have been tested against a mock network only. Make a small purchase yourself first.
- A receipt proves that Kineto received a score and found it possible. It does not prove that a person played the run.
- Never put a private key, a seed phrase or a stream's key in this code.

If your page has a Content-Security-Policy, the reference lists what to allow. This game also loads Three.js from `cdn.jsdelivr.net`.

## Credits

The code is under the [MIT licence](LICENSE). The files in `assets/` are CC0; [`assets/CREDITS.md`](assets/CREDITS.md) says who made them.

Powered by Caelara Labs. Questions: ops@caelaralabs.com
