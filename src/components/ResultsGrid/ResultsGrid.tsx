import type { Castaway, CellResult, GuessResult } from "@/lib/game/types";
import { COLUMNS, describeDirection, type Column } from "./columns";
import styles from "./ResultsGrid.module.css";

export type GuessRow = {
  castaway: Castaway;
  result: GuessResult;
};

type Props = {
  guesses: readonly GuessRow[];
};

const STATUS_TEXT: Record<CellResult["status"], string> = {
  match: "match",
  close: "close",
  miss: "no match",
};

export function ResultsGrid({ guesses }: Props) {
  if (guesses.length === 0) return null;

  return (
    <div className={styles.scroller}>
      <table className={styles.grid}>
        <thead>
          <tr>
            <th scope="col">Castaway</th>
            {COLUMNS.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {guesses.map(({ castaway, result }) => (
            <tr key={castaway.id}>
              <th scope="row" className={styles.name}>
                {castaway.name}
              </th>
              {COLUMNS.map((column) => (
                <ResultCell
                  key={column.key}
                  column={column}
                  castaway={castaway}
                  cell={result[column.key]}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ResultCell({
  column,
  castaway,
  cell,
}: {
  column: Column;
  castaway: Castaway;
  cell: CellResult;
}) {
  const hint = describeDirection(column.key, cell.direction);

  // Status is conveyed by colour *and* by visually hidden text, so it doesn't
  // rely on colour alone.
  const screenReaderText = [STATUS_TEXT[cell.status], hint?.screenReaderText]
    .filter(Boolean)
    .join(", ");

  return (
    <td className={`${styles.cell} ${styles[cell.status]}`}>
      <span>{column.format(castaway)}</span>
      {hint && (
        <span className={styles.hint} aria-hidden="true">
          {hint.arrow}
          {hint.visibleText && ` ${hint.visibleText}`}
        </span>
      )}
      <span className="visually-hidden">({screenReaderText})</span>
    </td>
  );
}
