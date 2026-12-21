export function ShortcutsExplained() {
  return (
    <section className="explained">
      <h2>The trick: do the hard work before anyone asks</h2>
      <ol>
        <li>
          <h3>Sort the junctions</h3>
          <p>
            A dead end matters to almost nobody. A bridge over the river matters
            to thousands of trips. The computer sorts every junction from least
            to most important.
          </p>
        </li>
        <li>
          <h3>Add shortcuts</h3>
          <p>
            Remove the least important junction. If the fastest way from one
            neighbor to another went through it, connect them with a shortcut
            that takes just as long. Repeat until nothing is left.
          </p>
        </li>
        <li>
          <h3>Only go up</h3>
          <p>
            Search from A and from B at the same time, and only move to more
            important junctions. Both searches climb quickly and meet at the
            top. Then replace the shortcuts by the real streets.
          </p>
        </li>
      </ol>
      <h2>But what about traffic jams?</h2>
      <p>
        A shortcut stores how long the drive takes. When a street gets jammed,
        that time is wrong. The slow part is sorting the junctions, and that
        order still works. So only the times are calculated again, which takes
        less than a second for all of Bucharest.
      </p>
    </section>
  )
}
