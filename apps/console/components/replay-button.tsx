'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ReplayButton({ eventId, disabled }: { eventId: string; disabled: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function replay(): Promise<void> {
    setPending(true);
    await fetch(`/api/replay/${eventId}`, { method: 'POST' });
    setPending(false);
    router.refresh();
  }

  return (
    <button disabled={disabled || pending} onClick={() => void replay()}>
      {pending ? 'Replaying' : 'Replay event'}
    </button>
  );
}
