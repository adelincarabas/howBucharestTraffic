// A list that always gives back the item with the lowest priority first.
//
// It does the same job as takeLowest() on the "Learn" page. That one looks at
// every item, which is fine for 945 cells but too slow for a whole city.
//
// This one is a "binary heap": a tree where every parent is lower than its two
// children. The lowest item is therefore always at the top, and adding or
// removing an item only moves things along one branch.
//
// The tree is stored in a plain array:
//   parent of index i   -> (i - 1) / 2, rounded down
//   children of index i -> 2 * i + 1 and 2 * i + 2
export class PriorityQueue {
  items = []
  priorities = []

  get size() {
    return this.items.length
  }

  get lowestPriority() {
    return this.size === 0 ? Infinity : this.priorities[0]
  }

  add(item, priority) {
    // Start at the bottom and move up while the parent is higher.
    let index = this.size
    while (index > 0) {
      const parent = (index - 1) >> 1 // `>> 1` halves and rounds down
      if (this.priorities[parent] <= priority) break
      this.#put(index, this.items[parent], this.priorities[parent])
      index = parent
    }
    this.#put(index, item, priority)
  }

  takeLowest() {
    const lowest = this.items[0]
    const lastItem = this.items.pop()
    const lastPriority = this.priorities.pop()
    if (this.size === 0) return lowest

    // Put the last item at the top, then move it down while a child is lower.
    let index = 0
    while (true) {
      let child = 2 * index + 1
      if (child >= this.size) break
      const hasLowerSibling =
        child + 1 < this.size &&
        this.priorities[child + 1] < this.priorities[child]
      if (hasLowerSibling) child++
      if (this.priorities[child] >= lastPriority) break
      this.#put(index, this.items[child], this.priorities[child])
      index = child
    }
    this.#put(index, lastItem, lastPriority)
    return lowest
  }

  #put(index, item, priority) {
    this.items[index] = item
    this.priorities[index] = priority
  }
}
