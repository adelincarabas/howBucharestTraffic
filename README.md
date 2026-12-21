# Pathfinding notebook

A React app about finding the fastest way from A to B. The menu has three pages:

1. **Learn the algorithms**: draw walls on a grid and watch BFS, DFS, Dijkstra,
   Greedy and A\* find a path, step by step.
2. **How is Google Maps so fast?** (the app opens here): watch rush hour build
   up in the real streets of Bucharest, close a street, and see where the
   traffic goes.
3. **Coming soon**: not decided yet.

There is a light and a dark theme, with a button in the menu. All colors are CSS
variables, and the drawings on the map read them from there too.

The code is written to be read: files are short and explain themselves.

```bash
npm install
npm run dev         # start the app
npm test            # check that the algorithms are correct
npm run benchmark   # measure the city algorithms on 500 random trips
npm run build-city  # create the map file again, or for another city
```

Inspired by Clément Mihailescu's
[Pathfinding Visualizer tutorial](https://www.youtube.com/watch?v=msttfIHHkak).

# Page 1: Learn the algorithms

## The one idea to remember

All five algorithms run the same loop:

```
toExplore = [A]                    cells we know about but have not explored
while toExplore is not empty:
  current = take a cell from toExplore       <- the big difference
  if current is B: stop
  for each neighbor of current:
    if it is worth adding:
      neighbor.cameFrom = current            <- used to draw the path later
      add neighbor to toExplore
```

| Algorithm | Which cell does it take next?     | In the code                   | Shortest path?              |
| --------- | --------------------------------- | ----------------------------- | --------------------------- |
| BFS       | the oldest                        | `toExplore.shift()`           | Yes, if every step costs 1  |
| DFS       | the newest                        | `toExplore.pop()`             | No                          |
| Dijkstra  | the cheapest to reach from A      | `takeLowest(costSoFar)`       | Yes                         |
| Greedy    | the one that looks closest to B   | `takeLowest(estimate)`        | No                          |
| A\*       | the lowest cost so far + estimate | `takeLowest(cost + estimate)` | Yes                         |

"Worth adding" also changes a little. BFS and Greedy add a cell the first time
they see it. Dijkstra and A\* also update a cell when they find a cheaper way to
it. DFS moves a cell to the top of its stack until it has been explored.

## Learn it in this order

Use the **Small, with numbers** board and press **Step**.

1. **[helpers.js](src/algorithms/helpers.js)**: the small tools everything uses.
2. **[bfs.js](src/algorithms/bfs.js)**: the loop in its simplest form. The
   `toExplore` list is a queue. Watch it grow in rings.
3. **[dfs.js](src/algorithms/dfs.js)**: `shift` becomes `pop`, and the
   behavior changes completely.
4. **[dijkstra.js](src/algorithms/dijkstra.js)**: adds `costSoFar`. Compare it
   with BFS on the example board: BFS walks through the mud, Dijkstra goes
   around it.
5. **[greedy.js](src/algorithms/greedy.js)**: uses only the estimate. Watch it
   run into the cup-shaped wall.
6. **[aStar.js](src/algorithms/aStar.js)**: adds the two scores together. Open
   it next to `dijkstra.js`: only `getScore` is different.

In VS Code you can compare two files: right-click one, choose **Select for
Compare**, then right-click the other and choose **Compare with Selected**.

## How this page works

The algorithms do not animate anything. They run to the end immediately and
return a list of steps. The page then replays that list like a video, which is
why pausing and going backwards is easy.

```
board  ->  algorithm  ->  { steps, path }  ->  step number  ->  screen
```

## Exercises

For page 1, from easy to hard. Run `npm test` after each one, and undo your change before
starting the next.

1. In `helpers.js`, make mud cost 2 instead of 5. On the large example board,
   Dijkstra now walks straight through the river. Can you explain it with
   numbers? (The two "example board" tests will fail, because they expect a
   detour.)
2. In `takeLowest`, change `<=` to `<`. Clear the large board, drag B to a
   different row than A, and run A\*. Why does it explore so many more cells?
3. In `aStar.js`, multiply the estimate by 3. A\* explores fewer cells, but some
   tests fail. What did you lose?
4. Allow diagonal moves in `getNeighbors`. The estimate now has to change too.
   Can you see why?
5. Replace `takeLowest` with a real priority queue (a binary heap).
6. Add a sixth algorithm: bidirectional BFS, which searches from A and B at the
   same time until the two searches meet.

# Page 2: How is Google Maps so fast?

Choose an hour below the map, or press **Play the day**. Zoom with the mouse
wheel or two fingers, and drag to move the map. The page has three views, and
each has its own address, for example `#city/race`:

- **Rush hour**: people drive to work in the morning and home in the evening.
  Thick lines have many cars, dark lines have a jam. Click a street to close it,
  and see which streets get busier (pink) and quieter (blue).
- **One algorithm**: watch one search on the big map, next to its pseudocode.
  Drag A or B, and the search runs again while you move. The bars show how long
  your trip takes at every hour, so you can see when to leave.
- **Race**: Dijkstra, A\* and contraction hierarchies next to each other.

In the last two views one step is one junction. The speed bar goes from 1 to
20,000 steps per second. Press **Pause**, drag the timeline or type a step number
to stop somewhere, and go on with **Step** and **Back**. The map then shows the
junction of that step, the fastest way to it, and why the algorithm took it.
Choose another algorithm while you are stopped, and it shows the same step.

## The trick

Dijkstra has to look at thousands of junctions for one trip. **Contraction
hierarchies** do slow work in advance:

1. Remove the junctions one by one, from the least to the most important.
2. When a removed junction was on the fastest way between two neighbors, add a
   shortcut between them.
3. To plan a trip, search from A and from B at the same time, and only move to
   more important junctions. The searches meet after about 150 junctions.

Results of `npm run benchmark` (Bucharest, 22,378 junctions, 31,488 roads). All
three always find a route with the same travel time.

| Algorithm               | Junctions checked | Time per trip |
| ----------------------- | ----------------- | ------------- |
| Dijkstra                | 11,348            | 1.36 ms       |
| A\*                     | 7,616             | 1.14 ms       |
| Contraction hierarchies | 147               | 0.07 ms       |

The times depend on your computer. The trips are random, so all numbers change
a little on each run.

## How rush hour works

1. **Who drives where?** `npm run build-city` looks at almost 200,000 buildings
   in OpenStreetMap, and estimates how many people live and work near each
   junction. In the morning most trips go from a home to a workplace, and in the
   evening back. The busiest hour has 6,000 trips. Each one stands for many real
   cars.
2. **How slow does a street get?** With a formula that traffic engineers use
   since the 1960s: up to about full nothing happens, and after that it gets
   slow very quickly.
3. **Which way do people go?** The best route depends on the jams, but the jams
   depend on the routes. So everybody chooses a route, we calculate the jams,
   and everybody may choose again. After a few rounds the average is a good
   answer.

The size of the streets in that formula is tuned to what
[TomTom measured in Bucharest in 2025](https://www.tomtom.com/traffic-index/city/bucharest/):

| Trips take this much longer than on empty streets | TomTom | This app |
| ------------------------------------------------- | ------ | -------- |
| Morning rush (08:00)                              | 98%    | 103%     |
| Evening rush (17:00)                              | 118%   | 113%     |

## Why jams and closed streets are hard

A shortcut stores how long a drive takes. When a street gets jammed or closed,
that is wrong, and nobody can tell which other shortcuts are missing. So the app
makes all shortcuts again, several times for every hour. It keeps the order of
the junctions, because that is the slowest part to calculate.

One busy hour takes about 4 seconds. That happens in web workers: up to 6 hours
at the same time, starting with the hour you look at. The page stays smooth
because all the heavy work is somewhere else. Small bubbles above the bars show
which hours are being calculated, and the bubble on the map shows the step.

After closing a street, the app shows the first day. Everybody knows the normal
jams and drives as always, except the people who cannot use their route anymore.
Letting everybody choose again sounds better, but it is not: small changes then
spread through the whole city, and you cannot see anymore what the closed street
caused.

## Read it in this order

1. **[searchRoads.js](src/city/searchRoads.js)**: Dijkstra and A\*. You know
   this loop from page 1.
2. **[PriorityQueue.js](src/city/PriorityQueue.js)**: the fast version of
   `takeLowest`.
3. **[city.js](src/city/city.js)**: how junctions, roads and shortcuts are
   stored.
4. **[addShortcuts.js](src/city/addShortcuts.js)**: the slow work, done in
   advance.
5. **[searchShortcuts.js](src/city/searchShortcuts.js)**: the fast search.
   The app shows the pseudocode of these searches, with the same names as in the
   code. You can find it in [race.js](src/city/race.js).
6. **[searchStep.js](src/city/searchStep.js)**: what a search did at one step.
7. **[day.js](src/city/day.js)**: who drives where, at which hour.
8. **[congestion.js](src/city/congestion.js)**: jams, and what happens when a
   street closes.
9. **[useDay.js](src/city/useDay.js)** and
   **[dayWorker.js](src/city/dayWorker.js)**: calculating 24 hours without
   freezing the page.
10. **[view.js](src/city/view.js)**: zooming and moving the map.
11. **[cars.js](src/city/cars.js)**: the moving dots.

## Use another city

Change `CITY` at the top of [build-city.js](scripts/build-city.js), run
`npm run build-city`, and change the id in
[CityPage.jsx](src/pages/CityPage.jsx) and
[benchmark.js](scripts/benchmark.js).

## What it does not do

- It is a simulation, not live traffic. Only the average delay is compared with
  real measurements, not single streets.
- Where people live and work is a rough estimate from the size of the buildings.
  How many people drive at each hour is an assumption, see `DAY` in
  [day.js](src/city/day.js).
- Every hour is separate. In reality a jam at 17:00 also makes 18:00 worse.
- Forbidden turns are ignored.
- Google does not publish exactly what it uses. This is a well-known published
  method that open-source route planners use.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
available under the Open Database License.

# Where everything is

| Folder            | What is in it                                               |
| ----------------- | ----------------------------------------------------------- |
| `src/App.jsx`     | The list of pages in the menu. Start here.                  |
| `src/pages/`      | One file per page.                                          |
| `src/components/` | What you see on screen.                                     |
| `src/algorithms/` | Page 1: the five algorithms. No React here.                 |
| `src/board/`      | Page 1: the board, the maze and the other patterns.         |
| `src/replay/`     | Both pages: the "video player" for steps.                   |
| `src/city/`       | Page 2: the searches, the traffic and drawing the maps.     |
| `scripts/`        | Page 2: downloads streets and buildings, creates the map file. |
| `public/cities/`  | Page 2: the finished map file.                              |
