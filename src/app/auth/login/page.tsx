"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
	apiFetch,
	getApiErrorMessage,
} from "@/lib/api-client";
import { useMutation } from "@tanstack/react-query";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState("");
	const { mutate: loginMutate, isPending: loading } =
		useMutation({
			mutationFn: async () =>
				apiFetch<{
					access_token: string;
					user: { rol: string } & Record<string, any>;
				}>("/auth/login", {
					method: "POST",
					body: JSON.stringify({ email, password }),
					credentials: "include",
				}),
			onSuccess: ({ access_token, user }) => {
				localStorage.setItem("token", access_token);
				localStorage.setItem("user", JSON.stringify(user));
				localStorage.setItem("role", user.rol);
				if (user.rol === "ADMINISTRADOR")
					router.push("/admin");
				else if (
					user.rol === "profesor" ||
					user.rol === "PROFESOR"
				)
					router.push("/teacher");
				else if (user.rol === "ESTUDIANTE")
					router.push("/student");
				else router.push("/");
			},
			onError: (err) => {
				setError(
					getApiErrorMessage(
						err,
						"Error de autenticación. Verifica tu correo y contraseña."
					)
				);
			},
		});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		loginMutate();
	};

	return (
		<div className="flex md:flex-row flex-col bg-[#f6f8fa] min-h-screen">
			{/* Imagen UFPS izquierda */}
			<div className="hidden md:flex flex-1 justify-center items-center bg-gray-200">
				<img
					src="/ufpsafuera.jpg" // Usa tu foto local o una url de la UFPS
					alt="Campus UFPS"
					className="w-full max-w-2xl h-full object-cover"
				/>
			</div>
			{/* Formulario derecha */}
			<div className="flex flex-1 justify-center items-center bg-[#f6f8fa] px-4 py-16">
				<div className="flex flex-col gap-5 bg-white shadow-lg px-10 py-10 rounded-2xl w-full max-w-md">
					<h1 className="mb-0 font-bold text-gray-900 text-2xl md:text-3xl">
						UFPSTutor
					</h1>
					<p className="mb-2 text-gray-500 text-base">
						Ingresa tus credenciales
					</p>
					{error && (
						<p className="bg-red-50 mb-2 p-2 border rounded text-red-500 text-sm text-center">
							{error}
						</p>
					)}
					<form
						onSubmit={handleSubmit}
						className="flex flex-col gap-4">
						<div>
							<label className="block mb-1 font-medium text-gray-700 text-sm">
								Correo electrónico
							</label>
							<div className="relative">
								<Mail className="top-1/2 left-3 absolute w-5 h-5 text-violet-400 -translate-y-1/2" />
								<input
									type="email"
									autoFocus
									placeholder="jhoantafur@ufps.edu.co"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									className="bg-gray-50 py-2 pl-10 border border-gray-200 rounded-md outline-none focus:ring-2 focus:ring-violet-300 w-full text-gray-800"
									required
								/>
							</div>
						</div>
						<div>
							<label className="block mb-1 font-medium text-gray-700 text-sm">
								Contraseña
							</label>
							<div className="relative">
								<Lock className="top-1/2 left-3 absolute w-5 h-5 text-violet-400 -translate-y-1/2" />
								<input
									type={showPassword ? "text" : "password"}
									placeholder="********"
									value={password}
									onChange={(e) =>
										setPassword(e.target.value)
									}
									className="bg-gray-50 py-2 pr-10 pl-10 border border-gray-200 rounded-md outline-none focus:ring-2 focus:ring-violet-300 w-full text-gray-800"
									required
								/>
								<button
									type="button"
									className="top-1/2 right-3 absolute text-gray-400 hover:text-violet-500 -translate-y-1/2"
									onClick={() => setShowPassword((s) => !s)}
									tabIndex={-1}>
									{showPassword ? (
										<EyeOff className="w-5 h-5" />
									) : (
										<Eye className="w-5 h-5" />
									)}
								</button>
							</div>
						</div>
						<div className="flex gap-3 mt-2">
							<button
								type="submit"
								className="flex-1 bg-violet-700 hover:bg-violet-800 shadow py-2 rounded-md font-bold text-white transition"
								disabled={loading}>
								{loading ? (
									<span className="flex justify-center items-center gap-2">
										<span className="border-2 border-white border-t-transparent rounded-full w-4 h-4 animate-spin" />
										Iniciando...
									</span>
								) : (
									"Iniciar sesión"
								)}
							</button>
							<button
								type="button"
								className="flex-1 bg-gray-800 hover:bg-gray-900 shadow py-2 rounded-md font-medium text-white"
								onClick={() =>
									router.push("/forgot-password")
								}
								tabIndex={-1}>
								Recuperar contraseña
							</button>
						</div>
					</form>
					<p className="mt-2 text-gray-300 text-xs text-center">
						&copy; {new Date().getFullYear()} UFPSTutor
					</p>
				</div>
			</div>
		</div>
	);
}
