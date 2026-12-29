/** Inside the iOS or Android app rather than a browser. */
export const isNative = () => Boolean((window as { Capacitor?: { isNativePlatform(): boolean } }).Capacitor?.isNativePlatform());
