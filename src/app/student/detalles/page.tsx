"use client";
import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import {
	Table,
	TableHeader,
	TableRow,
	TableHead,
	TableBody,
	TableCell,
} from "@/components/ui/table";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";

const API_URL =
	process.env.NEXT_PUBLIC_API_URL ||
	"http://localhost:8000";

// User and domain types
interface User {
	id_usuario: number;
	nombre_completo?: string;
	nombre?: string;
	email?: string;
	id_rol: number;
}

interface Tutoria {
	id_tutoria: number;
	id_estudiante: number;
	id_profesor: number;
	id_asignatura: number;
	estudiante?: string;
	profesor?: string;
	asignatura?: string;
	fecha_hora_inicio: string;
	fecha_hora_fin: string;
	modalidad: string;
}

interface Asignatura {
	id: number;
	nombre: string;
}

const roleMap: Record<number, string> = {
	1: "ADMINISTRADOR",
	2: "PROFESOR",
	3: "ESTUDIANTE",
};

const UserDetailsPage = () => {
	const [userid, setUserid] = useState<string | null>(null);
	const [user, setUser] = useState<User | null>(null);
	const [tutorias, setTutorias] = useState<Tutoria[]>([]);
	const [asignaturas, setAsignaturas] = useState<
		Asignatura[]
	>([]);
	const [loadingUser, setLoadingUser] = useState(true);
	const [loadingData, setLoadingData] = useState(false);

	useEffect(() => {
		// Get userId from localStorage on mount
		const storedUser = localStorage.getItem("user");
		if (storedUser) {
			try {
				const parsed = JSON.parse(storedUser);
				setUserid(parsed.id_usuario || parsed.id);
			} catch {
				setUserid(null);
			}
		} else {
			setUserid(null);
		}
	}, []);

	const userRole =
		user && user.id_rol ? roleMap[user.id_rol] || "" : "";

	useEffect(() => {
		if (!userid) return;
		const fetchUser = async () => {
			setLoadingUser(true);
			try {
				const userRes = await apiFetch(`/users/${userid}`, {
					useProxy: false,
				});
				setUser(userRes);
			} catch (err) {
				setUser(null);
			} finally {
				setLoadingUser(false);
			}
		};
		fetchUser();
	}, [userid]);

	useEffect(() => {
		const fetchData = async () => {
			if (!user || !userRole || !userid) return;
			setLoadingData(true);
			try {
				let tutoriasRes: Tutoria[] = [];
				let asignaturasRes: Asignatura[] = [];
				if (userRole === "ESTUDIANTE") {
					tutoriasRes = await apiFetch(
						`/tutorias/estudiante/${userid}`,
						{ useProxy: false }
					);
					asignaturasRes = await apiFetch(
						`/asignaturas/estudiante/${userid}`,
						{ useProxy: false }
					);
				} else if (userRole === "PROFESOR") {
					tutoriasRes = await apiFetch(
						`/tutorias/profesor/${userid}`,
						{ useProxy: false }
					);
					asignaturasRes = await apiFetch(
						`/asignaturas/profesor/${userid}`,
						{ useProxy: false }
					);
				} else if (userRole === "ADMINISTRADOR") {
					tutoriasRes = await apiFetch(`/tutorias/`, {
						useProxy: false,
					});
					asignaturasRes = await apiFetch(`/asignaturas/`, {
						useProxy: false,
					});
				}
				setTutorias(tutoriasRes);
				setAsignaturas(asignaturasRes);
			} catch (err) {
				setTutorias([]);
				setAsignaturas([]);
			} finally {
				setLoadingData(false);
			}
		};
		if (user && userid) {
			fetchData();
		}
	}, [user, userRole, userid]);

	if (loadingUser)
		return <div className="p-8">Cargando usuario...</div>;
	if (!user)
		return <div className="p-8">Usuario no encontrado</div>;

	return (
		<div className="space-y-8 p-8">
			<div>
				<h1 className="mb-2 font-bold text-2xl">
					Detalles de Usuario
				</h1>
				<div className="mb-4">
					<div>
						<b>Nombre:</b>{" "}
						{user.nombre_completo || user.nombre}
					</div>
					<div>
						<b>Email:</b> {user.email}
					</div>
					<div>
						<b>Rol:</b> {userRole}
					</div>
				</div>
			</div>
		</div>
	);
};

export default UserDetailsPage;
