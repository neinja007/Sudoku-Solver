export type Digit = string;
export type Cell = Digit[];
export type Board = Cell[];

export const numbers: Digit[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const getRows = (board: string[][]) => {
	const rows = [];
	for (let r = 0; r < 9; r++) {
		rows.push(board.slice(r * 9, (r + 1) * 9));
	}

	return rows;
};

export const getCols = (board: string[][]) => {
	const cols = [];
	for (let c = 0; c < 9; c++) {
		cols.push(board.filter((_, i) => i % 9 === c));
	}

	return cols;
};

export const getIndices = (i: number) => {
	const ri = Math.floor(i / 9);
	const ci = i % 9;

	const bri = Math.floor(ri / 3);
	const bci = Math.floor(ci / 3);
	const bi = bri * 3 + bci;

	return { ri, ci, bri, bci, bi };
};

export type Stage = 'fixedOnly' | 'candidatesDisplayed' | 'locatedFewestCandidates';
export type StepReturn = {
	message: string;
	highlights: number[];
	newBoard: string[][];
	stage: Stage;
	nextStepInfo?: StepReturn;
	guessedCells?: number[];
};

export const getBoxes = (board: string[][]) => {
	const boxes = [];

	for (let b = 0; b < 9; b++) {
		boxes.push(board.filter((_, i) => getIndices(i).bi === b));
	}

	return boxes;
};

// const getContainers = (board: string[][]) => [...getRows(board), ...getCols(board), ...getBoxes(board)];

export const hasPossibleSolution = (missing: string[], candidateNumbers: string[][]): boolean => {
	const candidates = candidateNumbers
		.map((candidateNums) => candidateNums.filter((n) => missing.includes(n)))
		.sort((a, b) => a.length - b.length);

	if (candidates.some((candidateNums) => candidateNums.length === 0)) {
		return false;
	}

	const dfs = (position: number, used: Set<string>): boolean => {
		if (position === candidates.length) {
			return true;
		}

		for (const candidate of candidates[position]!) {
			if (used.has(candidate)) {
				continue;
			}

			used.add(candidate);

			if (dfs(position + 1, used)) {
				return true;
			}

			used.delete(candidate);
		}

		return false;
	};

	return dfs(0, new Set());
};

// const hasDuplicate = (values: string[]) => {
// 	return new Set(values).size !== values.length;
// };

// const checkContainer = (container: string[][]) => {
// 	const fixedNumbers = container.filter((cell) => cell.length === 1).map((cell) => cell[0]!);
// 	const candidateNumbers = container.filter((cell) => cell.length > 1);
// 	const emptyCells = container.filter((cell) => cell.length === 0);

// 	const conflict = hasDuplicate(fixedNumbers);
// 	const solved = fixedNumbers.length === 9 && numbers.every((n) => fixedNumbers.includes(n));

// 	const missing = numbers.filter((n) => !fixedNumbers.includes(n));
// 	const possibleSolution = !conflict && emptyCells.length === 0 && hasPossibleSolution(missing, candidateNumbers);

// 	return {
// 		conflict,
// 		possibleSolution,
// 		solved
// 	};
// };

// const checkSudoku = (board: string[][]) => {
// 	let conflict = false;
// 	let possibleSolution = true;
// 	let solved = true;

// 	for (const container of getContainers(board)) {
// 		const result = checkContainer(container);

// 		conflict ||= result.conflict;
// 		possibleSolution &&= result.possibleSolution;
// 		solved &&= result.solved;
// 	}

// 	return {
// 		conflict,
// 		possibleSolution,
// 		solved
// 	};
// };

export const getFixedNumbersBoard = (board: string[][]) => {
	return board.map((cell) => (cell.length > 1 ? [] : cell));
};

// const getSimpleBoard = (board: string[][]) => {
// 	return getFixedNumbersBoard(board)
// 		.map((cell) => (cell.length === 1 ? cell[0] : ' '))
// 		.join('');
// };

export const findCellCandidates = (board: string[][]) => {
	const fixedBoard = getFixedNumbersBoard(board);
	const rows = getRows(fixedBoard);
	const cols = getCols(fixedBoard);
	const boxes = getBoxes(fixedBoard);

	return fixedBoard.map((cell, i) => {
		if (cell.length === 1) {
			return cell;
		}

		const { ri, ci, bi } = getIndices(i);

		const usedNumbers = [...rows[ri]!.map((c) => c[0]), ...cols[ci]!.map((c) => c[0]), ...boxes[bi]!.map((c) => c[0])];

		return numbers.filter((n) => !usedNumbers.includes(n));
	});
};

// const sameBoard = (board1: string[][], board2: string[][]) => {
// 	return getSimpleBoard(board1) === getSimpleBoard(board2);
// };

export const findSmallestCandidateIndex = (board: string[][]) => {
	return board.reduce((bestIndex, cell, i) => {
		if (cell.length <= 1) {
			return bestIndex;
		}

		if (bestIndex === -1 || cell.length < board[bestIndex]!.length) {
			return i;
		}

		return bestIndex;
	}, -1);
};

// const solveBoard = (rawBoard: string[][]): false | string[][] => {
// 	const board = findCellCandidates(rawBoard);
// 	const { conflict, possibleSolution, solved } = checkSudoku(board);

// 	if (conflict || !possibleSolution) {
// 		return false;
// 	}

// 	if (solved) {
// 		return board;
// 	}

// 	if (!sameBoard(rawBoard, board)) {
// 		return solveBoard(board);
// 	}

// 	const guessIndex = findSmallestCandidateIndex(board);

// 	if (guessIndex === -1) {
// 		return false;
// 	}

// 	for (const candidate of board[guessIndex]!) {
// 		const newBoard = structuredClone(board);
// 		newBoard[guessIndex] = [candidate];

// 		const result = solveBoard(newBoard);

// 		if (result) {
// 			return result;
// 		}
// 	}

// 	return false;
// };

// export const goNextStep = (board: string[][], stage: Stage, guessedCells: number[]): StepReturn => {
// 	if (stage === 'fixedOnly') {
// 		const candidatesBoard = findCellCandidates(board);

// 		if (sameBoard(board, candidatesBoard)) {
// 			return {
// 				message: 'We have now found the candidates for each free cell!',
// 				highlights: candidatesBoard.reduce(
// 					(highlights: number[], cell, i) => (cell.length > 1 ? [...highlights, i] : highlights),
// 					[]
// 				),
// 				newBoard: candidatesBoard,
// 				stage: 'candidatesDisplayed'
// 			};
// 		} else {
// 			return {
// 				message: 'We have now found the candidates for each free cell!',
// 				highlights: candidatesBoard.reduce(
// 					(highlights: number[], cell, i) => (cell.length > 1 ? [...highlights, i] : highlights),
// 					[]
// 				),
// 				newBoard: candidatesBoard,
// 				stage: 'candidatesDisplayed',
// 				nextStepInfo: {
// 					message: 'There are the cells with only one candidate, which means that we can safely fill them in:',
// 					highlights: board.reduce(
// 						(highlights: number[], cell, i) =>
// 							cell.length === 0 && candidatesBoard[i].length === 1 ? [...highlights, i] : highlights,
// 						[]
// 					),
// 					newBoard: candidatesBoard,
// 					stage: 'candidatesDisplayed'
// 				}
// 			};
// 		}
// 	}

// 	if (stage === 'candidatesDisplayed') {
// 		const boardString = board.join('');
// 		const candidatesBoard = findCellCandidates(board);
// 		const newCandidatesString = candidatesBoard.join('');
// 		if (boardString === newCandidatesString) {
// 			const smallestCandidateIndex = findSmallestCandidateIndex(candidatesBoard);
// 			return {
// 				message: "No cells with only one candidate! It's time to start structured guesswork.",
// 				highlights: [],
// 				newBoard: candidatesBoard,
// 				stage: 'locatedFewestCandidates',
// 				nextStepInfo: {
// 					message: 'This is the cell with the fewest candidates, so it makes sense to check it first.',
// 					highlights: [smallestCandidateIndex],
// 					newBoard: candidatesBoard,
// 					stage: 'locatedFewestCandidates',
// 					nextStepInfo: {
// 						message:
// 							"Let's try the first candidate: " +
// 							candidatesBoard[smallestCandidateIndex][0] +
// 							' for this cell and see if it leads us to a solution.',
// 						highlights: [smallestCandidateIndex],
// 						newBoard: candidatesBoard,
// 						stage: 'guessing',
// 						guessedCells: [smallestCandidateIndex]
// 					}
// 				}
// 			};
// 		}
// 	}
// 	if (stage === 'locatedFewestCandidates') {
// 		const smallestCandidateIndex = findSmallestCandidateIndex(board);
// 	}
// };
