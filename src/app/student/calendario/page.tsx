"use client";
import TutoriaCalendarComponent from "@/components/tutorias/TutoriaCalendarComponent";
import { useEffect, useState } from "react";
import { format } from "date-fns";

interface Tutoria {
	id_tutoria: number;
	fecha_hora_inicio: string;
	fecha_hora_fin: string;
	modalidad: string;
	id_profesor: number;
	id_asignatura: number;
}

const API_URL =
	process.env.NEXT_PUBLIC_API_URL ||
	"http://localhost:8000";

export default function CalendarioPage() {
	const [upcoming, setUpcoming] = useState<Tutoria | null>(
		null
	);
	const [loading, setLoading] = useState(false);
	const [profesorNombre, setProfesorNombre] = useState("");
	const [asignaturaNombre, setAsignaturaNombre] =
		useState("");

	useEffect(() => {
		const role = (
			localStorage.getItem("role") || ""
		).toUpperCase();
		const userStr = localStorage.getItem("user");
		if (role !== "ESTUDIANTE" || !userStr) return;
		try {
			const userObj = JSON.parse(userStr);
			const id = userObj.id_usuario || userObj.id;
			if (!id) return;
			const fetchData = async () => {
				setLoading(true);
				try {
					const [tutoriasRes, usersRes, asignaturasRes] =
						await Promise.all([
							fetch(`${API_URL}/tutorias/estudiante/${id}`),
							fetch(`${API_URL}/users/`),
							fetch(`${API_URL}/asignaturas/`),
						]);
					const data: Tutoria[] = await tutoriasRes.json();
					const users = await usersRes.json();
					const asignaturas = await asignaturasRes.json();
					const now = new Date();
					const future = data
						.filter(
							(t) => new Date(t.fecha_hora_inicio) > now
						)
						.sort(
							(a, b) =>
								new Date(a.fecha_hora_inicio).getTime() -
								new Date(b.fecha_hora_inicio).getTime()
						);
					const next = future[0] || null;
					setUpcoming(next);
					if (next) {
						const u = users.find(
							(x: any) =>
								(x.id_usuario || x.id) === next.id_profesor
						);
						setProfesorNombre(
							u?.nombre_completo ||
								u?.nombre ||
								`Profesor ${next.id_profesor}`
						);
						const a = asignaturas.find(
							(x: any) =>
								(x.id_asignatura || x.id) ===
								next.id_asignatura
						);
						setAsignaturaNombre(
							a?.nombre_asignatura ||
								a?.nombre ||
								`Asignatura ${next.id_asignatura}`
						);
					} else {
						setProfesorNombre("");
						setAsignaturaNombre("");
					}
				} catch {
					setUpcoming(null);
					setProfesorNombre("");
					setAsignaturaNombre("");
				} finally {
					setLoading(false);
				}
			};
			fetchData();
		} catch {
			/* ignore */
		}
	}, []);

	return (
		<main className="bg-gray-50 p-8 min-h-screen">
			<h1 className="mb-4 font-bold text-2xl">
				Calendario de Tutorías
			</h1>
			<div className="mb-6">
				<h2 className="mb-2 font-semibold text-lg">
					Próxima tutoría
				</h2>
				{loading ? (
					<div className="text-gray-500 text-sm">
						Cargando...
					</div>
				) : upcoming ? (
					<div className="flex flex-col gap-1 bg-white shadow-sm p-4 border rounded-lg">
						<div className="font-medium text-sm">
							ID #{upcoming.id_tutoria}
						</div>
						<div className="text-gray-600 text-xs">
							Inicio:{" "}
							{format(
								new Date(upcoming.fecha_hora_inicio),
								"yyyy-MM-dd HH:mm"
							)}
						</div>
						<div className="text-gray-600 text-xs">
							Fin:{" "}
							{format(
								new Date(upcoming.fecha_hora_fin),
								"yyyy-MM-dd HH:mm"
							)}
						</div>
						<div className="text-xs">
							Modalidad: {upcoming.modalidad}
						</div>
						<div className="text-xs">
							Profesor: {profesorNombre}
						</div>
						<div className="text-xs">
							Asignatura: {asignaturaNombre}
						</div>
					</div>
				) : (
					<div className="text-gray-500 text-sm">
						No tienes tutorías próximas.
					</div>
				)}
			</div>
			<TutoriaCalendarComponent />
		</main>
	);
}
