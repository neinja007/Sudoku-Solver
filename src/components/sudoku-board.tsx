type SudokuBoardProps = {
	board: string[][];
	highlights: number[];
};

const SudokuBoard = ({ board, highlights }: SudokuBoardProps) => {
	return (
		<div className='rounded-xl outline-2 outline-pink-500 shadow-2xl shadow-pink-800 size-150 grid grid-cols-3 grid-rows-3 overflow-hidden'>
			{Array(9)
				.fill(null)
				.map((_, bi) => (
					<div key={bi} className='outline outline-sky-500 h-full w-full grid grid-cols-3 grid-rows-3'>
						{Array(9)
							.fill(null)
							.map((_, bi) => (
								<div key={bi} className='outline outline-gray-500 -z-10 h-full w-full'></div>
							))}
					</div>
				))}
		</div>
	);
};

export default SudokuBoard;
