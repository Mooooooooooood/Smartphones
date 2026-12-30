/** Inside the iOS or Android app rather than a browser. */
export const isNative = () => typeof window !== "undefined" && Boolean((window as { Capacitor?: { isNativePlatform(): boolean } }).Capacitor?.isNativePlatform());
