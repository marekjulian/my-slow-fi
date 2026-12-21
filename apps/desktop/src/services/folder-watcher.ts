import { watch, type FSWatcher } from 'node:fs';

/**
 * Optional: watch the Google Drive synced folder and report changes, so the UI
 * can refresh its file list. Debounced, because Drive writes files in bursts.
 */
export class FolderWatcher {
  private watcher: FSWatcher | null = null;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly dir: string,
    private readonly onChange: () => void,
    private readonly debounceMs = 750,
  ) {}

  start(): void {
    if (this.watcher) return;
    this.watcher = watch(this.dir, { recursive: true }, (_event, filename) => {
      if (filename && !String(filename).toLowerCase().endsWith('.csv')) return;
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(this.onChange, this.debounceMs);
    });
    this.watcher.on('error', () => this.stop());
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.watcher?.close();
    this.watcher = null;
    this.timer = null;
  }
}
