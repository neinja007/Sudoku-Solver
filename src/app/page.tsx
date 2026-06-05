'use client';

import SudokuBoard from '@/components/sudoku-board';
import { Button } from '@/components/ui/button';
import { sudokus } from '@/data';
import { createInitialStepInput, goManualStep, type StepInput, type StepReturn } from '@/engine/stepper';
import Link from 'next/link';
import { useState } from 'react';
import { useEffect } from 'react';

export default function Home() {
	const [board, setBoard] = useState<string[][]>(Array(81).fill([]));
	const [stepInput, setStepInput] = useState<StepInput | null>(null);
	const [message, setMessage] = useState('');
	const [highlights, setHighlights] = useState<number[]>([]);
	const [guessedCells, setGuessedCells] = useState<number[]>([]);
	const [nextStepInfo, setNextStepInfo] = useState<StepReturn | null>(null);

	const resetStepperDisplay = () => {
		setMessage('');
		setHighlights([]);
		setGuessedCells([]);
		setNextStepInfo(null);
	};

	const applyStep = (step: StepReturn) => {
		setBoard(step.newBoard);
		setStepInput(step.nextInput);
		setMessage(step.message);
		setHighlights(step.highlights);
		setGuessedCells(step.guessedCells);
		setNextStepInfo(step.nextStepInfo ?? null);
	};

	const loadManualSudoku = () => {
		const input = window.prompt('Enter sudoku code');

		if (!input || input.length !== 81 || !/^[0-9]+$/.test(input)) {
			alert('Invalid sudoku code! Please enter a string of 81 digits (0 for empty cells).');
			return;
		}
		const nextBoard = input.split('').map((c) => (c === '0' ? [] : [c]));

		setBoard(nextBoard);
		setStepInput(createInitialStepInput(nextBoard));
		setMessage("Sudoku loaded! I'll crush this one, nothing can beat me.");
		setHighlights([]);
		setGuessedCells([]);
		setNextStepInfo(null);
	};

	const loadRandomSudoku = () => {
		const nextBoard = sudokus[Math.floor(Math.random() * sudokus.length)].split('').map((c) => (c === '0' ? [] : [c]));

		setBoard(nextBoard);
		setStepInput(createInitialStepInput(nextBoard));
		setMessage("Sudoku loaded! I'll crush this one, nothing can beat me.");
		setHighlights([]);
		setGuessedCells([]);
		setNextStepInfo(null);
	};

	const goToNextStep = () => {
		if (nextStepInfo) {
			applyStep(nextStepInfo);
			return;
		}

		const input = stepInput ?? createInitialStepInput(board);
		const step = goManualStep(input);

		applyStep(step);
	};

	const cancelCurrentSudoku = () => {
		setBoard(Array(81).fill([]));
		setStepInput(null);
		resetStepperDisplay();
	};

	const hasBoard = board.some((cell) => cell.length > 0);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Enter' && hasBoard) {
				goToNextStep();
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [hasBoard, stepInput, nextStepInfo]);

	return (
		<div>
			<div className='flex items-center flex-col gap-2'>
				<h1 className='text-4xl font-bold text-center mt-10'>Welcome to the Sudoku Solver!</h1>
				<div>
					Programmed by{' '}
					<Link
						href='https://neinja.dev'
						target='_blank'
						rel='noopener noreferrer'
						className='text-blue-500 hover:underline'
					>
						neinja.dev
					</Link>
					. Engine and UI not AI generated.
				</div>
			</div>
			<div className='flex justify-center mt-8'>
				<div className='flex items-center gap-3'>
					{hasBoard ? (
						<>
							<Button onClick={goToNextStep}>Next Step</Button>
							<Button variant='outline' onClick={cancelCurrentSudoku}>
								Cancel current sudoku
							</Button>
						</>
					) : (
						<>
							<Button onClick={loadRandomSudoku}>Solve Random Sudoku</Button>
							<Button onClick={loadManualSudoku}>Load Sudoku</Button>
						</>
					)}
				</div>
			</div>
			{message ? <div className='mx-auto mt-5 max-w-2xl text-center text-lg'>{message}</div> : null}
			{stepInput && stepInput.branchStack.length > 0 ? (
				<div className='mx-auto mt-2 max-w-2xl text-center text-sm text-gray-500'>
					Branch depth: {stepInput.branchStack.length}
				</div>
			) : null}
			<div className='flex justify-center mt-5'>
				<SudokuBoard board={board} highlights={highlights} guessedCells={guessedCells} />
			</div>
		</div>
	);
}
