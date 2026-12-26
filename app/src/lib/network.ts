import { useEffect } from "react";
import * as Network from "expo-network";
import { create } from "zustand";

import { useDownloadsStore } from "@/store/downloads";

const useNetwork = create(() => ({ offline: false }));

const update = ({ isConnected }: Network.NetworkState) =>
  useNetwork.setState({ offline: isConnected === false });

Network.addNetworkStateListener(update);
Network.getNetworkStateAsync().then(update, () => {});

/** Whether the phone has no connection at all. */
export const useOffline = () => useNetwork((s) => s.offline);

/** Whether a song needs the internet while there is none. */
export function useNeedsInternet(id: string | undefined): boolean {
  const offline = useOffline();
  const saved = useDownloadsStore((s) => Boolean(id && s.items[id]));
  return offline && Boolean(id) && !saved;
}

/** Calls `reload` when the connection comes back. */
export function useBackOnline(reload: () => void) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = useNetwork.subscribe((now, before) => {
      clearTimeout(timer);
      // The first moment after connecting, requests often still fail
      if (before.offline && !now.offline) timer = setTimeout(reload, 1000);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [reload]);
}

/** What to tell people when something couldn't be loaded. */
export const problemText = (offline = useNetwork.getState().offline) =>
  offline
    ? "You're offline. Check your internet connection."
    : "The music server isn't answering. Try again in a moment.";
