import { useEffect } from "react";
import { useToast } from "heroui-native/toast";

type Toast = ReturnType<typeof useToast>["toast"];

let manager: Toast | null = null;

/** Shows a short message from anywhere, including code outside React. */
export function toast(options: Parameters<Toast["show"]>[0]) {
  manager?.show(options);
}

/** Render once inside HeroUINativeProvider so `toast` has something to show messages with. */
export function ToastBridge() {
  const { toast: current } = useToast();
  useEffect(() => {
    manager = current;
  }, [current]);
  return null;
}
