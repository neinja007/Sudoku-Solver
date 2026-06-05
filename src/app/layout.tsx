import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const rubik = localFont({
	src: [
		{
			path: '../../public/font/Rubik-VariableFont_wght.ttf',
			style: 'normal'
		},
		{
			path: '../../public/font/Rubik-Italic-VariableFont_wght.ttf',
			style: 'italic'
		}
	],
	variable: '--font-rubik',
	display: 'swap'
});

export const metadata: Metadata = {
	title: 'Sudoku Solver',
	description: 'A lovely interactive sudoku solver!'
};

export default function RootLayout({
	children
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang='en' className={`${rubik.variable} h-full antialiased`}>
			<body className='min-h-full flex flex-col'>{children}</body>
		</html>
	);
}
