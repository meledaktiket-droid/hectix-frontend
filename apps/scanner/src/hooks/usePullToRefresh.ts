import { useEffect, useRef, useState } from 'react';

type PullStatus = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'refreshed' | 'offline' | 'error';

interface PullToRefreshOptions {
  disabled?: boolean;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
  threshold?: number;
}

export function usePullToRefresh({
  disabled = false,
  isOnline,
  onRefresh,
  threshold = 72,
}: PullToRefreshOptions) {
  const containerRef = useRef<HTMLElement | null>(null);
  const onRefreshRef = useRef(onRefresh);
  const isOnlineRef = useRef(isOnline);
  const disabledRef = useRef(disabled);
  const touchStartY = useRef<number | null>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pullDistanceRef = useRef(0);
  const statusRef = useRef<PullStatus>('idle');
  const [pullDistance, setPullDistanceState] = useState(0);
  const [status, setStatus] = useState<PullStatus>('idle');

  const updatePullDistance = (value: number) => {
    pullDistanceRef.current = value;
    setPullDistanceState(value);
  };
  const updateStatus = (value: PullStatus) => {
    statusRef.current = value;
    setStatus(value);
  };

  useEffect(() => {
    onRefreshRef.current = onRefresh;
    isOnlineRef.current = isOnline;
    disabledRef.current = disabled;
  }, [disabled, isOnline, onRefresh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const clearGesture = () => {
      touchStartY.current = null;
      updatePullDistance(0);
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (
        disabledRef.current ||
        statusRef.current !== 'idle' ||
        container.scrollTop > 0 ||
        event.touches.length !== 1 ||
        (event.target instanceof Element &&
          event.target.closest('button, input, textarea, select, [role="dialog"], [contenteditable="true"]'))
      ) {
        touchStartY.current = null;
        return;
      }

      touchStartY.current = event.touches[0].clientY;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (touchStartY.current === null || disabledRef.current || event.touches.length !== 1) return;
      if (container.scrollTop > 0) {
        clearGesture();
        return;
      }

      const distance = event.touches[0].clientY - touchStartY.current;
      if (distance < 8) {
        updatePullDistance(0);
        updateStatus('idle');
        return;
      }

      event.preventDefault();
      const nextDistance = Math.min(distance, threshold + 24);
      updatePullDistance(nextDistance);
      updateStatus(nextDistance >= threshold ? 'ready' : 'pulling');
    };

    const handleTouchEnd = () => {
      if (touchStartY.current === null) return;
      const shouldRefresh = pullDistanceRef.current >= threshold;
      clearGesture();

      if (!shouldRefresh) {
        updateStatus('idle');
        return;
      }

      if (!isOnlineRef.current) {
        updateStatus('offline');
        statusTimer.current = setTimeout(() => updateStatus('idle'), 1800);
        return;
      }

      updateStatus('refreshing');
      void onRefreshRef.current().then(
        () => updateStatus('refreshed'),
        () => updateStatus('error')
      ).finally(() => {
        statusTimer.current = setTimeout(() => updateStatus('idle'), 1200);
      });
    };

    const handleTouchCancel = () => {
      clearGesture();
      updateStatus('idle');
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchCancel);
      if (statusTimer.current) clearTimeout(statusTimer.current);
    };
  }, [disabled, threshold]);

  return { containerRef, pullDistance, status };
}
