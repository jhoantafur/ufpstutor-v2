import "@/styles/globals.css"; // estilos globales

import Providers from "./providers";

// estilos globales

// estilos globales

// estilos globales

export const metadata = {
	title: "UFPSTutor",
	description: "Agendamiento de tutorías e IA",
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="es">
			<head>
				{/* Aquí Next insertará automáticamente los <meta> de metadata */}
			</head>
			<body className="bg-gray-100 text-gray-900">
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
