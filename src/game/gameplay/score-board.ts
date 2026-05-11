export interface ScoreBoard {
  total: number;
}

export function createScoreBoard(): ScoreBoard {
  return { total: 0 };
}

export function awardScore(board: ScoreBoard, value: number): ScoreBoard {
  return {
    total: board.total + value,
  };
}
