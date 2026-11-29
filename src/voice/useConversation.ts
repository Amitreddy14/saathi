/**
 * React binding for the ConversationController. One controller per page, created with
 * the real browser adapters and the mock API.
 */
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { submitApplication } from '../api/mockApi';
import { CONFIG } from '../config';
import { ConversationController, type Snapshot } from './controller';
import { WebSpeechRecognizer } from './webSpeech';
import { WebTts } from './webTts';

export function createBrowserController(): ConversationController {
  return new ConversationController({
    speech: new WebSpeechRecognizer(),
    tts: new WebTts(),
    submit: (record) => submitApplication(record, { delayMs: CONFIG.submitDelayMs }),
    silenceMs: CONFIG.silenceMs,
    maxTurnMs: CONFIG.maxTurnMs,
  });
}

export function useConversation(): { snap: Snapshot; controller: ConversationController } {
  const controller = useMemo(createBrowserController, []);
  const snap = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  useEffect(() => {
    // Stop the mic and voice when the tab is hidden; the user resumes with the button.
    const onHide = (): void => {
      if (document.visibilityState === 'hidden') controller.stop();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      controller.stop();
    };
  }, [controller]);

  return { snap, controller };
}
