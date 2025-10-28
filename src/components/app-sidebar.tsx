"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
	Calendar,
	MessageSquare,
	FileText,
	User,
	LogOut,
} from "lucide-react";

const menuByRole: Record<string, any[]> = {
	administrador: [
		{
			title: "Usuarios",
			href: "/admin/users",
			icon: User,
		},
		{
			title: "Asignaturas",
			href: "/admin/asignaturas",
			icon: MessageSquare,
		},
		{
			title: "Tutorías",
			href: "/admin/tutorias",
			icon: Calendar,
		},
		{
			title: "Cambiar contraseña",
			href: "/admin/password",
			icon: User,
		},
	],
	profesor: [
		{
			title: "Asignaturas",
			href: "/teacher/asignatura",
			icon: MessageSquare,
		},
		{
			title: "Horarios",
			href: "/teacher/disponibilidad",
			icon: Calendar,
		},
		{
			title: "Tutoría",
			href: "/teacher/tutorias",
			icon: FileText,
		},
		{
			title: "Cambiar contraseña",
			href: "/teacher/password",
			icon: User,
		},
	],
	estudiante: [
		{
			title: "Mi calendario",
			href: "/student/calendario",
			icon: Calendar,
		},
		{
			title: "Chat",
			href: "/student/chat",
			icon: MessageSquare,
		},
		{
			title: "Tutorías",
			href: "/student/tutorias",
			icon: FileText,
		},
		{
			title: "Mi perfil",
			href: "/student/detalles",
			icon: FileText,
		},
	],
};

export function AppSidebar() {
	const path = usePathname() || "/";
	const router = useRouter();
	const [role, setRole] = useState<string | null>(null);
	const [user, setUser] = useState<any>(null);

	useEffect(() => {
		const storedRole = localStorage
			.getItem("role")
			?.toLowerCase();
		const storedUser = localStorage.getItem("user");
		setRole(storedRole ?? "");
		if (storedUser) setUser(JSON.parse(storedUser));
	}, []);

	const menuItems = menuByRole[role || ""] || [];

	const handleLogout = () => {
		localStorage.removeItem("token");
		localStorage.removeItem("user");
		localStorage.removeItem("role");
		router.push("/auth/login");
	};

	return (
		<aside className="flex flex-col bg-white shadow-none border-r w-56 h-screen">
			<div className="flex flex-col gap-0 px-6 pt-7 pb-3">
				<span className="font-semibold text-sm leading-tight">
					UFPSTutor
				</span>
				{user && (
					<>
						<span className="mt-1 font-medium text-[15px] leading-none">
							{user.nombre} {user.apellido}
						</span>
						<span className="mt-0.5 text-[13px] text-gray-400 capitalize">
							{role}
						</span>
					</>
				)}
				<hr className="mt-3 mb-2 border-gray-200" />
			</div>
			<nav className="flex flex-col flex-1 gap-1">
				{menuItems.map(({ title, href, icon: Icon }) => {
					const isActive =
						path === href ||
						(path.startsWith(href) && href !== "/admin"); // Marca activo en subrutas
					return (
						<Link
							key={href}
							href={href}
							className={`flex items-center gap-2 px-7 py-2 rounded-lg text-[15px] font-medium transition
								${
									isActive
										? "bg-violet-100 text-violet-700"
										: "text-gray-700 hover:bg-gray-50"
								}`}>
							<Icon
								className={`w-5 h-5
									${isActive ? "stroke-violet-700" : "stroke-gray-400"}`}
								strokeWidth={2}
							/>
							<span>{title}</span>
						</Link>
					);
				})}
			</nav>
			<div className="flex-0 mt-auto px-4 pb-6">
				<button
					onClick={handleLogout}
					className="flex items-center gap-2 hover:bg-gray-50 px-3 py-2 rounded-md w-full font-medium text-[15px] text-gray-500 hover:text-violet-600 transition">
					<LogOut className="stroke-gray-400 w-5 h-5" />
					Cerrar sesión
				</button>
			</div>
		</aside>
	);
}
