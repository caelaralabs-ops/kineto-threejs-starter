// Everything this game asks of Kineto, one function for each call. The reference is https://kinetosdk.xyz/sdk/llms.txt
// Every call can fail (no network, a refused score), so whoever calls these shows the error's message.
const K = () => { if (!window.Kineto) throw new Error('sdk_not_loaded'); return window.Kineto }

/** The score so far, with when it changed: what Kineto checks a run against. */
export function newTrail() {
  const start = performance.now(), trail = [[0, 0]]
  return {
    trail,
    add(score) {
      const ms = Math.max(trail.at(-1)[0] + 1, Math.round(performance.now() - start))
      if (trail.length > 999) trail.pop() // 1000 points at most: the newest one matters
      trail.push([ms, score])
    },
  }
}
/** A signed receipt for a run. */
export const verifyRun = async (score, trail) => K().verify({ score, trail })

/** Buys the gold skin. True when the player may have it. */
export async function buySkin() {
  const receipt = await K().buy('gold-skin', {
    // A live purchase needs your own wallet code here: pay intent.payload.payment and return the transaction's signature.
    // pay: async (intent) => sendPayment(intent.payload.payment),
  })
  const { mode, payment } = receipt.payload
  if (mode === 'live') return payment.state === 'settled'
  return ['localhost', '127.0.0.1'].includes(location.hostname) // a test moves no money, so it counts only while you build
}

/** The invite this page was opened with, or null. Its room is the name of a street. */
export const readInvite = async () => K().invite()
/** A link that brings a friend to the same street. Call it from a click. */
export const inviteTo = async (room) => K().invite({ room, share: true, title: 'Street Run', text: 'Run the same street' })

/** A picture of a run, made from its stored receipt. */
export const cardOf = async (receipt) => K().runCard({ receipt })

let radio
/** Shows the radio, or takes it away. It is silent until somebody presses play on it. */
export async function toggleRadio() {
  if (radio) { radio.unmount(); radio = null } else radio = await K().radio.mount()
  return !!radio
}

/** Hears !left and !right from a live chat. `key` in the answer is for the streamer's relay alone: never show it on screen. */
export const openStream = async (twitch, onCommand, onStatus) => K().stream({ commands: ['left', 'right'], twitch: twitch || undefined, cooldown: 1, onCommand: (c) => onCommand(c.command), onStatus })
