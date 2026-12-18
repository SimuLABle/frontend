import { DestroyRef, Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';

const CHANNEL_NAME = 'simulable-auth';
const SESSION_CHANGED = 'session-changed';

@Injectable({
  providedIn: 'root',
})
export class AuthSessionChannel {
  private readonly destroyRef = inject(DestroyRef);
  private readonly changes = new Subject<void>();

  private channel: BroadcastChannel | null = null;

  readonly changes$ = this.changes.asObservable();

  start(): void {
    if (this.channel || typeof BroadcastChannel === 'undefined') {
      return;
    }

    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);

      channel.onmessage = (event: MessageEvent<unknown>) => {
        if (event.data === SESSION_CHANGED) {
          this.changes.next();
        }
      };

      this.channel = channel;

      this.destroyRef.onDestroy(() => {
        channel.close();
        this.channel = null;
        this.changes.complete();
      });
    } catch {
      this.channel = null;
    }
  }

  notify(): void {
    try {
      this.channel?.postMessage(SESSION_CHANGED);
    } catch {
      // La synchronisation entre onglets reste facultative.
    }
  }
}