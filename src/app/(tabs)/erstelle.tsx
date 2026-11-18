import { router } from 'expo-router';

import { EventForm } from '@/components/EventForm';
import { SignInPrompt } from '@/components/SignInPrompt';
import { useApp } from '@/store/app';

/** "Erstelle" tab: the Create Event form from Figma. */
export default function ErstelleScreen() {
  const createEvent = useApp((s) => s.createEvent);
  const signedIn = useApp((s) => !!s.profile);
  if (!signedIn) return <SignInPrompt tab="create" />;
  return (
    <EventForm
      submitLabel="Event erstellen"
      onBack={() => router.navigate('/karte')}
      onSubmit={async (input) => {
        const event = await createEvent(input);
        router.push({ pathname: '/event/[id]', params: { id: event.id } });
      }}
    />
  );
}
