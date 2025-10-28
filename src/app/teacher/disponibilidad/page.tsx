"use client";
import React, {
	useEffect,
	useMemo,
	useState,
	Suspense,
} from "react";
import { useSearchParams } from "next/navigation";
import {
	useDisponibilidad,
	useCreateDisponibilidad,
	useDeleteDisponibilidad,
	useUpdateDisponibilidad,
	DisponibilidadItem,
} from "@/hooks/useDisponibilidad";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableHeader,
	TableRow,
	TableHead,
	TableBody,
	TableCell,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetFooter,
} from "@/components/ui/sheet";
import { getApiErrorMessage } from "@/lib/api-client";
import {
	DAYS,
	normalizeDay,
	normalizeTime,
	willCauseOverlap,
} from "@/lib/availability-utils";

function DisponibilidadPageContent() {
	const params = useSearchParams();
	const asignaturaFromQuery = params.get("asignatura");
	const asignaturaId = asignaturaFromQuery
		? Number(asignaturaFromQuery)
		: undefined;

	const [userId, setUserId] = useState<number | null>(null);
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState({
		dia_semana: "",
		hora_inicio: "",
		hora_fin: "",
	});
	const [editing, setEditing] =
		useState<DisponibilidadItem | null>(null);
	const [validationError, setValidationError] = useState<
		string | null
	>(null);

	useEffect(() => {
		if (typeof window === "undefined") return;
		try {
			const userStr = localStorage.getItem("user");
			if (userStr) {
				const u = JSON.parse(userStr);
				setUserId(u.id_usuario || u.id);
			}
		} catch {
			/* ignore */
		}
	}, []);

	const disponibilidad = useDisponibilidad(
		asignaturaId,
		userId || undefined
	);
	const createMut = useCreateDisponibilidad();
	const delMut = useDeleteDisponibilidad();
	const updateMut = useUpdateDisponibilidad();

	const canSubmit = Boolean(
		form.dia_semana &&
			form.hora_inicio &&
			form.hora_fin &&
			asignaturaId &&
			userId
	);

	function resetForm() {
		setForm({
			dia_semana: "",
			hora_inicio: "",
			hora_fin: "",
		});
		setEditing(null);
		setValidationError(null);
	}

	async function handleSubmit() {
		if (!canSubmit) return;
		try {
			const normalized = {
				dia_semana: normalizeDay(form.dia_semana),
				hora_inicio: normalizeTime(form.hora_inicio),
				hora_fin: normalizeTime(form.hora_fin),
			};

			if (normalized.hora_inicio >= normalized.hora_fin) {
				setValidationError(
					"La hora de inicio debe ser menor a la de fin"
				);
				return;
			}

			if (disponibilidad.data) {
				const sameDay = disponibilidad.data.filter(
					(d) => d.dia_semana === normalized.dia_semana
				);
				const existingRanges = sameDay.map((d) => ({
					start: d.hora_inicio,
					end: d.hora_fin,
				}));
				const candidate = {
					start: normalized.hora_inicio,
					end: normalized.hora_fin,
				};
				const editingIndex = editing
					? sameDay.findIndex(
							(r) =>
								r.id_disponibilidad ===
								editing.id_disponibilidad
					  )
					: undefined;
				if (
					willCauseOverlap(
						existingRanges,
						candidate,
						editingIndex
					)
				) {
					setValidationError(
						"La franja se superpone con otra existente"
					);
					return;
				}
			}

			setValidationError(null);

			if (editing) {
				await updateMut.mutateAsync({
					id_disponibilidad: editing.id_disponibilidad,
					id_asignatura: asignaturaId!,
					id_profesor: userId!,
					dia_semana: normalized.dia_semana,
					hora_inicio: normalized.hora_inicio,
					hora_fin: normalized.hora_fin,
				});
			} else {
				await createMut.mutateAsync({
					id_asignatura: asignaturaId!,
					id_profesor: userId!,
					dia_semana: normalized.dia_semana,
					hora_inicio: normalized.hora_inicio,
					hora_fin: normalized.hora_fin,
				});
			}
			resetForm();
			setOpen(false);
		} catch (e) {
			setValidationError(getApiErrorMessage(e));
		}
	}

	const title = useMemo(() => {
		if (!asignaturaId) return "Disponibilidad";
		return `Disponibilidad - Asignatura ${asignaturaId}`;
	}, [asignaturaId]);

	return (
		<div className="p-8">
			<div className="flex flex-wrap justify-between items-start gap-4 mb-6">
				<h1 className="font-bold text-2xl">{title}</h1>
				<div className="max-w-lg text-muted-foreground text-sm">
					Gestiona las franjas horarias en las que estarás
					disponible para tutorías. Estas franjas se usan
					para que los estudiantes agenden.
				</div>
				<Button
					onClick={() => {
						resetForm();
						setOpen(true);
					}}
					disabled={!asignaturaId || !userId}>
					Agregar franja
				</Button>
			</div>
			{!asignaturaId && (
				<p className="text-amber-600 text-sm">
					Selecciona una asignatura desde la página de
					asignaturas.
				</p>
			)}
			{disponibilidad.isLoading && (
				<p>Cargando disponibilidad...</p>
			)}
			{disponibilidad.error && (
				<p className="text-red-600 text-sm">
					{getApiErrorMessage(disponibilidad.error)}
				</p>
			)}
			{disponibilidad.data &&
				disponibilidad.data.length === 0 &&
				!disponibilidad.isLoading && (
					<p className="text-muted-foreground text-sm">
						No hay franjas configuradas todavía.
					</p>
				)}
			{disponibilidad.data &&
				disponibilidad.data.length > 0 && (
					<Table className="mt-4">
						<TableHeader>
							<TableRow>
								<TableHead>Día</TableHead>
								<TableHead>Inicio</TableHead>
								<TableHead>Fin</TableHead>
								<TableHead></TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{disponibilidad.data.map((d) => (
								<TableRow key={d.id_disponibilidad}>
									<TableCell className="capitalize">
										{d.dia_semana}
									</TableCell>
									<TableCell>{d.hora_inicio}</TableCell>
									<TableCell>{d.hora_fin}</TableCell>
									<TableCell className="text-right">
										<div className="flex justify-end gap-2">
											<Button
												size="sm"
												variant="outline"
												onClick={() => {
													setEditing(d);
													setForm({
														dia_semana: d.dia_semana,
														hora_inicio: d.hora_inicio,
														hora_fin: d.hora_fin,
													});
													setValidationError(null);
													setOpen(true);
												}}>
												Editar
											</Button>
											<Button
												size="sm"
												variant="destructive"
												disabled={delMut.isPending}
												onClick={() =>
													delMut.mutate({
														id: d.id_disponibilidad,
														id_profesor: d.id_profesor,
														id_asignatura: d.id_asignatura,
													})
												}>
												Eliminar
											</Button>
										</div>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}

			<Sheet
				open={open}
				onOpenChange={(o) => {
					if (!o) resetForm();
					setOpen(o);
				}}>
				<SheetContent>
					<SheetHeader>
						<SheetTitle>
							{editing
								? "Editar disponibilidad"
								: "Nueva disponibilidad"}
						</SheetTitle>
					</SheetHeader>
					<div className="flex flex-col gap-3 mt-4">
						<div>
							<label className="font-medium text-muted-foreground text-xs uppercase">
								Día
							</label>
							<select
								className="mt-1 px-2 py-1 border rounded w-full text-sm"
								value={form.dia_semana}
								onChange={(e) =>
									setForm((f) => ({
										...f,
										dia_semana: e.target.value,
									}))
								}>
								<option value="">Seleccione un día</option>
								{DAYS.map((d) => (
									<option
										key={d}
										value={d}>
										{d}
									</option>
								))}
							</select>
						</div>
						<Input
							placeholder="Hora inicio (HH:MM o HH:MM:SS)"
							value={form.hora_inicio}
							onChange={(e) =>
								setForm((f) => ({
									...f,
									hora_inicio: e.target.value,
								}))
							}
						/>
						<Input
							placeholder="Hora fin (HH:MM o HH:MM:SS)"
							value={form.hora_fin}
							onChange={(e) =>
								setForm((f) => ({
									...f,
									hora_fin: e.target.value,
								}))
							}
						/>
						{validationError && (
							<p className="text-red-600 text-xs">
								{validationError}
							</p>
						)}
						{!validationError &&
							(createMut.error || updateMut.error) && (
								<p className="text-red-600 text-xs">
									{getApiErrorMessage(
										createMut.error || updateMut.error
									)}
								</p>
							)}
					</div>
					<SheetFooter className="flex gap-2 mt-4">
						<Button
							variant="outline"
							onClick={() => {
								resetForm();
								setOpen(false);
							}}>
							Cancelar
						</Button>
						<Button
							disabled={
								!canSubmit ||
								createMut.isPending ||
								updateMut.isPending
							}
							onClick={handleSubmit}>
							{createMut.isPending || updateMut.isPending
								? "Guardando..."
								: editing
								? "Actualizar"
								: "Guardar"}
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</div>
	);
}

export default function DisponibilidadPage() {
	return (
		<Suspense fallback={<div>Loading...</div>}>
			<DisponibilidadPageContent />
		</Suspense>
	);
}
