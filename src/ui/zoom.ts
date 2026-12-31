/** iPhone browsers ignore `user-scalable=no`, so zoom gestures are cancelled here too. */
export function blockZoom() {
  const cancel = (event: Event) => event.preventDefault();
  document.addEventListener('gesturestart', cancel, { passive: false });
  document.addEventListener('dblclick', cancel);
  document.addEventListener(
    'touchend',
    (event) => {
      // Cancelling a touch also cancels its click, which every button but the pedals needs.
      const target = event.target as Element;
      if (target.closest('.play') && !target.closest('button:not(.hold)')) cancel(event);
    },
    { passive: false },
  );
}
