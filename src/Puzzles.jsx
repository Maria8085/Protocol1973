import { useGame } from './ui.jsx';
import SignalBoard from './SignalBoard.jsx';
import { OrderParts, FieldCamera, CaseFound } from './Vault.jsx';
import { Algorithm, ReservePower } from './Consoles.jsx';
import Wiring from './Wiring.jsx';
import Registers from './Registers.jsx';
import { Calendar, Conclusion } from './Archive.jsx';
import Transfer from './Transfer.jsx';
import Schedule from './Schedule.jsx';

function BookNotes() {
  const { state } = useGame();
  return state.phase ? <Registers /> : <CaseFound />;
}

const puzzles = [SignalBoard, Algorithm, ReservePower, Wiring, OrderParts, FieldCamera, BookNotes, Calendar, Conclusion, Transfer, Schedule];

export function Puzzle({ step }) {
  const Task = puzzles[step];
  return <Task />;
}
