'use client';

import SudokuBoard from '@/components/sudoku-board';
import { Button } from '@/components/ui/button';
import { sudokus } from '@/data';
import Link from 'next/link';
import { useState } from 'react';

export default function Home() {
	const [board, setBoard] = useState<string[][]>(Array(81).fill([]));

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
					. Not vibe-coded.
				</div>
			</div>
			<div className='flex justify-center mt-8'>
				{board.flat().length > 0 ? (
					<div>
						<Button
							onClick={() => {
								setBoard(
									sudokus[Math.floor(Math.random() * sudokus.length)].split('').map((c) => (c === '0' ? [] : [c]))
								);
							}}
						>
							Next Step
						</Button>
					</div>
				) : (
					<div>
						<Button
							onClick={() => {
								setBoard(
									sudokus[Math.floor(Math.random() * sudokus.length)].split('').map((c) => (c === '0' ? [] : [c]))
								);
							}}
						>
							Load Random Sudoku
						</Button>
					</div>
				)}
			</div>
			<div className='flex justify-center mt-5'>{<SudokuBoard board={board} highlights={[]} />}</div>
		</div>
	);
}
