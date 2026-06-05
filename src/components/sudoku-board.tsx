import { getBoxes } from '@/engine';
import { cn } from '@/lib/utils';

type SudokuBoardProps = {
	board: string[][];
	highlights: number[];
	guessedCells?: number[];
};

const SudokuBoard = ({ board, highlights, guessedCells = [] }: SudokuBoardProps) => {
	const boxes = getBoxes(board);
	const highlightBoxes = getBoxes(
		Array(81)
			.fill('0')
			.map((_, i) => (highlights.includes(i) ? ['1'] : ['0']))
	);
	const guessedBoxes = getBoxes(
		Array(81)
			.fill('0')
			.map((_, i) => (guessedCells.includes(i) ? ['1'] : ['0']))
	);

	return (
		<div className='rounded-xl outline-4 outline-pink-500 shadow-2xl shadow-pink-800 size-150 grid grid-cols-3 grid-rows-3 overflow-hidden select-none'>
			{Array(9)
				.fill(null)
				.map((_, bi) => (
					<div key={bi} className='outline-2 outline-sky-500 h-full w-full grid grid-cols-3 grid-rows-3'>
						{Array(9)
							.fill(null)
							.map((_, i) => (
								<div
									key={i}
									className={cn(
										'outline outline-gray-500 h-full w-full transition-all -z-10',
										highlightBoxes[bi][i][0] === '1' ? 'bg-sky-800' : '',
										guessedBoxes[bi][i][0] === '1' ? 'text-red-500' : ''
									)}
								>
									{boxes[bi][i].length === 0 ? null : boxes[bi][i].length === 1 ? (
										<div className='flex items-center justify-center h-full w-full text-4xl'>{boxes[bi][i][0]}</div>
									) : boxes[bi][i].length <= 4 ? (
										<div className='grid grid-cols-2 grid-rows-2'>
											{boxes[bi][i].map((n) => (
												<div className='flex items-center justify-center h-full w-full text-2xl' key={n}>
													{n}
												</div>
											))}
										</div>
									) : (
										<div className='grid grid-cols-3 grid-rows-3'>
											{boxes[bi][i].map((n) => (
												<div className='flex items-center justify-center h-full w-full text-md' key={n}>
													{n}
												</div>
											))}
										</div>
									)}
								</div>
							))}
					</div>
				))}
		</div>
	);
};

export default SudokuBoard;
