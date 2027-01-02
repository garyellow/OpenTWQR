/** Injected by Vite at build time — short git commit hash. */
declare const __BUILD_HASH__: string;

/** PWA File Handling API (`file_handlers` → `window.launchQueue`). */
interface LaunchParams {
  readonly targetURL?: string;
  readonly files?: ReadonlyArray<FileSystemFileHandle>;
}

interface LaunchQueue {
  setConsumer(consumer: (launchParams: LaunchParams) => void): void;
}

interface Window {
  launchQueue?: LaunchQueue;
}

