import { useMemo, useState } from 'react'
import { ALGORITHMS } from '../algorithms/index.js'
import {
  clearBoard,
  createBoard,
  moveMarker,
  paintCell,
} from '../board/board.js'
import {
  addExample,
  addMaze,
  addRandomMud,
  addRandomWalls,
} from '../board/patterns.js'
import { AlgorithmNotes } from '../components/AlgorithmNotes.jsx'
import { Board } from '../components/Board.jsx'
import { BoardTools } from '../components/BoardTools.jsx'
import { ChoiceGroup } from '../components/ChoiceGroup.jsx'
import { ComparisonTable } from '../components/ComparisonTable.jsx'
import { Legend } from '../components/Legend.jsx'
import { PlayerControls } from '../components/PlayerControls.jsx'
import { countSteps, explainMoment, getMoment } from '../replay/moment.js'
import { SPEEDS } from '../replay/speeds.js'
import { useReplay } from '../replay/useReplay.js'
import { useAddress } from './useAddress.js'

const PATTERNS = [
  { name: 'Example', create: addExample },
  { name: 'Maze', create: addMaze },
  { name: 'Random walls', create: addRandomWalls },
  { name: 'Random mud', create: addRandomMud },
  { name: 'Clear', create: clearBoard },
]

const ALGORITHM_OPTIONS = ALGORITHMS.map(({ id, shortName }) => ({
  id,
  name: shortName,
}))

// How this page works, in three moves:
//   1. Run every algorithm on the board. Each returns { steps, path }.
//   2. useReplay counts through those steps, like a video player.
//   3. getMoment turns the current step number into what you see on screen.
export function LearnPage() {
  const isPhone = window.innerWidth < 700
  const [size, setSize] = useState(isPhone ? 'small' : 'large')
  const [board, setBoard] = useState(() => addExample(createBoard(size)))
  // A link can choose the algorithm, for example "#learn/dijkstra".
  const [, idInAddress] = useAddress()
  const [algorithmId, setAlgorithmId] = useState(() =>
    ALGORITHMS.some(({ id }) => id === idInAddress) ? idInAddress : 'bfs',
  )
  const [tool, setTool] = useState('wall')
  const [speed, setSpeed] = useState('normal')
  const [pointedCell, setPointedCell] = useState(null)

  // useMemo: only run the algorithms again when the board changes,
  // not on every step of the animation.
  const results = useMemo(() => runAllAlgorithms(board), [board])

  const algorithm = ALGORITHMS.find(({ id }) => id === algorithmId)
  const result = results[algorithmId]
  const totalSteps = countSteps(result)
  const { stepsPerSecond } = SPEEDS.find(({ id }) => id === speed)

  const replay = useReplay(totalSteps, stepsPerSecond)
  const moment = getMoment(result, replay.step)
  const showNumbers = size === 'small'

  // If the path was already on screen, stay at the end. Then the path changes
  // live while you draw.
  function restartReplay() {
    if (replay.isFinished) replay.goToEnd()
    else replay.goTo(0)
  }

  function changeBoard(newBoard) {
    setBoard(newBoard)
    restartReplay()
  }

  function changeAlgorithm(newId) {
    setAlgorithmId(newId)
    restartReplay()
  }

  function changeSize(newSize) {
    setSize(newSize)
    changeBoard(addExample(createBoard(newSize)))
  }

  return (
    <div className="page">
      <header>
        <h1>Learn the algorithms</h1>
        <p>
          Five ways from A to B. Same loop, but each picks a different cell next.
        </p>
      </header>

      <main>
        <div className="controls">
          <ChoiceGroup
            label="Algorithm"
            options={ALGORITHM_OPTIONS}
            value={algorithmId}
            onChange={changeAlgorithm}
          />
          <BoardTools
            tool={tool}
            onToolChange={setTool}
            size={size}
            onSizeChange={changeSize}
            patterns={PATTERNS}
            onPatternClick={(create) => changeBoard(create(board))}
          />
        </div>

        <Board
          board={board}
          moment={moment}
          showNumbers={showNumbers}
          pointedCell={replay.isPlaying ? null : pointedCell}
          onPaint={(place) => changeBoard(paintCell(board, place, tool))}
          onMoveMarker={(marker, place) =>
            changeBoard(moveMarker(board, marker, place))
          }
        />

        <div className="under-board">
          <p
            className="explanation"
            // Screen readers read this out, except during the animation.
            aria-live={replay.isPlaying ? 'off' : 'polite'}
          >
            {explainMoment({
              algorithm,
              result,
              step: replay.step,
              finish: board.finish,
            })}
          </p>
          <Legend />
        </div>

        <PlayerControls replay={replay} totalSteps={totalSteps}>
          <ChoiceGroup
            label="Speed"
            options={SPEEDS}
            value={speed}
            onChange={setSpeed}
          />
        </PlayerControls>

        <ComparisonTable
          results={results}
          selectedId={algorithmId}
          cellCount={board.grid.flat().length}
        />
      </main>

      <AlgorithmNotes
        algorithm={algorithm}
        moment={moment}
        showNumbers={showNumbers}
        onPointAtCell={setPointedCell}
      />
    </div>
  )
}

// Returns an object like { bfs: { steps, path }, dfs: { steps, path }, ... }
function runAllAlgorithms({ grid, start, finish }) {
  const startCell = grid[start.row][start.column]
  const finishCell = grid[finish.row][finish.column]

  const results = {}
  for (const { id, run } of ALGORITHMS) {
    results[id] = run(grid, startCell, finishCell)
  }
  return results
}
