import { useSyncExternalStore } from "react";
import { playback } from "../engine/playback";

const subscribe = (cb: () => void) => playback.subscribe(cb);
const playing = () => playback.playing;

/** The app's clock (docs/animation.md), for both layouts: re-renders only when it starts or
 *  stops, not on every tick. */
export function usePlayback() {
  return {
    playing: useSyncExternalStore(subscribe, playing),
    toggle: () => playback.toggle(),
    seek: (t: number) => playback.seek(t),
    time: () => playback.time(),
  };
}
