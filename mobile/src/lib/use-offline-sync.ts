import { useState, useEffect, useCallback, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api-client";

// ── Types ──

interface QueuedRequest {
  id: string;
  path: string;
  method: string;
  body?: unknown;
  createdAt: string;
}

const OFFLINE_QUEUE_KEY = "offline_queue";

// ── Hook ──

export function useOfflineSync() {
  const { token } = useAuth();
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [queueLength, setQueueLength] = useState(0);
  const syncInProgress = useRef(false);

  const getQueue = useCallback(async (): Promise<QueuedRequest[]> => {
    const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  }, []);

  const saveQueue = useCallback(async (queue: QueuedRequest[]) => {
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    setQueueLength(queue.length);
  }, []);

  const enqueue = useCallback(
    async (path: string, method: string, body?: unknown) => {
      const queue = await getQueue();
      const entry: QueuedRequest = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        path,
        method,
        body,
        createdAt: new Date().toISOString(),
      };
      queue.push(entry);
      await saveQueue(queue);
    },
    [getQueue, saveQueue]
  );

  const processQueue = useCallback(async () => {
    if (syncInProgress.current || !token) return;
    syncInProgress.current = true;
    setIsSyncing(true);

    try {
      const queue = await getQueue();
      const remaining: QueuedRequest[] = [];

      for (const item of queue) {
        try {
          await apiFetch(item.path, token, {
            method: item.method,
            body: item.body ? JSON.stringify(item.body) : undefined,
          });
        } catch {
          remaining.push(item);
        }
      }

      await saveQueue(remaining);
    } finally {
      syncInProgress.current = false;
      setIsSyncing(false);
    }
  }, [token, getQueue, saveQueue]);

  // Load initial queue length
  useEffect(() => {
    getQueue().then((q) => setQueueLength(q.length));
  }, [getQueue]);

  // Sync when coming back online
  useEffect(() => {
    if (isOnline && token) {
      processQueue();
    }
  }, [isOnline, token, processQueue]);

  const cacheData = useCallback(
    async (key: string, data: unknown) => {
      await AsyncStorage.setItem(`cache:${key}`, JSON.stringify({ data, timestamp: Date.now() }));
    },
    []
  );

  const getCachedData = useCallback(async <T,>(key: string, maxAgeMs = 30 * 60 * 1000): Promise<T | null> => {
    const raw = await AsyncStorage.getItem(`cache:${key}`);
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp > maxAgeMs) return null;
    return data as T;
  }, []);

  return {
    isOnline,
    setIsOnline,
    isSyncing,
    queueLength,
    enqueue,
    processQueue,
    cacheData,
    getCachedData,
  };
}

export function useOfflineMutation<TData, TVariables>(
  path: string,
  method: string,
  options?: {
    onSuccess?: (data: TData) => void;
    onError?: (error: Error) => void;
  }
) {
  const { token } = useAuth();
  const { enqueue, isOnline } = useOfflineSync();

  return useCallback(
    async (variables: TVariables): Promise<TData | void> => {
      if (!isOnline || !token) {
        await enqueue(path, method, variables);
        return;
      }

      try {
        const result = await apiFetch<TData>(path, token, {
          method,
          body: JSON.stringify(variables),
        });
        options?.onSuccess?.(result);
        return result;
      } catch (error) {
        await enqueue(path, method, variables);
        options?.onError?.(error instanceof Error ? error : new Error("Request failed"));
      }
    },
    [token, isOnline, enqueue, path, method, options]
  );
}
