import Bun from 'bun';

const numbers = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

const getRows = (board: string[][]) => {
	const rows = [];
	for (let r = 0; r < 9; r++) {
		rows.push(board.slice(r * 9, (r + 1) * 9));
	}

	return rows;
};

const getCols = (board: string[][]) => {
	const cols = [];
	for (let c = 0; c < 9; c++) {
		cols.push(board.filter((_, i) => i % 9 === c));
	}

	return cols;
};

const getIndices = (i: number) => {
	const ri = Math.floor(i / 9);
	const ci = i % 9;

	const bri = Math.floor(ri / 3);
	const bci = Math.floor(ci / 3);
	const bi = bri * 3 + bci;

	return { ri, ci, bri, bci, bi };
};

const getBoxes = (board: string[][]) => {
	const boxes = [];

	for (let b = 0; b < 9; b++) {
		boxes.push(board.filter((_, i) => getIndices(i).bi === b));
	}

	return boxes;
};

const getContainers = (board: string[][]) => [...getRows(board), ...getCols(board), ...getBoxes(board)];

const prettyPrintSudoku = (board: string[][]) => {
	const printableBoard = board.map((c) => (c.length > 1 ? '?' : c.length === 0 ? ' ' : c));

	for (let br = 0; br < 3; br++) {
		for (let sr = 0; sr < 3; sr++) {
			const index = br * 27 + sr * 9;

			console.log(
				printableBoard.slice(index, index + 3).join(' ') +
					' | ' +
					printableBoard.slice(index + 3, index + 6).join(' ') +
					' | ' +
					printableBoard.slice(index + 6, index + 9).join(' ')
			);
		}

		if (br !== 2) {
			console.log(
				Array.from({ length: 21 })
					.map((_, i) => ((i + 2) % 8 === 0 ? '+' : '-'))
					.join('')
			);
		}
	}
};

const hasPossibleSolution = (missing: string[], candidateNumbers: string[][]): boolean => {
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

const hasDuplicate = (values: string[]) => {
	return new Set(values).size !== values.length;
};

const checkContainer = (container: string[][]) => {
	const fixedNumbers = container.filter((cell) => cell.length === 1).map((cell) => cell[0]!);
	const candidateNumbers = container.filter((cell) => cell.length > 1);
	const emptyCells = container.filter((cell) => cell.length === 0);

	const conflict = hasDuplicate(fixedNumbers);
	const solved = fixedNumbers.length === 9 && numbers.every((n) => fixedNumbers.includes(n));

	const missing = numbers.filter((n) => !fixedNumbers.includes(n));
	const possibleSolution = !conflict && emptyCells.length === 0 && hasPossibleSolution(missing, candidateNumbers);

	return {
		conflict,
		possibleSolution,
		solved
	};
};

const checkSudoku = (board: string[][]) => {
	let conflict = false;
	let possibleSolution = true;
	let solved = true;

	for (const container of getContainers(board)) {
		const result = checkContainer(container);

		conflict ||= result.conflict;
		possibleSolution &&= result.possibleSolution;
		solved &&= result.solved;
	}

	return {
		conflict,
		possibleSolution,
		solved
	};
};

const loadSudokus = async (endIndex: number) => {
	// const file = Bun.file('./big-data/sudoku.csv');
	const file = Bun.file('./dataset/sample.csv');
	const contents = await file.text();

	const sudokus = contents
		.split('\n')
		.slice(0, endIndex + 1)
		.map((s) => ({
			problem: s
				.split(',')[0]!
				.trim()
				.split('')
				.map((c) => (c === '0' ? [] : [c])),
			solution: s
				.split(',')[1]!
				.trim()
				.split('')
				.map((c) => (c === '0' ? [] : [c]))
		}));

	return sudokus;
};

const loadSudoku = async (index: number) => {
	// const file = Bun.file('./big-data/sudoku.csv');
	const file = Bun.file('./dataset/sample.csv');
	const contents = await file.text();

	const sudokus = contents.split('\n').slice(1);
	const sudoku = sudokus[index];

	if (!sudoku) {
		throw new Error('No sudoku at index ' + index);
	}

	const [problemText, solutionText] = sudoku.split(',');

	const problem = problemText
		?.trim()
		.split('')
		.map((c) => (c === '0' ? [] : [c]));

	const solution = solutionText
		?.trim()
		.split('')
		.map((c) => (c === '0' ? [] : [c]));

	if (problem?.length !== 81 || solution?.length !== 81) {
		throw new Error('Invalid sudoku row at index ' + index);
	}

	return {
		problem,
		solution
	};
};

const getFixedNumbersBoard = (board: string[][]) => {
	return board.map((cell) => (cell.length > 1 ? [] : cell));
};

const getSimpleBoard = (board: string[][]) => {
	return getFixedNumbersBoard(board)
		.map((cell) => (cell.length === 1 ? cell[0] : ' '))
		.join('');
};

const findCellCandidates = (board: string[][]) => {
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

const sameBoard = (board1: string[][], board2: string[][]) => {
	return getSimpleBoard(board1) === getSimpleBoard(board2);
};

const findSmallestCandidateIndex = (board: string[][]) => {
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

const solveBoard = (rawBoard: string[][]): false | string[][] => {
	const board = findCellCandidates(rawBoard);
	const { conflict, possibleSolution, solved } = checkSudoku(board);

	if (conflict || !possibleSolution) {
		return false;
	}

	if (solved) {
		return board;
	}

	if (!sameBoard(rawBoard, board)) {
		return solveBoard(board);
	}

	const guessIndex = findSmallestCandidateIndex(board);

	if (guessIndex === -1) {
		return false;
	}

	for (const candidate of board[guessIndex]!) {
		const newBoard = structuredClone(board);
		newBoard[guessIndex] = [candidate];

		const result = solveBoard(newBoard);

		if (result) {
			return result;
		}
	}

	return false;
};

let count = 0;

for (const { problem, solution } of await loadSudokus(2)) {
	count++;
	const solvedSudoku = solveBoard(problem);

	if (!solvedSudoku) {
		throw new Error('Could not solve sudoku ' + count);
	}

	if (solvedSudoku.join('') === solution.join('')) {
		console.log('YES! Solved sudoku ' + count);
		console.log(solution.join(''));
	} else {
		console.log('Wrong solution for sudoku ' + count);
		prettyPrintSudoku(solvedSudoku);
		prettyPrintSudoku(solution);
	}
}

// prettyPrintSudoku(
// 	'100007090030020008009600500005300900010080002600004000300000010040000007007000300'
// 		.split('')
// 		.map((c) => (c === '0' ? [] : [c]))
// );
