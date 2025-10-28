"use client";
import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetFooter,
	SheetClose,
} from "@/components/ui/sheet";
import {
	Tooltip,
	TooltipTrigger,
	TooltipContent,
	TooltipProvider,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Calendar } from "@/components/ui/calendar";
import {
	format,
	parseISO,
	differenceInHours,
} from "date-fns";
import {
	Table,
	TableHeader,
	TableRow,
	TableHead,
	TableBody,
	TableCell,
} from "@/components/ui/table";
import {
	useQuery,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import Link from "next/link";

const API_URL =
	process.env.NEXT_PUBLIC_API_URL ||
	"http://localhost:8000";

// Types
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

interface TutoriaForm {
	id_estudiante?: string | number;
	id_profesor?: string | number;
	id_asignatura?: string | number;
	fecha_hora_inicio?: string;
	fecha_hora_fin?: string;
	modalidad?: string;
}

interface Student {
	id: number;
	nombre: string;
}
interface Profesor {
	id: number;
	nombre: string;
}
interface Asignatura {
	id: number;
	nombre: string;
}

const EstudianteTutoriasPage: React.FC = () => {
	const [tutorias, setTutorias] = useState<Tutoria[]>([]);
	const [loading, setLoading] = useState(true);
	const [showCreate, setShowCreate] = useState(false);
	const [showReschedule, setShowReschedule] =
		useState(false);
	const [selectedTutoria, setSelectedTutoria] =
		useState<Tutoria | null>(null);
	const [form, setForm] = useState<TutoriaForm>({});
	const [confirmLoading, setConfirmLoading] =
		useState(false);
	const [showDelete, setShowDelete] = useState(false);
	const [deleteId, setDeleteId] = useState<number | null>(
		null
	);
	// Add state for available slots and selected date
	const [availableSlots, setAvailableSlots] = useState<
		{ inicio: string; fin: string }[]
	>([]);
	const [rescheduleDate, setRescheduleDate] =
		useState<string>("");

	const [createDate, setCreateDate] = useState<string>("");
	const [createSlots, setCreateSlots] = useState<
		{ inicio: string; fin: string }[]
	>([]);
	const [availableDates, setAvailableDates] = useState<
		string[]
	>([]);
	// Add loading state for available dates
	const [loadingDates, setLoadingDates] = useState(false);
	const queryClient = useQueryClient();

	// Fetch all tutorias
	const {
		data: tutoriasData = [],
		isLoading: loadingTutorias,
		refetch: refetchTutorias,
	} = useQuery({
		queryKey: ["tutorias"],
		queryFn: async () => {
			return await apiFetch("/tutorias/", {
				useProxy: false,
			});
		},
	});

	// Fetch students, profesores, and asignaturas for dropdowns
	const {
		data: dropdownData = {
			students: [],
			profesores: [],
			asignaturas: [],
		},
		isLoading: loadingDropdowns,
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
				(r: any) =>
					r.nombre_rol &&
					r.nombre_rol.toLowerCase() === "profesor"
			);
			const estudianteRole = roles.find(
				(r: any) =>
					r.nombre_rol &&
					r.nombre_rol.toLowerCase() === "estudiante"
			);

			const mapUserToSelectOption = (user: any) => ({
				id: user.id_usuario || user.id,
				nombre: user.nombre_completo || user.nombre,
			});

			const students = estudianteRole
				? users
						.filter(
							(u: any) => u.id_rol === estudianteRole.id_rol
						)
						.map(mapUserToSelectOption)
				: [];

			const profesores = profesorRole
				? users
						.filter(
							(u: any) => u.id_rol === profesorRole.id_rol
						)
						.map(mapUserToSelectOption)
				: [];

			const mappedAsignaturas = asignaturas.map(
				(a: any) => ({
					id: a.id_asignatura || a.id,
					nombre: a.nombre_asignatura || a.nombre,
				})
			);

			return {
				students,
				profesores,
				asignaturas: mappedAsignaturas,
			};
		},
	});

	// Fetch available slots for reschedule
	const {
		data: availableSlotsData = [],
		refetch: refetchAvailableSlots,
		isLoading: loadingSlots,
	} = useQuery({
		enabled: !!(
			showReschedule &&
			selectedTutoria &&
			rescheduleDate &&
			selectedTutoria.id_profesor &&
			selectedTutoria.id_asignatura
		),
		queryKey: [
			"availableSlots",
			rescheduleDate,
			selectedTutoria?.id_profesor,
			selectedTutoria?.id_asignatura,
			selectedTutoria?.id_tutoria,
		],
		queryFn: async () => {
			if (!selectedTutoria || !rescheduleDate) return [];

			try {
				const res = await apiFetch(
					`/disponibilidad/asignatura/${selectedTutoria.id_asignatura}/profesor/${selectedTutoria.id_profesor}/libres?fecha=${rescheduleDate}`,
					{ useProxy: false }
				);

				// If the tutoria being rescheduled is on the same date, add its current slot as available
				if (
					selectedTutoria &&
					format(
						parseISO(selectedTutoria.fecha_hora_inicio),
						"yyyy-MM-dd"
					) === rescheduleDate
				) {
					const currentSlot = {
						inicio: selectedTutoria.fecha_hora_inicio.slice(
							11,
							19
						),
						fin: selectedTutoria.fecha_hora_fin.slice(
							11,
							19
						),
					};
					const exists = res.some(
						(slot: any) =>
							slot.inicio === currentSlot.inicio &&
							slot.fin === currentSlot.fin
					);
					if (!exists) {
						res.push(currentSlot);
					}
				}
				return res;
			} catch (error) {
				console.error(
					"Error fetching available slots:",
					error
				);
				return [];
			}
		},
	});

	// Reschedule mutation
	const rescheduleMutation = useMutation({
		mutationFn: async (payload: any) => {
			await apiFetch(
				`/tutorias/reschedule/${
					selectedTutoria!.id_tutoria
				}`,
				{
					method: "PATCH",
					body: JSON.stringify(payload),
					useProxy: false,
				}
			);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ["tutorias"],
			});
			setShowReschedule(false);
		},
	});

	// Delete tutoria
	const handleDelete = async (id_tutoria: number) => {
		setConfirmLoading(true);
		try {
			// Find the tutoria and student/profesor for notification BEFORE deleting
			const tutoria = tutoriasData.find(
				(t: Tutoria) => t.id_tutoria === id_tutoria
			);
			const selectedStudent = dropdownData.students.find(
				(s: Student) =>
					String(s.id) === String(tutoria?.id_estudiante)
			);
			const selectedProfesor = dropdownData.profesores.find(
				(p: Profesor) =>
					String(p.id) === String(tutoria?.id_profesor)
			);
			const tutoriaDate = tutoria?.fecha_hora_inicio
				? format(
						parseISO(tutoria.fecha_hora_inicio),
						"dd/MM/yyyy"
				  )
				: "";
			const tutoriaTime = tutoria?.fecha_hora_inicio
				? format(
						parseISO(tutoria.fecha_hora_inicio),
						"HH:mm"
				  )
				: "";

			const notificationPayloads = [
				{
					id_profesor: Number(tutoria?.id_profesor),
					titulo: `Su tutoría del día ${tutoriaDate} a las ${tutoriaTime} con el estudiante ${
						selectedStudent?.nombre ?? ""
					} ha sido cancelada.`,
				},
				{
					id_estudiante: Number(tutoria?.id_estudiante),
					titulo: `Su tutoría del día ${tutoriaDate} a las ${tutoriaTime} con el profesor ${
						selectedProfesor?.nombre ?? ""
					} ha sido cancelada.`,
				},
				{
					id_estudiante: 1, // Admin user id
					titulo: `Se ha cancelado una tutoría en el sistema que estaba programada para el día ${tutoriaDate} a las ${tutoriaTime}.`,
				},
			];

			await Promise.all(
				notificationPayloads.map((payload) =>
					apiFetch("/notifications/", {
						method: "POST",
						body: JSON.stringify(payload),
						useProxy: false,
					}).catch(() => {})
				)
			);

			await apiFetch(`/tutorias/${id_tutoria}`, {
				method: "DELETE",
				useProxy: false,
			});
			setShowDelete(false);
			setDeleteId(null);
			refetchTutorias();
		} catch (err) {
			console.error("Error deleting tutoria:", err);
		} finally {
			setConfirmLoading(false);
		}
	};

	// Open reschedule modal
	const openReschedule = (tutoria: Tutoria) => {
		setSelectedTutoria(tutoria);
		const today = new Date();
		const tutoriaDate = format(
			parseISO(tutoria.fecha_hora_inicio),
			"yyyy-MM-dd"
		);
		setRescheduleDate(
			tutoriaDate > format(today, "yyyy-MM-dd")
				? tutoriaDate
				: ""
		);
		setForm({
			id_profesor: tutoria.id_profesor,
			id_estudiante: tutoria.id_estudiante,
			id_asignatura: tutoria.id_asignatura,
			fecha_hora_inicio: tutoria.fecha_hora_inicio,
			fecha_hora_fin: tutoria.fecha_hora_fin,
			modalidad: tutoria.modalidad,
		});
		setAvailableSlots([]);
		setShowReschedule(true);
	};

	// When rescheduleDate changes, fetch available slots
	useEffect(() => {
		if (
			showReschedule &&
			selectedTutoria &&
			rescheduleDate
		) {
			refetchAvailableSlots();
		}
	}, [rescheduleDate, showReschedule, selectedTutoria]);

	// Reschedule tutoria
	const handleReschedule = async () => {
		setConfirmLoading(true);
		try {
			await rescheduleMutation.mutateAsync({
				fecha_hora_inicio: form.fecha_hora_inicio,
				fecha_hora_fin: form.fecha_hora_fin,
				modalidad: form.modalidad,
			});

			// Send notifications to both profesor and estudiante
			const selectedStudent = dropdownData.students.find(
				(s: Student) =>
					String(s.id) === String(form.id_estudiante)
			);
			const selectedProfesor = dropdownData.profesores.find(
				(p: Profesor) =>
					String(p.id) === String(form.id_profesor)
			);
			const tutoriaDate = form.fecha_hora_inicio
				? format(
						parseISO(form.fecha_hora_inicio as string),
						"dd/MM/yyyy"
				  )
				: "";
			const tutoriaTime = form.fecha_hora_inicio
				? format(
						parseISO(form.fecha_hora_inicio as string),
						"HH:mm"
				  )
				: "";

			const notificationPayloads = [
				{
					id_estudiante: Number(form.id_estudiante),
					titulo: `Tu tutoría con el profesor ${
						selectedProfesor?.nombre ?? ""
					} ha sido reprogramada para el día ${tutoriaDate} a las ${tutoriaTime}.`,
				},
				{
					id_profesor: Number(form.id_profesor),
					titulo: `Tu tutoría con el estudiante ${
						selectedStudent?.nombre ?? ""
					} ha sido reprogramada para el día ${tutoriaDate} a las ${tutoriaTime}.`,
				},
			];

			await Promise.all(
				notificationPayloads.map((payload) =>
					apiFetch("/notifications/", {
						method: "POST",
						body: JSON.stringify(payload),
						useProxy: false,
					}).catch(() => {})
				)
			);

			refetchTutorias();
		} catch (err: any) {
			console.error("Error rescheduling tutoria:", err);
			if (err?.response?.status === 404) {
				alert(
					"Solo se pueden reprogramar tutorías que estén a más de 24 horas de la hora de inicio."
				);
			}
		} finally {
			setConfirmLoading(false);
		}
	};

	// Fetch available slots for create tutoria
	const fetchCreateSlots = async (
		date: string,
		id_profesor: number,
		id_asignatura: number
	) => {
		if (!id_profesor || !id_asignatura || !date) {
			setCreateSlots([]);
			return;
		}

		try {
			const res = await apiFetch(
				`/disponibilidad/asignatura/${id_asignatura}/profesor/${id_profesor}/libres?fecha=${date}`,
				{ useProxy: false }
			);
			setCreateSlots(res);
		} catch (err) {
			console.error("Error fetching slots:", err);
			setCreateSlots([]);
		}
	};

	// Fetch available dates for create tutoria
	const fetchAvailableDates = async (
		id_profesor: number,
		id_asignatura: number
	) => {
		if (!id_profesor || !id_asignatura) {
			setAvailableDates([]);
			return;
		}

		try {
			setLoadingDates(true);
			const today = new Date();
			const endDate = new Date();
			endDate.setDate(endDate.getDate() + 30);

			const res = await apiFetch(
				`/disponibilidad/asignatura/${id_asignatura}/profesor/${id_profesor}/dias_libres?start=${
					today.toISOString().split("T")[0]
				}&end=${endDate.toISOString().split("T")[0]}`,
				{ useProxy: false }
			);
			setAvailableDates(res);
		} catch (error) {
			console.error(
				"Error fetching available dates:",
				error
			);
			setAvailableDates([]);
		} finally {
			setLoadingDates(false);
		}
	};

	// When profesor/asignatura or showCreate changes, fetch available dates
	useEffect(() => {
		if (
			showCreate &&
			form.id_profesor &&
			form.id_asignatura
		) {
			fetchAvailableDates(
				Number(form.id_profesor),
				Number(form.id_asignatura)
			);
		} else {
			setAvailableDates([]);
		}
	}, [form.id_profesor, form.id_asignatura, showCreate]);

	// When createDate changes, fetch available slots for create tutoria
	useEffect(() => {
		if (
			showCreate &&
			form.id_profesor &&
			form.id_asignatura &&
			createDate
		) {
			fetchCreateSlots(
				createDate,
				Number(form.id_profesor),
				Number(form.id_asignatura)
			);
		} else {
			setCreateSlots([]);
		}
	}, [
		createDate,
		form.id_profesor,
		form.id_asignatura,
		showCreate,
	]);

	// Open create tutoria modal
	const openCreate = () => {
		setForm({});
		setCreateDate("");
		setCreateSlots([]);
		setShowCreate(true);
	};

	// Create tutoria
	const handleCreate = async () => {
		setConfirmLoading(true);
		try {
			// Ensure IDs are sent as numbers
			await apiFetch("/tutorias/", {
				method: "POST",
				body: JSON.stringify({
					id_estudiante: Number(form.id_estudiante),
					id_profesor: Number(form.id_profesor),
					id_asignatura: Number(form.id_asignatura),
					fecha_hora_inicio: form.fecha_hora_inicio,
					fecha_hora_fin: form.fecha_hora_fin,
					modalidad: "presencial",
				}),
				useProxy: false,
			});

			// Get selected student and profesor objects
			const selectedStudent = dropdownData.students.find(
				(s: Student) =>
					String(s.id) === String(form.id_estudiante)
			);
			const selectedProfesor = dropdownData.profesores.find(
				(p: Profesor) =>
					String(p.id) === String(form.id_profesor)
			);

			// Format date and time for notification
			const tutoriaDate = form.fecha_hora_inicio
				? format(
						parseISO(form.fecha_hora_inicio as string),
						"dd/MM/yyyy"
				  )
				: "";
			const tutoriaTime = form.fecha_hora_inicio
				? format(
						parseISO(form.fecha_hora_inicio as string),
						"HH:mm"
				  )
				: "";

			// Send notifications to both student and professor, including names and tutoria date/time
			const notificationPayloads = [
				{
					id_estudiante: Number(form.id_estudiante),
					titulo: `Tienes una nueva tutoría programada con el profesor ${
						selectedProfesor?.nombre ?? ""
					} el día ${tutoriaDate} a las ${tutoriaTime}.`,
				},
				{
					id_profesor: Number(form.id_profesor),
					titulo: `Tienes una nueva tutoría programada con el estudiante ${
						selectedStudent?.nombre ?? ""
					} el día ${tutoriaDate} a las ${tutoriaTime}.`,
				},
			];

			await Promise.all(
				notificationPayloads.map((payload) =>
					apiFetch("/notifications/", {
						method: "POST",
						body: JSON.stringify(payload),
						useProxy: false,
					}).catch(() => {})
				)
			);

			setShowCreate(false);
			refetchTutorias();
		} catch (err) {
			console.error("Error creating tutoria:", err);
		} finally {
			setConfirmLoading(false);
		}
	};

	// Helper: check if tutoria can be rescheduled
	const canReschedule = (fecha_hora_inicio: string) => {
		const diff = differenceInHours(
			parseISO(fecha_hora_inicio),
			new Date()
		);
		return diff >= 24; // Only allow if tutoria is more than 24h away
	};

	// Helper to get user name by ID from dropdownData
	const getUserName = (
		id: number | string | undefined,
		type: "students" | "profesores"
	) => {
		if (!id) return "";
		const arr = dropdownData[type];
		const found = arr.find(
			(u: any) => String(u.id) === String(id)
		);
		return found ? found.nombre : id;
	};

	// Helper to get asignatura name by ID
	const getAsignaturaName = (
		id: number | string | undefined
	) => {
		if (!id) return "";
		const found = dropdownData.asignaturas.find(
			(a: any) => String(a.id) === String(id)
		);
		return found ? found.nombre : id;
	};

	// Always fetch available dates for the current profesor when rescheduling
	useEffect(() => {
		if (showReschedule && selectedTutoria) {
			fetchAvailableDates(
				Number(selectedTutoria.id_profesor),
				Number(selectedTutoria.id_asignatura)
			);
		} else {
			setAvailableDates([]);
		}
	}, [showReschedule, selectedTutoria]);

	return (
		<div className="p-8">
			<div className="flex justify-between items-center mb-6">
				<h1 className="font-bold text-2xl">Tutorías</h1>
				<Button onClick={() => setShowCreate(true)}>
					Agendar tutoría
				</Button>
			</div>
			<div className="overflow-x-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>ID</TableHead>
							<TableHead>Estudiante</TableHead>
							<TableHead>Profesor</TableHead>
							<TableHead>Asignatura</TableHead>
							<TableHead>Inicio</TableHead>
							<TableHead>Fin</TableHead>
							<TableHead>Modalidad</TableHead>
							<TableHead>Acciones</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{tutoriasData.map((tutoria: Tutoria) => {
							const reschedulable = canReschedule(
								tutoria.fecha_hora_inicio
							);
							return (
								<TableRow key={tutoria.id_tutoria}>
									<TableCell>
										{tutoria.id_tutoria}
									</TableCell>
									<TableCell>
										{getUserName(
											tutoria.id_estudiante,
											"students"
										)}
									</TableCell>
									<TableCell>
										{getUserName(
											tutoria.id_profesor,
											"profesores"
										)}
									</TableCell>
									<TableCell>
										{getAsignaturaName(
											tutoria.id_asignatura
										)}
									</TableCell>
									<TableCell>
										{formatInTimeZone(
											tutoria.fecha_hora_inicio,
											"UTC",
											"yyyy-MM-dd HH:mm"
										)}
									</TableCell>
									<TableCell>
										{formatInTimeZone(
											tutoria.fecha_hora_fin,
											"UTC",
											"yyyy-MM-dd HH:mm"
										)}
									</TableCell>
									<TableCell>{tutoria.modalidad}</TableCell>
									<TableCell className="flex gap-2">
										<TooltipProvider>
											<Tooltip>
												<TooltipTrigger asChild>
													<span>
														<Button
															size="sm"
															disabled={!reschedulable}
															onClick={() =>
																openReschedule(tutoria)
															}
															variant="outline">
															Reprogramar
														</Button>
													</span>
												</TooltipTrigger>
												<TooltipContent>
													{reschedulable
														? "Reprogramar tutoría"
														: "No se puede reprogramar (más de 24h)"}
												</TooltipContent>
											</Tooltip>
										</TooltipProvider>
										<Button
											size="sm"
											variant="destructive"
											onClick={() => {
												setShowDelete(true);
												setDeleteId(tutoria.id_tutoria);
											}}>
											Eliminar
										</Button>
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</div>

			{/* Sheet for create tutoria */}
			<Sheet
				open={showCreate}
				onOpenChange={setShowCreate}>
				<SheetContent
					aria-describedby="create-tutoria-description"
					className="space-y-4">
					<SheetHeader>
						<SheetTitle>Agendar tutoría</SheetTitle>
						<p
							id="create-tutoria-description"
							className="text-muted-foreground text-sm">
							Complete el formulario para crear una nueva
							tutoría.
						</p>
					</SheetHeader>
					{/* Form fields container */}
					<div className="flex flex-col space-y-4">
						{/* Student */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Estudiante
							</label>
							<select
								className="px-3 py-2 border rounded"
								value={
									form.id_estudiante !== undefined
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
								{dropdownData.students.map((s: Student) => (
									<option
										key={s.id}
										value={String(s.id)}>
										{s.nombre}
									</option>
								))}
							</select>
						</div>

						{/* Profesor */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Profesor
							</label>
							<select
								className="px-3 py-2 border rounded"
								value={
									form.id_profesor !== undefined
										? String(form.id_profesor)
										: ""
								}
								onChange={(e) => {
									setForm((f) => ({
										...f,
										id_profesor: e.target.value
											? Number(e.target.value)
											: undefined,
									}));
									setCreateDate("");
									setCreateSlots([]);
								}}>
								<option value="">
									Selecciona profesor
								</option>
								{dropdownData.profesores.map(
									(p: Profesor) => (
										<option
											key={p.id}
											value={String(p.id)}>
											{p.nombre}
										</option>
									)
								)}
							</select>
						</div>

						{/* Asignatura */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Asignatura
							</label>
							<select
								className="px-3 py-2 border rounded"
								value={
									form.id_asignatura !== undefined
										? String(form.id_asignatura)
										: ""
								}
								onChange={(e) => {
									setForm((f) => ({
										...f,
										id_asignatura: e.target.value
											? Number(e.target.value)
											: undefined,
									}));
									setCreateDate("");
									setCreateSlots([]);
								}}>
								<option value="">
									Selecciona asignatura
								</option>
								{dropdownData.asignaturas.map(
									(a: Asignatura) => (
										<option
											key={a.id}
											value={String(a.id)}>
											{a.nombre}
										</option>
									)
								)}
							</select>
						</div>

						{/* Fecha */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Fecha
							</label>
							{form.id_profesor &&
								form.id_asignatura &&
								(loadingDates ? (
									<div className="text-gray-500 text-sm">
										Cargando fechas...
									</div>
								) : availableDates.length > 0 ? (
									<select
										className="px-3 py-2 border rounded"
										value={createDate}
										onChange={(e) => {
											setCreateDate(e.target.value);
											setForm((f) => ({
												...f,
												fecha_hora_inicio: "",
												fecha_hora_fin: "",
											}));
											setCreateSlots([]);
										}}>
										<option value="">
											Selecciona fecha
										</option>
										{availableDates.map((d) => (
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
								))}
						</div>

						{/* Horario */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Horario
							</label>
							{createDate && createSlots.length > 0 ? (
								<select
									className="mb-2 px-2 py-1 border rounded w-full"
									value={
										form.fecha_hora_inicio?.split("T")[1] ||
										""
									}
									onChange={(e) => {
										const inicio = e.target.value;
										const slot = createSlots.find(
											(s: {
												inicio: string;
												fin: string;
											}) => s.inicio === inicio
										);
										if (slot) {
											setForm((f) => ({
												...f,
												fecha_hora_inicio: `${createDate}T${slot.inicio}`,
												fecha_hora_fin: `${createDate}T${slot.fin}`,
											}));
										}
									}}>
									<option value="">
										Selecciona un horario
									</option>
									{createSlots.map(
										(slot: {
											inicio: string;
											fin: string;
										}) => (
											<option
												key={`${slot.inicio}-${slot.fin}`}
												value={slot.inicio}>
												{slot.inicio} - {slot.fin}
											</option>
										)
									)}
								</select>
							) : createDate ? (
								<div className="text-gray-500 text-sm">
									No hay horarios libres
								</div>
							) : null}
						</div>
					</div>
					<SheetFooter className="flex justify-end space-x-2 mt-4">
						<Button
							variant="outline"
							onClick={() => setShowCreate(false)}>
							Cancelar
						</Button>
						<Button
							onClick={handleCreate}
							disabled={
								confirmLoading ||
								!form.id_estudiante ||
								!form.id_profesor ||
								!form.id_asignatura ||
								!form.fecha_hora_inicio
							}>
							Crear
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>

			{/* Sheet for reschedule tutoria */}
			<Sheet
				open={showReschedule}
				onOpenChange={setShowReschedule}>
				<SheetContent
					aria-describedby="reschedule-tutoria-description"
					className="space-y-4">
					<SheetHeader>
						<SheetTitle>Reprogramar tutoría</SheetTitle>
						<p
							id="reschedule-tutoria-description"
							className="text-muted-foreground text-sm">
							Seleccione nueva fecha y horario para la
							tutoría.
						</p>
					</SheetHeader>
					<div className="flex flex-col space-y-4">
						{/* Show selected tutoria info */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Profesor actual
							</label>
							<div className="px-3 py-2 border rounded">
								{getUserName(
									selectedTutoria?.id_profesor,
									"profesores"
								)}
							</div>
						</div>
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Estudiante
							</label>
							<div className="px-3 py-2 border rounded">
								{getUserName(
									selectedTutoria?.id_estudiante,
									"students"
								)}
							</div>
						</div>
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Asignatura
							</label>
							<div className="px-3 py-2 border rounded">
								{getAsignaturaName(
									selectedTutoria?.id_asignatura
								)}
							</div>
						</div>

						{/* Fecha */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Fecha
							</label>
							{loadingDates ? (
								<div className="text-gray-500 text-sm">
									Cargando fechas...
								</div>
							) : availableDates.length > 0 ? (
								<select
									className="px-3 py-2 border rounded"
									value={rescheduleDate}
									onChange={(e) =>
										setRescheduleDate(e.target.value)
									}>
									<option value="">Selecciona fecha</option>
									{availableDates.map((d) => (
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

						{/* Horario */}
						<div className="flex flex-col">
							<label className="mb-1 font-medium">
								Horario
							</label>
							{rescheduleDate && loadingSlots ? (
								<div className="text-gray-500 text-sm">
									Cargando horarios...
								</div>
							) : rescheduleDate &&
							  availableSlotsData.length > 0 ? (
								<select
									className="mb-2 px-2 py-1 border rounded w-full"
									value={
										form.fecha_hora_inicio?.split("T")[1] ||
										""
									}
									onChange={(e) => {
										const inicio = e.target.value;
										const slot = availableSlotsData.find(
											(s: {
												inicio: string;
												fin: string;
											}) => s.inicio === inicio
										);
										if (slot) {
											setForm((f) => ({
												...f,
												fecha_hora_inicio: `${rescheduleDate}T${slot.inicio}`,
												fecha_hora_fin: `${rescheduleDate}T${slot.fin}`,
											}));
										}
									}}>
									<option value="">
										Selecciona un horario
									</option>
									{availableSlotsData.map(
										(slot: {
											inicio: string;
											fin: string;
										}) => (
											<option
												key={`${slot.inicio}-${slot.fin}`}
												value={slot.inicio}>
												{slot.inicio} - {slot.fin}
											</option>
										)
									)}
								</select>
							) : rescheduleDate ? (
								<div className="text-gray-500 text-sm">
									No hay horarios libres
								</div>
							) : null}
						</div>
					</div>
					<SheetFooter className="flex justify-end space-x-2 mt-4">
						<Button
							variant="outline"
							onClick={() => setShowReschedule(false)}>
							Cancelar
						</Button>
						<Button
							onClick={handleReschedule}
							disabled={
								confirmLoading || !form.fecha_hora_inicio
							}>
							Reprogramar
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>

			{/* ConfirmDialog for delete */}
			<ConfirmDialog
				open={showDelete}
				title="¿Eliminar esta tutoría?"
				description="Esta acción marcará la tutoría como cancelada y la eliminará. ¿Desea continuar?"
				confirmText="Eliminar tutoría"
				cancelText="Cancelar"
				onConfirm={() => {
					if (deleteId) {
						handleDelete(deleteId);
					}
				}}
				onCancel={() => {
					setShowDelete(false);
					setDeleteId(null);
				}}
			/>
		</div>
	);
};

export default EstudianteTutoriasPage;
