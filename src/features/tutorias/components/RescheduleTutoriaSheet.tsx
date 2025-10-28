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
	Tutoria,
	TutoriaForm,
	Student,
	Profesor,
	Asignatura,
} from "../types";

interface Props {
	open: boolean;
	onOpenChange: (v: boolean) => void;
	tutoria: Tutoria | null;
	dropdownData: {
		students: Student[];
		profesores: Profesor[];
		asignaturas: Asignatura[];
	};
	fetchAvailableDates: (
		id_profesor: number,
		id_asignatura: number
	) => Promise<string[]>;
	fetchSlots: (
		date: string,
		id_profesor: number,
		id_asignatura: number
	) => Promise<{ inicio: string; fin: string }[]>;
	onReschedule: (payload: {
		fecha_hora_inicio: string;
		fecha_hora_fin: string;
		modalidad?: string;
	}) => Promise<void>;
	loading: boolean;
	error?: string | null;
	setError: (e: string | null) => void;
}

export const RescheduleTutoriaSheet: React.FC<Props> = ({
	open,
	onOpenChange,
	tutoria,
	dropdownData,
	fetchAvailableDates,
	fetchSlots,
	onReschedule,
	loading,
	error,
	setError,
}) => {
	const [date, setDate] = useState("");
	const [dates, setDates] = useState<string[]>([]);
	const [slots, setSlots] = useState<
		{ inicio: string; fin: string }[]
	>([]);
	const [form, setForm] = useState<TutoriaForm>({});
	const [loadingDates, setLoadingDates] = useState(false);
	const canLoad = open && tutoria;

	// initialize when opening
	useEffect(() => {
		if (tutoria && open) {
			setForm({
				id_profesor: tutoria.id_profesor,
				id_estudiante: tutoria.id_estudiante,
				id_asignatura: tutoria.id_asignatura,
				fecha_hora_inicio: tutoria.fecha_hora_inicio,
				fecha_hora_fin: tutoria.fecha_hora_fin,
				modalidad: tutoria.modalidad,
			});
			// only allow reselect future dates
			const tutoriaDate = tutoria.fecha_hora_inicio.slice(
				0,
				10
			);
			const todayStr = new Date()
				.toISOString()
				.split("T")[0];
			setDate(tutoriaDate > todayStr ? tutoriaDate : "");
			setSlots([]);
			setDates([]);
			setError(null);
		}
		if (!open) {
			setDate("");
			setSlots([]);
			setDates([]);
		}
	}, [tutoria, open, setError]);

	// load dates
	useEffect(() => {
		async function run() {
			if (
				canLoad &&
				form.id_profesor &&
				form.id_asignatura
			) {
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
			}
		}
		run();
	}, [
		canLoad,
		form.id_profesor,
		form.id_asignatura,
		fetchAvailableDates,
	]);

	// load slots
	useEffect(() => {
		async function run() {
			if (date && form.id_profesor && form.id_asignatura) {
				setSlots(
					await fetchSlots(
						date,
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
		date,
		form.id_profesor,
		form.id_asignatura,
		fetchSlots,
	]);

	const disabled = loading || !form.fecha_hora_inicio;

	return (
		<Sheet
			open={open}
			onOpenChange={onOpenChange}>
			<SheetContent
				aria-describedby="reschedule-desc"
				className="space-y-4">
				<SheetHeader>
					<SheetTitle>Reprogramar tutoría</SheetTitle>
					<p
						id="reschedule-desc"
						className="text-muted-foreground text-sm">
						Seleccione nueva fecha y horario.
					</p>
				</SheetHeader>
				{!tutoria ? (
					<div className="text-sm">
						No hay tutoría seleccionada
					</div>
				) : (
					<div className="flex flex-col space-y-4">
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Profesor
							</label>
							<div className="px-3 py-2 border rounded">
								{dropdownData.profesores.find(
									(p) =>
										String(p.id) ===
										String(form.id_profesor)
								)?.nombre || form.id_profesor}
							</div>
						</div>
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Estudiante
							</label>
							<div className="px-3 py-2 border rounded">
								{dropdownData.students.find(
									(s) =>
										String(s.id) ===
										String(form.id_estudiante)
								)?.nombre || form.id_estudiante}
							</div>
						</div>
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Asignatura
							</label>
							<div className="px-3 py-2 border rounded">
								{dropdownData.asignaturas.find(
									(a) =>
										String(a.id) ===
										String(form.id_asignatura)
								)?.nombre || form.id_asignatura}
							</div>
						</div>
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Fecha
							</label>
							{loadingDates ? (
								<div className="text-gray-500 text-sm">
									Cargando fechas...
								</div>
							) : dates.length > 0 ? (
								<select
									className="px-3 py-2 border rounded"
									value={date}
									onChange={(e) => {
										setDate(e.target.value);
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
							)}
						</div>
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Horario
							</label>
							{date && slots.length > 0 ? (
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
													date,
													slot.inicio
												),
												fecha_hora_fin: buildUtcIso(
													date,
													slot.fin
												),
											}));
										}
									}}>
									<option value="">
										Selecciona horario
									</option>
									{slots.map((s) => (
										<option
											key={s.inicio}
											value={s.inicio}>
											{s.inicio} - {s.fin}
										</option>
									))}
								</select>
							) : date ? (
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
				)}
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
								!form.fecha_hora_inicio ||
								!form.fecha_hora_fin
							) {
								setError("Seleccione horario válido");
								return;
							}
							onReschedule({
								fecha_hora_inicio: form.fecha_hora_inicio,
								fecha_hora_fin: form.fecha_hora_fin,
								modalidad: form.modalidad,
							});
						}}>
						Reprogramar
					</button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
};
