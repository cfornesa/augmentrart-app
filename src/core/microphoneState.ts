export type MicrophoneState = 'idle' | 'starting' | 'live' | 'denied' | 'no-device' | 'lost' | 'dismissed';
export type MicrophoneEvent = 'press' | 'started' | 'denied' | 'no-device' | 'lost' | 'dismissed' | 'stop';

export function microphoneStep(state: MicrophoneState, event: MicrophoneEvent): MicrophoneState {
  if (event === 'stop') return 'idle';
  if (event === 'press') return state === 'starting' || state === 'live' ? 'idle'
    : state === 'idle' ? 'starting' : 'idle';
  if (state === 'starting' && (event === 'denied' || event === 'no-device' || event === 'dismissed')) return event;
  if (state === 'starting' && event === 'started') return 'live';
  if ((state === 'live' || state === 'starting') && event === 'lost') return 'lost';
  return state;
}

export const microphoneMessage: Partial<Record<MicrophoneState, string>> = {
  denied: 'Microphone permission was denied. Check your browser permissions.',
  'no-device': 'No microphone was found.',
  dismissed: 'Microphone permission was dismissed.',
  lost: 'The microphone was disconnected or stopped.',
  live: 'Use headphones to prevent speaker feedback.',
};
