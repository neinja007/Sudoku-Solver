import Link from 'next/link';

export default function Home() {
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
				</div>
			</div>
		</div>
	);
}
