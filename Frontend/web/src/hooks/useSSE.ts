import { useEffect, useState } from 'react';

export interface SSEMessage {
  jobId: string;
  status: string;
  progress?: number;
  message?: string;
  results?: Record<string, unknown>;
  error?: string;
}

export const useSSE = (jobId?: string, tenantId?: string) => {
  const [lastMessage, setLastMessage] = useState<SSEMessage | null>(null);
  const [error, setError] = useState<Event | null>(null);

  useEffect(() => {
    if (!jobId || !tenantId) return;

    const searchParams = new URLSearchParams({ tenantId });
    const eventSource = new EventSource(`/api/v1/jobs/${jobId}/stream?${searchParams.toString()}`);

    const handleMessage = (event: MessageEvent<string>) => {
      try {
        const data = JSON.parse(event.data) as Omit<SSEMessage, 'jobId'>;
        setLastMessage({ jobId, ...data });
      } catch (err) {
        console.error('Failed to parse SSE message:', err);
      }
    };

    eventSource.onmessage = handleMessage;
    eventSource.addEventListener('status', handleMessage as EventListener);

    eventSource.onerror = (err) => {
      setError(err);
      eventSource.close();
    };

    return () => {
      eventSource.removeEventListener('status', handleMessage as EventListener);
      eventSource.close();
    };
  }, [jobId, tenantId]);

  return { lastMessage, error };
};
