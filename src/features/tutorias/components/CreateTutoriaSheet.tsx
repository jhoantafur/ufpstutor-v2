"use client";
import React, { useEffect, useState } from "react";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetFooter,
} from "@/components/ui/sheet";
import { buildUtcIso } from "@/lib/date-utils";
import {
	TutoriaForm,
	Student,
	Profesor,
	Asignatura,
} from "../types";
import { useFilteredProfesores } from "../hooks/useFilteredProfesores";

interface Props {
	open: boolean;
	onOpenChange: (v: boolean) => void;
	dropdownData: {
		students: Student[];
		asignaturas: Asignatura[];
	};
	onCreate: (
		payload: Required<
			Pick<
				TutoriaForm,
				| "id_estudiante"
				| "id_profesor"
				| "id_asignatura"
				| "fecha_hora_inicio"
				| "fecha_hora_fin"
			>
		> & { modalidad: string }
	) => Promise<void>;
	loading: boolean;
	error?: string | null;
	setError: (msg: string | null) => void;
	fetchAvailableDates: (
		id_profesor: number,
		id_asignatura: number
	) => Promise<string[]>;
	fetchSlots: (
		date: string,
		id_profesor: number,
		id_asignatura: number
	) => Promise<{ inicio: string; fin: string }[]>;
}

export const CreateTutoriaSheet: React.FC<Props> = ({
	open,
	onOpenChange,
	dropdownData,
	onCreate,
	loading,
	error,
	setError,
	fetchAvailableDates,
	fetchSlots,
}) => {
	const [form, setForm] = useState<TutoriaForm>({
		modalidad: "presencial",
	});
	const [createDate, setCreateDate] = useState("");
	const [isStudentUser, setIsStudentUser] = useState(false);
	const [dates, setDates] = useState<string[]>([]);
	const [slots, setSlots] = useState<
		{ inicio: string; fin: string }[]
	>([]);
	const {
		data: profesores = [],
		isLoading: loadingProfes,
		error: profesoresError,
	} = useFilteredProfesores(form.id_asignatura);
	const [loadingDates, setLoadingDates] = useState(false);

	// Reset on open change
	useEffect(() => {
		if (!open) {
			setForm({ modalidad: "presencial" });
			setCreateDate("");
			setDates([]);
			setSlots([]);
			setError(null);
		}
	}, [open, setError]);

	// Infer logged in student (role ESTUDIANTE) when sheet opens
	useEffect(() => {
		if (!open) return;
		try {
			const role = (
				localStorage.getItem("role") || ""
			).toUpperCase();
			const rawUser = localStorage.getItem("user");
			if (role === "ESTUDIANTE" && rawUser) {
				const parsed = JSON.parse(rawUser);
				const id = parsed.id_usuario || parsed.id;
				if (id) {
					setForm((f) => ({ ...f, id_estudiante: id }));
					setIsStudentUser(true);
					return;
				}
			}
			setIsStudentUser(false);
		} catch {
			setIsStudentUser(false);
		}
	}, [open]);

	// Fetch dates when prof+asign selected
	useEffect(() => {
		async function run() {
			if (open && form.id_profesor && form.id_asignatura) {
				setLoadingDates(true);
				try {
					setDates(
						await fetchAvailableDates(
							Number(form.id_profesor),
							Number(form.id_asignatura)
						)
					);
				} finally {
					setLoadingDates(false);
				}
			} else {
				setDates([]);
			}
		}
		run();
	}, [
		open,
		form.id_profesor,
		form.id_asignatura,
		fetchAvailableDates,
	]);

	// Fetch slots when date changes
	useEffect(() => {
		async function run() {
			if (
				createDate &&
				form.id_profesor &&
				form.id_asignatura
			) {
				setSlots(
					await fetchSlots(
						createDate,
						Number(form.id_profesor),
						Number(form.id_asignatura)
					)
				);
			} else {
				setSlots([]);
			}
		}
		run();
	}, [
		createDate,
		form.id_profesor,
		form.id_asignatura,
		fetchSlots,
	]);

	const disabled =
		loading ||
		!form.id_estudiante ||
		!form.id_asignatura ||
		!form.id_profesor ||
		!form.fecha_hora_inicio;

	return (
		<Sheet
			open={open}
			onOpenChange={onOpenChange}>
			<SheetContent
				aria-describedby="create-tutoria-desc"
				className="space-y-4">
				<SheetHeader>
					<SheetTitle>Agendar tutoría</SheetTitle>
					<p
						id="create-tutoria-desc"
						className="text-muted-foreground text-sm">
						Complete el formulario.
					</p>
				</SheetHeader>
				<div className="flex flex-col space-y-4">
					{/* Estudiante */}
					<div className="flex flex-col">
						<label className="mb-1 font-medium">
							Estudiante
						</label>
						{isStudentUser && form.id_estudiante ? (
							<div className="bg-muted px-3 py-2 border rounded">
								{dropdownData.students.find(
									(s) => s.id === Number(form.id_estudiante)
								)?.nombre || "Estudiante"}
							</div>
						) : (
							<select
								className="px-3 py-2 border rounded"
								value={
									form.id_estudiante
										? String(form.id_estudiante)
										: ""
								}
								onChange={(e) =>
									setForm((f) => ({
										...f,
										id_estudiante: e.target.value
											? Number(e.target.value)
											: undefined,
									}))
								}>
								<option value="">
									Selecciona estudiante
								</option>
								{dropdownData.students.map((s) => (
									<option
										key={s.id}
										value={s.id}>
										{s.nombre}
									</option>
								))}
							</select>
						)}
					</div>
					{/* Asignatura */}
					<div className="flex flex-col">
						<label className="mb-1 font-medium">
							Asignatura
						</label>
						<select
							className="px-3 py-2 border rounded"
							value={
								form.id_asignatura
									? String(form.id_asignatura)
									: ""
							}
							onChange={(e) =>
								setForm((f) => ({
									...f,
									id_asignatura: e.target.value
										? Number(e.target.value)
										: undefined,
									id_profesor: undefined,
									fecha_hora_inicio: undefined,
									fecha_hora_fin: undefined,
								}))
							}>
							<option value="">
								Selecciona asignatura
							</option>
							{dropdownData.asignaturas.map((a) => (
								<option
									key={a.id}
									value={a.id}>
									{a.nombre}
								</option>
							))}
						</select>
					</div>
					{/* Profesor */}
					<div className="flex flex-col">
						<label className="mb-1 font-medium">
							Profesor
						</label>
						{!form.id_asignatura ? (
							<div className="text-gray-500 text-sm">
								Selecciona asignatura primero
							</div>
						) : loadingProfes ? (
							<div className="text-gray-500 text-sm">
								Cargando...
							</div>
						) : profesores.length === 0 ? (
							<div className="text-red-500 text-sm">
								No hay profesores con disponibilidad
							</div>
						) : (
							<select
								className="px-3 py-2 border rounded"
								value={
									form.id_profesor
										? String(form.id_profesor)
										: ""
								}
								onChange={(e) =>
									setForm((f) => ({
										...f,
										id_profesor: e.target.value
											? Number(e.target.value)
											: undefined,
										fecha_hora_inicio: undefined,
										fecha_hora_fin: undefined,
									}))
								}>
								<option value="">
									Selecciona profesor
								</option>
								{profesores.map((p) => (
									<option
										key={p.id}
										value={p.id}>
										{p.nombre}
									</option>
								))}
							</select>
						)}
						{profesoresError && (
							<div className="text-red-500 text-xs">
								{profesoresError.message}
							</div>
						)}
					</div>
					{/* Fecha */}
					<div className="flex flex-col">
						<label className="mb-1 font-medium">
							Fecha
						</label>
						{form.id_profesor && form.id_asignatura ? (
							loadingDates ? (
								<div className="text-gray-500 text-sm">
									Cargando fechas...
								</div>
							) : dates.length > 0 ? (
								<select
									className="px-3 py-2 border rounded"
									value={createDate}
									onChange={(e) => {
										const v = e.target.value;
										setCreateDate(v);
										setForm((f) => ({
											...f,
											fecha_hora_inicio: undefined,
											fecha_hora_fin: undefined,
										}));
									}}>
									<option value="">Selecciona fecha</option>
									{dates.map((d) => (
										<option
											key={d}
											value={d}>
											{d}
										</option>
									))}
								</select>
							) : (
								<div className="text-gray-500 text-sm">
									No hay fechas disponibles
								</div>
							)
						) : (
							<div className="text-gray-500 text-sm">
								Selecciona asignatura y profesor
							</div>
						)}
					</div>
					{/* Horario */}
					<div className="flex flex-col">
						<label className="mb-1 font-medium">
							Horario
						</label>
						{createDate && slots.length > 0 ? (
							<select
								className="px-3 py-2 border rounded"
								value={
									form.fecha_hora_inicio
										? form.fecha_hora_inicio.split("T")[1]
										: ""
								}
								onChange={(e) => {
									const inicio = e.target.value;
									const slot = slots.find(
										(s) => s.inicio === inicio
									);
									if (slot) {
										setForm((f) => ({
											...f,
											fecha_hora_inicio: buildUtcIso(
												createDate,
												slot.inicio
											),
											fecha_hora_fin: buildUtcIso(
												createDate,
												slot.fin
											),
										}));
									}
								}}>
								<option value="">Selecciona horario</option>
								{slots.map((s) => (
									<option
										key={s.inicio}
										value={s.inicio}>
										{s.inicio} - {s.fin}
									</option>
								))}
							</select>
						) : createDate ? (
							<div className="text-gray-500 text-sm">
								No hay horarios libres
							</div>
						) : null}
					</div>
					{error && (
						<div className="text-red-600 text-sm">
							{error}
						</div>
					)}
				</div>
				<SheetFooter className="flex justify-end space-x-2 mt-4">
					<button
						className="px-3 py-2 border rounded"
						onClick={() => onOpenChange(false)}
						type="button">
						Cancelar
					</button>
					<button
						disabled={disabled}
						className="bg-primary disabled:opacity-50 px-3 py-2 rounded text-white"
						onClick={() => {
							if (
								!form.id_estudiante ||
								!form.id_profesor ||
								!form.id_asignatura ||
								!form.fecha_hora_inicio ||
								!form.fecha_hora_fin
							) {
								setError("Campos incompletos");
								return;
							}
							onCreate({
								id_estudiante: Number(form.id_estudiante),
								id_profesor: Number(form.id_profesor),
								id_asignatura: Number(form.id_asignatura),
								fecha_hora_inicio: form.fecha_hora_inicio,
								fecha_hora_fin: form.fecha_hora_fin,
								modalidad: form.modalidad || "presencial",
							});
						}}>
						Agendar
					</button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
};
