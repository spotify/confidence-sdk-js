import type { RecordingEvent } from '@spotify-confidence/csr-common';
import { tagEvent } from './plugin-events';

export interface TagOptions {
  /** Also send this tag into every later recording from this recorder, such as the one that replaces an expired session. */
  persist?: boolean;
}

type Tag = { key: string; value?: string };

export interface TagSet {
  /** Records a tag and returns its event if it should be sent now, while a recording is running. */
  tag(key: string, value: string | undefined, options: TagOptions | undefined): RecordingEvent | undefined;
  /** The tag events for a recording that just started: tags queued before the first one, then every persistent tag. */
  startRecording(): RecordingEvent[];
}

export function createTagSet(debugLogger?: (message: string) => void): TagSet {
  let queued: Tag[] | undefined = [];
  const persistent = new Map<string, string | undefined>();
  const toEvent = ({ key, value }: Tag) => tagEvent(key, value, debugLogger);

  return {
    tag(key, value, options) {
      const event = toEvent({ key, value });
      if (!event) return undefined;
      if (options?.persist) {
        if (persistent.has(key) && persistent.get(key) === value) return undefined;
        persistent.set(key, value);
        return queued ? undefined : event;
      }
      if (queued) {
        queued.push({ key, value });
        return undefined;
      }
      return event;
    },
    startRecording() {
      const tags = [...(queued ?? []), ...[...persistent].map(([key, value]) => ({ key, value }))];
      queued = undefined;
      return tags.map(toEvent).filter((event): event is RecordingEvent => event !== undefined);
    },
  };
}
