import { useState } from 'react';

// Far enough that a DraggableFlatList's pan never claims a touch while idle, so
// swipes and scrolls belong to the page. It only drops to 1 while a row is dragged.
const IDLE_ACTIVATION_DISTANCE = 100000;

export function useDragActivation() {
  const [dragging, setDragging] = useState(false);
  return {
    activationDistance: dragging ? 1 : IDLE_ACTIVATION_DISTANCE,
    onDragBegin: () => setDragging(true),
    endDrag: () => setDragging(false),
  };
}
