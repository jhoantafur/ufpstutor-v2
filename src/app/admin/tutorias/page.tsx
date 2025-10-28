"use client";
import React, { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CreateTutoriaSheet } from "@/features/tutorias/components/CreateTutoriaSheet";
import { RescheduleTutoriaSheet } from "@/features/tutorias/components/RescheduleTutoriaSheet";
import { TutoriasTable } from "@/features/tutorias/components/TutoriasTable";
import {
	Tutoria,
	Student,
	Profesor,
	Asignatura,
} from "@/features/tutorias/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

const AdminTutoriasPage: React.FC = () => {
	const [showCreate, setShowCreate] = useState(false);
	const [showReschedule, setShowReschedule] =
		useState(false);
	const [selectedTutoria, setSelectedTutoria] =
		useState<Tutoria | null>(null);
	const [createError, setCreateError] = useState<
		string | null
	>(null);
	const [rescheduleError, setRescheduleError] = useState<
		string | null
	>(null);
	const [showDelete, setShowDelete] = useState(false);
	const [deleteId, setDeleteId] = useState<number | null>(
		null
	);

	const { data: tutorias = [], refetch: refetchTutorias } =
		useQuery({
			queryKey: ["tutorias"],
			queryFn: async () =>
				await apiFetch("/tutorias/", { useProxy: false }),
		});

	const {
		data: dropdownData = {
			students: [],
			profesores: [],
			asignaturas: [],
		},
	} = useQuery({
		queryKey: ["dropdowns"],
		queryFn: async () => {
			const [usersRes, rolesRes, asignaturasRes] =
				await Promise.all([
					apiFetch("/users/", { useProxy: false }),
					apiFetch("/roles/", { useProxy: false }),
					apiFetch("/asignaturas/", { useProxy: false }),
				]);
			const users: any[] = usersRes;
			const roles: any[] = rolesRes;
			const asignaturas: any[] = asignaturasRes;
			const profesorRole = roles.find(
				(r) => r.nombre_rol?.toLowerCase() === "profesor"
			);
			const estudianteRole = roles.find(
				(r) => r.nombre_rol?.toLowerCase() === "estudiante"
			);
			const mapUser = (u: any) => ({
				id: u.id_usuario || u.id,
				nombre: u.nombre_completo || u.nombre,
			});
			const mapAsignatura = (a: any) => ({
				id: a.id_asignatura || a.id,
				nombre: a.nombre_asignatura || a.nombre,
			});
			return {
				students: estudianteRole
					? users
							.filter(
								(u) => u.id_rol === estudianteRole.id_rol
							)
							.map(mapUser)
					: [],
				profesores: profesorRole
					? users
							.filter(
								(u) => u.id_rol === profesorRole.id_rol
							)
							.map(mapUser)
					: [],
				asignaturas: asignaturas.map(mapAsignatura),
			} as {
				students: Student[];
				profesores: Profesor[];
				asignaturas: Asignatura[];
			};
		},
	});

	async function fetchAvailableDates(
		id_profesor: number,
		id_asignatura: number
	) {
		const today = new Date();
		const endDate = new Date();
		endDate.setDate(endDate.getDate() + 30);
		const start = today.toISOString().split("T")[0];
		const end = endDate.toISOString().split("T")[0];
		const res = await apiFetch(
			`/disponibilidad/asignatura/${id_asignatura}/profesor/${id_profesor}/dias_libres?start=${start}&end=${end}`,
			{
				useProxy: false,
			}
		);
		return res as string[];
	}
	async function fetchSlots(
		date: string,
		id_profesor: number,
		id_asignatura: number
	) {
		const res = await apiFetch(
			`/disponibilidad/asignatura/${id_asignatura}/profesor/${id_profesor}/libres?fecha=${date}`,
			{ useProxy: false }
		);
		return res as { inicio: string; fin: string }[];
	}

	const handleDelete = async (id: number) => {
		try {
			await apiFetch(`/tutorias/${id}`, {
				method: "DELETE",
				useProxy: false,
			});
			setShowDelete(false);
			setDeleteId(null);
			refetchTutorias();
		} catch (e) {
			console.error(e);
		}
	};

	return (
		<div className="p-8">
			<div className="flex justify-between items-center mb-6">
				<h1 className="font-bold text-2xl">Tutorias</h1>
				<Button onClick={() => setShowCreate(true)}>
					Agendar tutoría
				</Button>
			</div>
			<TutoriasTable
				tutorias={tutorias}
				dropdownData={dropdownData}
				onReschedule={(t) => {
					setSelectedTutoria(t);
					setShowReschedule(true);
				}}
				onDelete={(id) => {
					setShowDelete(true);
					setDeleteId(id);
				}}
			/>
			<CreateTutoriaSheet
				open={showCreate}
				onOpenChange={setShowCreate}
				dropdownData={{
					students: dropdownData.students,
					asignaturas: dropdownData.asignaturas,
				}}
				loading={false}
				error={createError}
				setError={setCreateError}
				fetchAvailableDates={fetchAvailableDates}
				fetchSlots={fetchSlots}
				onCreate={async (payload) => {
					try {
						await apiFetch("/tutorias/", {
							method: "POST",
							body: JSON.stringify(payload),
							useProxy: false,
						});
						setShowCreate(false);
						setCreateError(null);
						refetchTutorias();
					} catch (e: any) {
						setCreateError(
							e?.response?.data?.detail ||
								"Error creando tutoría"
						);
					}
				}}
			/>
			<RescheduleTutoriaSheet
				open={showReschedule}
				onOpenChange={setShowReschedule}
				tutoria={selectedTutoria}
				dropdownData={dropdownData}
				fetchAvailableDates={fetchAvailableDates}
				fetchSlots={fetchSlots}
				loading={false}
				error={rescheduleError}
				setError={setRescheduleError}
				onReschedule={async (payload) => {
					if (!selectedTutoria) return;
					try {
						await apiFetch(
							`/tutorias/reschedule/${selectedTutoria.id_tutoria}`,
							{
								method: "PATCH",
								body: JSON.stringify(payload),
								useProxy: false,
							}
						);
						setShowReschedule(false);
						setRescheduleError(null);
						refetchTutorias();
					} catch (e: any) {
						setRescheduleError(
							e?.response?.data?.detail ||
								"Error reprogramando"
						);
					}
				}}
			/>
			<ConfirmDialog
				open={showDelete}
				title="¿Eliminar esta tutoría?"
				description="Esta acción no se puede deshacer."
				confirmText="Eliminar"
				cancelText="Cancelar"
				onConfirm={() => {
					if (deleteId) handleDelete(deleteId);
				}}
				onCancel={() => {
					setShowDelete(false);
					setDeleteId(null);
				}}
			/>
		</div>
	);
};

export default AdminTutoriasPage;
