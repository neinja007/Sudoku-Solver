import {
	findCellCandidates,
	findSmallestCandidateIndex,
	getFixedNumbersBoard,
	getIndices,
	hasPossibleSolution,
	numbers,
	type Board,
	type Digit
} from '@/engine';

export type { Board, Digit } from '@/engine';

export type StepStage = 'fixedOnly' | 'candidatesDisplayed' | 'guessing' | 'backtracking' | 'solved' | 'impossible';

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
	nextStepInfo?: StepReturn;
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
			message: 'Solved! Too easy. You gotta try a harder sudoku!',
			highlights: [],
			newBoard: candidatesBoard,
			stage: 'solved',
			branchStack
		});
	}

	if (input.stage === 'fixedOnly') {
		const candidateHighlights = candidatesBoard.reduce<number[]>(
			(highlights, cell, i) =>
				cell.length > 1 || (cell.length === 1 && board[i]?.length === 0) ? [...highlights, i] : highlights,
			[]
		);
		const singles = board.reduce<number[]>(
			(highlights, cell, i) =>
				cell.length !== 1 && candidatesBoard[i]!.length === 1 ? [...highlights, i] : highlights,
			[]
		);

		return buildReturn({
			message: 'We have now found the candidates for each free cell. Close to solved!',
			highlights: candidateHighlights,
			newBoard: candidatesBoard,
			stage: 'candidatesDisplayed',
			branchStack,
			nextStepInfo:
				singles.length > 0
					? buildReturn({
							message: "Some cells only have one possible option! We can fill 'em in safely.",
							highlights: singles,
							newBoard: getFixedNumbersBoard(candidatesBoard),
							stage: 'fixedOnly',
							branchStack
						})
					: undefined
		});
	}

	if (!sameFixedBoard(board, candidatesBoard)) {
		const singles = board.reduce<number[]>(
			(highlights, cell, i) =>
				cell.length !== 1 && candidatesBoard[i]!.length === 1 ? [...highlights, i] : highlights,
			[]
		);

		return buildReturn({
			message:
				singles.length > 0
					? "Some cells only have one possible option! We can fill 'em in safely."
					: 'Hm. No cells with only one candidate, this means we have to start guessing and eliminating. Tricky! But not enough to beat me...',
			highlights: singles,
			newBoard: candidatesBoard,
			stage: 'candidatesDisplayed',
			branchStack
		});
	}

	const guessIndex = findSmallestCandidateIndex(candidatesBoard);

	if (guessIndex === -1) {
		return buildReturn({
			message: 'There is no candidate left to try! This is impossible.',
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

	// Step 2: guess applied, clean board
	const guessStep = buildReturn({
		message: `Let's assume that ${formatCell(guessIndex)} is ${candidate} and see if that works!`,
		highlights: [guessIndex],
		newBoard: getFixedNumbersBoard(nextBoard),
		stage: 'fixedOnly',
		branchStack: [...branchStack, nextFrame]
	});

	// Step 1: highlight the chosen cell on the still-visible candidates board
	return buildReturn({
		message: `No singles available — time to guess. ${formatCell(guessIndex)} has the fewest candidates (${guessCell.length}), so let's start there.`,
		highlights: [guessIndex],
		newBoard: candidatesBoard,
		stage: 'candidatesDisplayed',
		branchStack,
		nextStepInfo: guessStep
	});
};

const handleContradiction = (board: Board, branchStack: GuessFrame[], proof?: ContainerProof): StepReturn => {
	const rejected: string[] = [];
	const nextStack = cloneBranchStack(branchStack);
	const proofHighlights = proof?.highlights ?? [];
	// Show candidates only for the cells the proof cares about
	const partialBoard = board.map((cell, i) => (cell.length === 1 || proofHighlights.includes(i) ? cell : []));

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

			// Build the updated stack for the new guess independently
			const stackForNewGuess = cloneBranchStack(nextStack);
			stackForNewGuess[stackForNewGuess.length - 1] = nextFrame;

			// Step 2: new guess applied, clean board
			const nextGuessStep = buildReturn({
				message: `Let's now try ${formatCell(frame.cellIndex)} = ${nextCandidate} instead!`,
				highlights: [frame.cellIndex],
				newBoard: getFixedNumbersBoard(nextBoard),
				stage: 'fixedOnly',
				branchStack: stackForNewGuess
			});

			// Step 1: proof shown, partial candidates, original stack so all guessed cells stay lit
			return buildReturn({
				message: `${proof?.message ?? 'The guess therefore cannot work.'} We can therefore rule out ${rejected.join(', ')}.`,
				highlights: proofHighlights,
				newBoard: partialBoard,
				stage: 'candidatesDisplayed',
				branchStack, // original — keeps all guessed cells highlighted
				proof,
				nextStepInfo: nextGuessStep
			});
		}

		nextStack.pop();
	}

	return buildReturn({
		message: `${proof?.message ?? 'This board has a contradiction.'} There is nothing left to try! This is impossible!`,
		highlights: proofHighlights,
		newBoard: partialBoard,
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
				message: `${container.label} has a free cell with no possible candidates! That's not possible.`,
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
				message: `${container.label} cannot contain all missing numbers, given the options we have! We'll have to discard that.`,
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

const sameFixedBoard = (board1: Board, board2: Board): boolean => {
	const fixedBoard1 = getFixedNumbersBoard(board1);
	const fixedBoard2 = getFixedNumbersBoard(board2);

	return fixedBoard1.every((cell, i) => cell.join('') === fixedBoard2[i]!.join(''));
};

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
	proof,
	nextStepInfo
}: {
	message: string;
	highlights: number[];
	newBoard: Board;
	stage: StepStage;
	branchStack: GuessFrame[];
	proof?: ContainerProof;
	nextStepInfo?: StepReturn;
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
		},
		nextStepInfo: cloneStepReturn(nextStepInfo)
	};
};

const cloneStepReturn = (step?: StepReturn): StepReturn | undefined => {
	if (!step) {
		return undefined;
	}

	return {
		message: step.message,
		highlights: [...step.highlights],
		newBoard: cloneBoard(step.newBoard),
		stage: step.stage,
		branchStack: cloneBranchStack(step.branchStack),
		guessedCells: [...step.guessedCells],
		proof: step.proof,
		nextInput: {
			board: cloneBoard(step.nextInput.board),
			stage: step.nextInput.stage,
			branchStack: cloneBranchStack(step.nextInput.branchStack)
		},
		nextStepInfo: cloneStepReturn(step.nextStepInfo)
	};
};

const uniqueNumbers = (values: number[]): number[] => Array.from(new Set(values));

const formatCell = (cellIndex: number): string => {
	const { ri, ci } = getIndices(cellIndex);

	return `r${ri + 1}c${ci + 1}`;
};
