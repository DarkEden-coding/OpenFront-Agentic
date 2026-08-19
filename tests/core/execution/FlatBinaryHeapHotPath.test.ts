import { describe, expect, it } from "vitest";
import { FlatBinaryHeap } from "../../../src/core/execution/utils/FlatBinaryHeap";

describe("FlatBinaryHeap hot-path ordering", () => {
  it("preserves minimum-priority order through growth", () => {
    const heap = new FlatBinaryHeap(2);
    heap.enqueue(40, 4);
    heap.enqueue(10, 1);
    heap.enqueue(30, 3);
    heap.enqueue(20, 2);

    expect([
      heap.dequeue(),
      heap.dequeue(),
      heap.dequeue(),
      heap.dequeue(),
    ]).toEqual([10, 20, 30, 40]);
    expect(heap.size()).toBe(0);
  });

  it("preserves the existing equal-priority heap tie behavior", () => {
    const heap = new FlatBinaryHeap();
    heap.enqueue(1, 5);
    heap.enqueue(2, 5);
    heap.enqueue(3, 5);

    // Equal priorities do not sift up, and sift-down retains the last item.
    expect([heap.dequeue(), heap.dequeue(), heap.dequeue()]).toEqual([1, 3, 2]);
  });

  it("supports repeated singleton enqueue/dequeue cycles", () => {
    const heap = new FlatBinaryHeap(1);
    for (let tile = 0; tile < 20; tile++) {
      heap.enqueue(tile, tile);
      expect(heap.dequeue()).toBe(tile);
      expect(heap.size()).toBe(0);
    }
  });
});
