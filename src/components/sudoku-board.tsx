import { getBoxes } from '@/engine';

type SudokuBoardProps = {
	board: string[][];
	highlights: number[];
};

const SudokuBoard = ({ board, highlights }: SudokuBoardProps) => {
	const boxes = getBoxes(board);

	return (
		<div className='rounded-xl outline-2 outline-pink-500 shadow-2xl shadow-pink-800 size-150 grid grid-cols-3 grid-rows-3 overflow-hidden select-none'>
			{Array(9)
				.fill(null)
				.map((_, bi) => (
					<div key={bi} className='outline outline-sky-500 h-full w-full grid grid-cols-3 grid-rows-3'>
						{Array(9)
							.fill(null)
							.map((_, i) => (
								<div key={i} className='outline outline-gray-500 -z-10 h-full w-full'>
									{boxes[bi][i].length === 0 ? null : boxes[bi][i].length === 1 ? (
										<div className='flex items-center justify-center h-full w-full text-4xl'>{boxes[bi][i][0]}</div>
									) : boxes[bi][i].length <= 4 ? (
										<div className='grid grid-cols-2 grid-rows-2'>
											{boxes[bi][i].map((n) => (
												<div key={n}>{n}</div>
											))}
										</div>
									) : (
										<div className='grid grid-cols-3 grid-rows-3'>
											{boxes[bi][i].map((n) => (
												<div key={n}>{n}</div>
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
