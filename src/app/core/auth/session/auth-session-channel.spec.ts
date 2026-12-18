import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthSessionChannel } from './auth-session-channel';

class MockBroadcastChannel {
  static instances: MockBroadcastChannel[] = [];

  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;

  readonly postMessage = vi.fn<(message: unknown) => void>();
  readonly close = vi.fn<() => void>();

  constructor(readonly name: string) {
    MockBroadcastChannel.instances.push(this);
  }

  receive(data: unknown): void {
    this.onmessage?.(new MessageEvent('message', { data }));
  }
}

describe('AuthSessionChannel', () => {
  let service: AuthSessionChannel;

  function getChannel(): MockBroadcastChannel {
    return MockBroadcastChannel.instances[0];
  }

  beforeEach(() => {
    MockBroadcastChannel.instances = [];

    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);

    TestBed.configureTestingModule({});

    service = TestBed.inject(AuthSessionChannel);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  describe('Initialization', () => {
    it('should create the service', () => {
      expect(service).toBeTruthy();
    });

    it('should not create a channel automatically', () => {
      expect(MockBroadcastChannel.instances).toHaveLength(0);
    });

    it('should create a channel when started', () => {
      service.start();

      expect(MockBroadcastChannel.instances).toHaveLength(1);
    });

    it('should use the correct channel name', () => {
      service.start();

      expect(getChannel().name).toBe('simulable-auth');
    });

    it('should register a message handler', () => {
      service.start();

      expect(getChannel().onmessage).toBeTypeOf('function');
    });

    it('should not create multiple channels when started repeatedly', () => {
      service.start();
      service.start();
      service.start();

      expect(MockBroadcastChannel.instances).toHaveLength(1);
    });
  });

  describe('Sending notifications', () => {
    it('should send a session change notification', () => {
      service.start();

      service.notify();

      expect(getChannel().postMessage)
        .toHaveBeenCalledExactlyOnceWith('session-changed');
    });

    it('should send a notification for every call', () => {
      service.start();

      service.notify();
      service.notify();
      service.notify();

      expect(getChannel().postMessage).toHaveBeenCalledTimes(3);
    });

    it('should not include session data in notifications', () => {
      service.start();

      service.notify();

      expect(getChannel().postMessage.mock.calls).toEqual([
        ['session-changed'],
      ]);
    });

    it('should safely ignore notifications before initialization', () => {
      expect(() => service.notify()).not.toThrow();

      expect(MockBroadcastChannel.instances).toHaveLength(0);
    });

    it('should not emit a local change when sending a notification', () => {
      service.start();

      const listener = vi.fn();

      service.changes$.subscribe(listener);

      service.notify();

      expect(listener).not.toHaveBeenCalled();
    });

    it('should handle errors when sending a notification', () => {
      service.start();

      getChannel().postMessage.mockImplementationOnce(() => {
        throw new Error('Broadcast failed');
      });

      expect(() => service.notify()).not.toThrow();
    });

    it('should continue sending notifications after an error', () => {
      service.start();

      getChannel().postMessage.mockImplementationOnce(() => {
        throw new Error('Broadcast failed');
      });

      service.notify();
      service.notify();

      expect(getChannel().postMessage).toHaveBeenCalledTimes(2);
    });
  });

  describe('Receiving notifications', () => {
    it('should emit a change when receiving a valid notification', () => {
      service.start();

      const listener = vi.fn();

      service.changes$.subscribe(listener);

      getChannel().receive('session-changed');

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should emit a change for each valid notification', () => {
      service.start();

      const listener = vi.fn();

      service.changes$.subscribe(listener);

      getChannel().receive('session-changed');
      getChannel().receive('session-changed');
      getChannel().receive('session-changed');

      expect(listener).toHaveBeenCalledTimes(3);
    });

    it('should notify multiple subscribers', () => {
      service.start();

      const firstListener = vi.fn();
      const secondListener = vi.fn();

      service.changes$.subscribe(firstListener);
      service.changes$.subscribe(secondListener);

      getChannel().receive('session-changed');

      expect(firstListener).toHaveBeenCalledTimes(1);
      expect(secondListener).toHaveBeenCalledTimes(1);
    });

    it('should not broadcast received notifications again', () => {
      service.start();

      getChannel().receive('session-changed');

      expect(getChannel().postMessage).not.toHaveBeenCalled();
    });

    it('should respect unsubscription', () => {
      service.start();

      const listener = vi.fn();

      const subscription = service.changes$.subscribe(listener);

      subscription.unsubscribe();

      getChannel().receive('session-changed');

      expect(listener).not.toHaveBeenCalled();
    });

    it.each([
      null,
      undefined,
      '',
      'login',
      'logout',
      'SESSION_CHANGED',
      'unknown-message',
      42,
      true,
      {},
      { type: 'session-changed' },
      ['session-changed'],
    ])('should ignore invalid messages: %j', (message) => {
      service.start();

      const listener = vi.fn();

      service.changes$.subscribe(listener);

      getChannel().receive(message);

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('Browser compatibility', () => {
    it('should safely handle unsupported browsers', () => {
      vi.stubGlobal('BroadcastChannel', undefined);

      expect(() => service.start()).not.toThrow();

      expect(MockBroadcastChannel.instances).toHaveLength(0);
    });

    it('should safely handle notifications in unsupported browsers', () => {
      vi.stubGlobal('BroadcastChannel', undefined);

      service.start();

      expect(() => service.notify()).not.toThrow();
    });

    it('should handle channel creation errors', () => {
      vi.stubGlobal(
        'BroadcastChannel',
        class {
          constructor() {
            throw new Error('BroadcastChannel unavailable');
          }
        },
      );

      expect(() => service.start()).not.toThrow();
      expect(() => service.notify()).not.toThrow();
    });

    it('should allow initialization after a failed attempt', () => {
      vi.stubGlobal('BroadcastChannel', undefined);

      service.start();

      vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);

      service.start();

      expect(MockBroadcastChannel.instances).toHaveLength(1);
    });
  });

  describe('Cleanup', () => {
    it('should close the channel when destroyed', () => {
      service.start();

      const channel = getChannel();

      TestBed.resetTestingModule();

      expect(channel.close).toHaveBeenCalledTimes(1);
    });

    it('should complete the observable when destroyed', () => {
      service.start();

      const complete = vi.fn();

      service.changes$.subscribe({ complete });

      TestBed.resetTestingModule();

      expect(complete).toHaveBeenCalledTimes(1);
    });

    it('should not send notifications after destruction', () => {
      service.start();

      const channel = getChannel();

      TestBed.resetTestingModule();

      service.notify();

      expect(channel.postMessage).not.toHaveBeenCalled();
    });

    it('should not emit changes after destruction', () => {
      service.start();

      const listener = vi.fn();
      const channel = getChannel();

      service.changes$.subscribe(listener);

      TestBed.resetTestingModule();

      channel.receive('session-changed');

      expect(listener).not.toHaveBeenCalled();
    });

    it('should safely destroy an uninitialized service', () => {
      expect(() => TestBed.resetTestingModule()).not.toThrow();
    });
  });
});