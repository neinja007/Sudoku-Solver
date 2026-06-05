import {
	findCellCandidates,
	findSmallestCandidateIndex,
	getIndices,
	hasPossibleSolution,
	numbers,
	type Board,
	type Digit
} from '@/engine';

export type { Board, Digit } from '@/engine';

export type StepStage =
	| 'fixedOnly'
	| 'candidatesDisplayed'
	| 'guessing'
	| 'backtracking'
	| 'solved'
	| 'impossible';

export type ContainerType = 'row' | 'column' | 'box';

export type ContainerProof = {
	type: ContainerType;
	index: number;
	label: string;
	cellIndices: number[];
	reason: 'duplicateFixedNumber' | 'emptyCandidateCell' | 'impossibleCandidateMatching';
	message: string;
	highlights: number[];
	missingNumbers: Digit[];
	candidateCells: {
		cellIndex: number;
		candidates: Digit[];
	}[];
};

export type GuessFrame = {
	depth: number;
	cellIndex: number;
	candidates: Digit[];
	candidateIndex: number;
	candidate: Digit;
	baseBoard: Board;
};

export type StepInput = {
	board: Board;
	stage: StepStage;
	branchStack: GuessFrame[];
};

export type StepReturn = {
	message: string;
	highlights: number[];
	newBoard: Board;
	stage: StepStage;
	branchStack: GuessFrame[];
	guessedCells: number[];
	proof?: ContainerProof;
	nextInput: StepInput;
};

type ContainerDescriptor = {
	type: ContainerType;
	index: number;
	label: string;
	cellIndices: number[];
	cells: Board;
};

type SudokuCheck = {
	conflict: boolean;
	possibleSolution: boolean;
	solved: boolean;
	proof?: ContainerProof;
};

export const createInitialStepInput = (board: Board): StepInput => ({
	board: cloneBoard(board),
	stage: 'fixedOnly',
	branchStack: []
});

export const goManualStep = (input: StepInput): StepReturn => {
	const board = cloneBoard(input.board);
	const branchStack = cloneBranchStack(input.branchStack);
	const candidatesBoard = findCellCandidates(board);
	const check = checkSudoku(candidatesBoard);

	if (check.conflict || !check.possibleSolution) {
		return handleContradiction(candidatesBoard, branchStack, check.proof);
	}

	if (check.solved) {
		return buildReturn({
			message: 'Solved. Every row, column, and box now contains 1 through 9.',
			highlights: candidatesBoard.map((_, i) => i),
			newBoard: candidatesBoard,
			stage: 'solved',
			branchStack
		});
	}

	if (input.stage === 'fixedOnly') {
		return buildReturn({
			message: 'We have now found the candidates for each free cell.',
			highlights: candidatesBoard.reduce<number[]>((highlights, cell, i) => (cell.length > 1 ? [...highlights, i] : highlights), []),
			newBoard: candidatesBoard,
			stage: 'candidatesDisplayed',
			branchStack
		});
	}

	if (!sameCandidateBoard(board, candidatesBoard)) {
		const singles = board.reduce<number[]>(
			(highlights, cell, i) => (cell.length !== 1 && candidatesBoard[i]!.length === 1 ? [...highlights, i] : highlights),
			[]
		);

		return buildReturn({
			message:
				singles.length > 0
					? 'These cells now have only one candidate, so we can safely fix them.'
					: 'The existing assumptions removed some candidates, so we update the board before guessing again.',
			highlights: singles.length > 0 ? singles : changedCandidateCells(board, candidatesBoard),
			newBoard: candidatesBoard,
			stage: 'candidatesDisplayed',
			branchStack
		});
	}

	const guessIndex = findSmallestCandidateIndex(candidatesBoard);

	if (guessIndex === -1) {
		return buildReturn({
			message: 'No contradiction is visible, but there is no useful candidate cell left to branch on.',
			highlights: [],
			newBoard: candidatesBoard,
			stage: 'impossible',
			branchStack
		});
	}

	const guessCell = candidatesBoard[guessIndex]!;
	const candidate = guessCell[0]!;
	const nextBoard = cloneBoard(candidatesBoard);
	const nextFrame: GuessFrame = {
		depth: branchStack.length + 1,
		cellIndex: guessIndex,
		candidates: [...guessCell],
		candidateIndex: 0,
		candidate,
		baseBoard: cloneBoard(candidatesBoard)
	};

	nextBoard[guessIndex] = [candidate];

	return buildReturn({
		message: `No forced move is available, so we assume ${formatCell(guessIndex)} is ${candidate} and test that branch.`,
		highlights: [guessIndex],
		newBoard: nextBoard,
		stage: 'guessing',
		branchStack: [...branchStack, nextFrame]
	});
};

const handleContradiction = (board: Board, branchStack: GuessFrame[], proof?: ContainerProof): StepReturn => {
	const rejected: string[] = [];
	const nextStack = cloneBranchStack(branchStack);

	while (nextStack.length > 0) {
		const frame = nextStack[nextStack.length - 1]!;

		rejected.push(`${formatCell(frame.cellIndex)} = ${frame.candidate}`);

		if (frame.candidateIndex + 1 < frame.candidates.length) {
			const nextCandidateIndex = frame.candidateIndex + 1;
			const nextCandidate = frame.candidates[nextCandidateIndex]!;
			const nextFrame: GuessFrame = {
				...frame,
				candidateIndex: nextCandidateIndex,
				candidate: nextCandidate,
				baseBoard: cloneBoard(frame.baseBoard)
			};
			const nextBoard = cloneBoard(frame.baseBoard);

			nextBoard[frame.cellIndex] = [nextCandidate];
			nextStack[nextStack.length - 1] = nextFrame;

			return buildReturn({
				message: `${proof?.message ?? 'This branch cannot work.'} Reject ${rejected.join(', ')}. Next, try ${formatCell(
					frame.cellIndex
				)} = ${nextCandidate}.`,
				highlights: uniqueNumbers([...(proof?.highlights ?? []), frame.cellIndex]),
				newBoard: nextBoard,
				stage: 'backtracking',
				branchStack: nextStack,
				proof
			});
		}

		nextStack.pop();
	}

	return buildReturn({
		message: `${proof?.message ?? 'This board has a contradiction.'} There are no remaining branches to try.`,
		highlights: proof?.highlights ?? [],
		newBoard: board,
		stage: 'impossible',
		branchStack: [],
		proof
	});
};

const checkSudoku = (board: Board): SudokuCheck => {
	let solved = true;

	for (const container of getContainerDescriptors(board)) {
		const result = checkContainer(container);

		if (result.proof) {
			return {
				conflict: result.proof.reason === 'duplicateFixedNumber',
				possibleSolution: false,
				solved: false,
				proof: result.proof
			};
		}

		solved &&= result.solved;
	}

	return {
		conflict: false,
		possibleSolution: true,
		solved
	};
};

const checkContainer = (container: ContainerDescriptor): { solved: boolean; proof?: ContainerProof } => {
	const fixedEntries = container.cells
		.map((cell, localIndex) => ({ cell, cellIndex: container.cellIndices[localIndex]! }))
		.filter(({ cell }) => cell.length === 1);
	const fixedNumbers = fixedEntries.map(({ cell }) => cell[0]!);
	const duplicate = fixedNumbers.find((number, i) => fixedNumbers.indexOf(number) !== i);

	if (duplicate) {
		const duplicateCells = fixedEntries.filter(({ cell }) => cell[0] === duplicate).map(({ cellIndex }) => cellIndex);

		return {
			solved: false,
			proof: {
				type: container.type,
				index: container.index,
				label: container.label,
				cellIndices: container.cellIndices,
				reason: 'duplicateFixedNumber',
				message: `${container.label} contains ${duplicate} more than once.`,
				highlights: duplicateCells,
				missingNumbers: numbers.filter((n) => !fixedNumbers.includes(n)),
				candidateCells: []
			}
		};
	}

	const solved = fixedNumbers.length === 9 && numbers.every((n) => fixedNumbers.includes(n));

	if (solved) {
		return { solved };
	}

	const missing = numbers.filter((n) => !fixedNumbers.includes(n));
	const candidateEntries = container.cells
		.map((cell, localIndex) => ({
			candidates: cell.filter((n) => missing.includes(n)),
			cellIndex: container.cellIndices[localIndex]!,
			fixed: cell.length === 1
		}))
		.filter(({ fixed }) => !fixed)
		.map(({ cellIndex, candidates }) => ({ cellIndex, candidates }));
	const emptyCandidate = candidateEntries.find(({ candidates }) => candidates.length === 0);

	if (emptyCandidate) {
		return {
			solved: false,
			proof: {
				type: container.type,
				index: container.index,
				label: container.label,
				cellIndices: container.cellIndices,
				reason: 'emptyCandidateCell',
				message: `${container.label} has a free cell with no possible candidates.`,
				highlights: [emptyCandidate.cellIndex],
				missingNumbers: missing,
				candidateCells: candidateEntries
			}
		};
	}

	const possibleSolution = hasPossibleSolution(
		missing,
		candidateEntries.map(({ candidates }) => candidates)
	);

	if (!possibleSolution) {
		return {
			solved: false,
			proof: {
				type: container.type,
				index: container.index,
				label: container.label,
				cellIndices: container.cellIndices,
				reason: 'impossibleCandidateMatching',
				message: `${container.label} cannot place all missing numbers with the current candidates.`,
				highlights: candidateEntries.map(({ cellIndex }) => cellIndex),
				missingNumbers: missing,
				candidateCells: candidateEntries
			}
		};
	}

	return { solved: false };
};

const getContainerDescriptors = (board: Board): ContainerDescriptor[] => {
	const rows = Array.from({ length: 9 }, (_, row) => ({
		type: 'row' as const,
		index: row,
		label: `Row ${row + 1}`,
		cellIndices: Array.from({ length: 9 }, (_, col) => row * 9 + col)
	}));
	const columns = Array.from({ length: 9 }, (_, col) => ({
		type: 'column' as const,
		index: col,
		label: `Column ${col + 1}`,
		cellIndices: Array.from({ length: 9 }, (_, row) => row * 9 + col)
	}));
	const boxes = Array.from({ length: 9 }, (_, box) => {
		const startRow = Math.floor(box / 3) * 3;
		const startCol = (box % 3) * 3;

		return {
			type: 'box' as const,
			index: box,
			label: `Box ${box + 1}`,
			cellIndices: Array.from({ length: 9 }, (_, i) => startRow * 9 + startCol + Math.floor(i / 3) * 9 + (i % 3))
		};
	});

	return [...rows, ...columns, ...boxes].map((container) => ({
		...container,
		cells: container.cellIndices.map((cellIndex) => board[cellIndex]!)
	}));
};

const sameCandidateBoard = (board1: Board, board2: Board): boolean => board1.every((cell, i) => cell.join('') === board2[i]!.join(''));

const changedCandidateCells = (board1: Board, board2: Board): number[] =>
	board1.reduce<number[]>((changed, cell, i) => (cell.join('') !== board2[i]!.join('') ? [...changed, i] : changed), []);

const cloneBoard = (board: Board): Board => board.map((cell) => [...cell]);

const cloneBranchStack = (branchStack: GuessFrame[]): GuessFrame[] =>
	branchStack.map((frame) => ({
		...frame,
		candidates: [...frame.candidates],
		baseBoard: cloneBoard(frame.baseBoard)
	}));

const buildReturn = ({
	message,
	highlights,
	newBoard,
	stage,
	branchStack,
	proof
}: {
	message: string;
	highlights: number[];
	newBoard: Board;
	stage: StepStage;
	branchStack: GuessFrame[];
	proof?: ContainerProof;
}): StepReturn => {
	const clonedBoard = cloneBoard(newBoard);
	const clonedStack = cloneBranchStack(branchStack);

	return {
		message,
		highlights,
		newBoard: clonedBoard,
		stage,
		branchStack: clonedStack,
		guessedCells: clonedStack.map(({ cellIndex }) => cellIndex),
		proof,
		nextInput: {
			board: cloneBoard(clonedBoard),
			stage,
			branchStack: cloneBranchStack(clonedStack)
		}
	};
};

const uniqueNumbers = (values: number[]): number[] => Array.from(new Set(values));

const formatCell = (cellIndex: number): string => {
	const { ri, ci } = getIndices(cellIndex);

	return `r${ri + 1}c${ci + 1}`;
};
