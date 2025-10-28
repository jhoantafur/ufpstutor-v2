"use client";
import React, { useEffect, useState } from "react";
import {
	apiFetch,
	getApiErrorMessage,
} from "@/lib/api-client";
import {
	useQuery,
	useMutation,
	useQueryClient,
	UseQueryResult,
} from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
	Table,
	TableHeader,
	TableRow,
	TableHead,
	TableBody,
	TableCell,
} from "@/components/ui/table";

// API base handled by apiFetch proxy; no direct base constant needed

interface Profesor {
	id?: number; // Normalized id (preferred in UI)
	id_usuario?: number; // Backend field name
	nombre: string;
	apellido?: string;
	email?: string;
}

const getProfesorId = (p: Profesor) =>
	p.id ?? p.id_usuario!;

interface Asignatura {
	id?: number;
	id_asignatura?: number;
	nombre?: string;
	nombre_asignatura?: string;
}

const AdminAsignaturasPage: React.FC = () => {
	const [asignaturas, setAsignaturas] = useState<
		Asignatura[]
	>([]);
	const [loading, setLoading] = useState(true);
	const [showCreate, setShowCreate] = useState(false);
	const [
		createSelectedProfesores,
		setCreateSelectedProfesores,
	] = useState<Set<number>>(new Set());
	const [createError, setCreateError] = useState<
		string | null
	>(null);
	const [creating, setCreating] = useState(false);
	const [showEdit, setShowEdit] = useState(false);
	const [showDelete, setShowDelete] = useState(false);
	const [selectedAsignatura, setSelectedAsignatura] =
		useState<Asignatura | null>(null);
	const [form, setForm] = useState<{ nombre: string }>({
		nombre: "",
	});
	const [confirmLoading, setConfirmLoading] =
		useState(false);
	const [deleteError, setDeleteError] = useState<
		string | null
	>(null);
	const [assignSheetOpen, setAssignSheetOpen] =
		useState(false);
	const [assignTarget, setAssignTarget] =
		useState<Asignatura | null>(null);
	const [selectedProfesores, setSelectedProfesores] =
		useState<Set<number>>(new Set());
	const [
		profesoresPorAsignatura,
		setProfesoresPorAsignatura,
	] = useState<Record<number, Profesor[]>>({});

	const queryClient = useQueryClient();

	const asignaturasQuery: UseQueryResult<
		Asignatura[],
		unknown
	> = useQuery<Asignatura[]>({
		queryKey: ["asignaturas"],
		queryFn: async () => apiFetch("/asignaturas/"),
	});
	useEffect(() => {
		if (asignaturasQuery.data)
			setAsignaturas(asignaturasQuery.data);
	}, [asignaturasQuery.data]);

	const profesoresForAsignatura = (id: number) =>
		profesoresPorAsignatura[id] || [];

	const loadProfesoresForAsignaturas = async (
		list: Asignatura[]
	) => {
		const profesoresMap: Record<number, Profesor[]> = {};
		await Promise.all(
			list.map(async (asig) => {
				const id = (asig.id ?? asig.id_asignatura)!;
				try {
					const profs = await apiFetch(
						`/asignaturas/${id}/profesores`
					);
					// Normalize id_usuario -> id for consistent key usage
					profesoresMap[id] = (profs as any[]).map((p) => ({
						...p,
						id: p.id ?? p.id_usuario,
					}));
				} catch {
					profesoresMap[id] = [];
				}
			})
		);
		setProfesoresPorAsignatura(profesoresMap);
	};

	useEffect(() => {
		if (asignaturasQuery.data) {
			loadProfesoresForAsignaturas(
				asignaturasQuery.data as Asignatura[]
			);
		}
	}, [asignaturasQuery.data]);

	// initial load handled by react-query

	const createMutation = useMutation({
		mutationFn: async () =>
			apiFetch<Asignatura>("/asignaturas/", {
				method: "POST",
				body: JSON.stringify({
					nombre_asignatura: form.nombre,
				}),
			}),
	});

	const handleCreateAsignatura = async () => {
		if (!form.nombre) return;
		setCreateError(null);
		setCreating(true);
		let created: any | null = null;
		try {
			created = await createMutation.mutateAsync();
			const newId = created.id_asignatura || created.id;
			if (newId && createSelectedProfesores.size > 0) {
				// Assign professors sequentially to detect first failure
				for (const pid of Array.from(
					createSelectedProfesores
				)) {
					try {
						await apiFetch(
							`/asignaturas/${newId}/profesores`,
							{
								method: "POST",
								body: JSON.stringify({ id_profesor: pid }),
							}
						);
					} catch (err: any) {
						throw new Error(
							`Error asignando profesor ${pid}: ${
								err?.message || ""
							}`
						);
					}
				}
				// Refresh profesores list for new asignatura
				try {
					const profs = await apiFetch(
						`/asignaturas/${newId}/profesores`
					);
					setProfesoresPorAsignatura((prev) => ({
						...prev,
						[newId]: (profs as any[]).map((p) => ({
							...p,
							id: p.id ?? p.id_usuario,
						})),
					}));
				} catch {}
			}
			// Success cleanup
			setShowCreate(false);
			setForm({ nombre: "" });
			setCreateSelectedProfesores(new Set());
			await queryClient.invalidateQueries({
				queryKey: ["asignaturas"],
			});
		} catch (err: any) {
			// Rollback: delete created asignatura if assignments failed
			if (
				created &&
				(created.id_asignatura || created.id)
			) {
				const newId = created.id_asignatura || created.id;
				try {
					await apiFetch(`/asignaturas/${newId}`, {
						method: "DELETE",
					});
				} catch {}
			}
			setCreateError(
				getApiErrorMessage(
					err,
					"Error creando la asignatura"
				)
			);
		} finally {
			setCreating(false);
		}
	};

	const toggleCreateProfesor = (pid: number) => {
		setCreateSelectedProfesores((prev) => {
			const next = new Set(prev);
			if (next.has(pid)) next.delete(pid);
			else next.add(pid);
			return next;
		});
	};
	const handleCreate = async () => {
		setConfirmLoading(true);
		createMutation.mutate(undefined, {
			onSettled: () => setConfirmLoading(false),
		});
	};

	const editMutation = useMutation({
		mutationFn: async () => {
			if (!selectedAsignatura) return;
			const id =
				selectedAsignatura.id ??
				selectedAsignatura.id_asignatura;
			return apiFetch(`/asignaturas/${id}`, {
				method: "PUT",
				body: JSON.stringify({
					nombre_asignatura: form.nombre,
				}),
			});
		},
		onSuccess: async () => {
			setShowEdit(false);
			setSelectedAsignatura(null);
			setForm({ nombre: "" });
			await queryClient.invalidateQueries({
				queryKey: ["asignaturas"],
			});
		},
	});
	const handleEdit = () => {
		setConfirmLoading(true);
		editMutation.mutate(undefined, {
			onSettled: () => setConfirmLoading(false),
		});
	};

	const deleteMutation = useMutation({
		mutationFn: async () => {
			if (!selectedAsignatura) return;
			const id =
				selectedAsignatura.id ??
				selectedAsignatura.id_asignatura;
			return apiFetch(`/asignaturas/${id}`, {
				method: "DELETE",
			});
		},
		onSuccess: async () => {
			setShowDelete(false);
			setSelectedAsignatura(null);
			setDeleteError(null);
			await queryClient.invalidateQueries({
				queryKey: ["asignaturas"],
			});
		},
	});
	const handleDelete = () => {
		setConfirmLoading(true);
		setDeleteError(null);
		deleteMutation.mutate(undefined, {
			onError: async (err: any) => {
				const msg = String(err?.message || "");
				if (
					/\b404\b/.test(msg) ||
					/not\s*found/i.test(msg)
				) {
					// Consider as already deleted; treat as success
					setShowDelete(false);
					setSelectedAsignatura(null);
					setDeleteError(null);
					await queryClient.invalidateQueries({
						queryKey: ["asignaturas"],
					});
					return;
				}
				setDeleteError(
					getApiErrorMessage(
						err,
						"No se pudo eliminar la asignatura. Verifique relaciones vinculadas."
					)
				);
			},
			onSettled: () => setConfirmLoading(false),
		});
	};

	// Profesores global list (for selection)
	const profesoresQuery: UseQueryResult<
		Profesor[],
		unknown
	> = useQuery<Profesor[]>({
		queryKey: ["profesores"],
		queryFn: async () => apiFetch("/users/profesores"),
	});

	const assignMutation = useMutation({
		mutationFn: async (vars: {
			asignaturaId: number;
			profesorId: number;
		}) =>
			apiFetch(
				`/asignaturas/${vars.asignaturaId}/profesores`,
				{
					method: "POST",
					body: JSON.stringify({
						id_profesor: vars.profesorId,
					}),
				}
			),
	});

	const unassignMutation = useMutation({
		mutationFn: async (vars: {
			asignaturaId: number;
			profesorId: number;
		}) =>
			apiFetch(
				`/asignaturas/${vars.asignaturaId}/profesores/${vars.profesorId}`,
				{ method: "DELETE" }
			),
	});

	const toggleProfesorSelection = (id: number) => {
		setSelectedProfesores((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const openAssignSheet = (asig: Asignatura) => {
		setAssignTarget(asig);
		const id = asig.id ?? asig.id_asignatura;
		const current = profesoresPorAsignatura[id || 0] || [];
		setSelectedProfesores(
			new Set(current.map((p) => getProfesorId(p)))
		);
		setAssignSheetOpen(true);
	};

	const saveAssignments = async () => {
		if (!assignTarget) return;
		const id =
			assignTarget.id ?? assignTarget.id_asignatura;
		if (!id) return;
		const currentSet = new Set(
			(profesoresPorAsignatura[id] || []).map((p) =>
				getProfesorId(p)
			)
		);
		const desiredSet = selectedProfesores;
		// Add new
		await Promise.all(
			Array.from(desiredSet)
				.filter((pid) => !currentSet.has(pid))
				.map((pid) =>
					assignMutation.mutateAsync({
						asignaturaId: id,
						profesorId: pid,
					})
				)
		);
		// Remove unselected
		await Promise.all(
			Array.from(currentSet)
				.filter((pid) => !desiredSet.has(pid))
				.map((pid) =>
					unassignMutation.mutateAsync({
						asignaturaId: id,
						profesorId: pid,
					})
				)
		);
		// Refresh this asignatura's profesores
		try {
			const profs = await apiFetch(
				`/asignaturas/${id}/profesores`
			);
			setProfesoresPorAsignatura((prev) => ({
				...prev,
				[id]: (profs as any[]).map((p) => ({
					...p,
					id: p.id ?? p.id_usuario,
				})),
			}));
		} catch {
			/* ignore */
		}
		setAssignSheetOpen(false);
		setAssignTarget(null);
	};

	return (
		<div className="p-8">
			<div className="flex justify-between items-center mb-6">
				<h1 className="font-bold text-2xl">Asignaturas</h1>
				<Button onClick={() => setShowCreate(true)}>
					Crear asignatura
				</Button>
			</div>
			<div className="overflow-x-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>ID</TableHead>
							<TableHead>Nombre</TableHead>
							<TableHead>Profesores</TableHead>
							<TableHead>Acciones</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{asignaturas.map((asignatura) => {
							// Permite id y nombre alternativos si existen, pero ignora el error de TS
							// @ts-ignore
							const id =
								asignatura.id || asignatura.id_asignatura;
							// @ts-ignore
							const nombre =
								asignatura.nombre ||
								asignatura.nombre_asignatura;
							return (
								<TableRow key={id}>
									<TableCell>{id}</TableCell>
									<TableCell>{nombre}</TableCell>
									<TableCell>
										{id !== undefined &&
										profesoresPorAsignatura[id] &&
										profesoresPorAsignatura[id].length >
											0 ? (
											<ul className="ml-4 list-disc">
												{id !== undefined &&
													profesoresPorAsignatura[id].map(
														(p: Profesor) => {
															const pid = getProfesorId(p);
															return (
																<li key={`${id}-${pid}`}>
																	{p.nombre}
																	{p.apellido
																		? ` ${p.apellido}`
																		: ""}{" "}
																	{p.email ? (
																		<span className="text-gray-500 text-xs">
																			({p.email})
																		</span>
																	) : null}
																</li>
															);
														}
													)}
											</ul>
										) : (
											<span className="text-gray-400 text-xs">
												Sin profesores
											</span>
										)}
									</TableCell>
									<TableCell className="flex gap-2">
										<Button
											size="sm"
											variant="outline"
											onClick={() => {
												setSelectedAsignatura(asignatura);
												setForm({ nombre: nombre || "" });
												setShowEdit(true);
											}}>
											Editar
										</Button>
										<Button
											size="sm"
											variant="secondary"
											onClick={() =>
												openAssignSheet(asignatura)
											}>
											Asignar profesores
										</Button>
										<Button
											size="sm"
											variant="destructive"
											onClick={() => {
												setSelectedAsignatura(asignatura);
												setShowDelete(true);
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

			{/* Crear asignatura */}
			<Sheet
				open={showCreate}
				onOpenChange={setShowCreate}>
				<SheetContent className="space-y-4">
					<SheetHeader>
						<SheetTitle>Crear asignatura</SheetTitle>
					</SheetHeader>
					<div className="flex flex-col space-y-4">
						<div>
							<label className="mb-1 font-medium">
								Nombre
							</label>
							<Input
								type="text"
								value={form.nombre}
								onChange={(e) =>
									setForm({ nombre: e.target.value })
								}
								placeholder="Nombre de la asignatura"
							/>
						</div>
						<div className="space-y-2 p-2 pr-1 border rounded max-h-48 overflow-y-auto">
							<div className="font-semibold text-gray-600 text-xs">
								Profesores (opcional)
							</div>
							{profesoresQuery.isLoading && (
								<div className="text-gray-400 text-xs">
									Cargando...
								</div>
							)}
							{profesoresQuery.data &&
								(profesoresQuery.data as any[]).map(
									(raw) => {
										const pid = raw.id ?? raw.id_usuario;
										const checked =
											createSelectedProfesores.has(pid);
										return (
											<label
												key={pid}
												className="flex items-center gap-2 text-xs cursor-pointer">
												<Checkbox
													checked={checked}
													onCheckedChange={() =>
														toggleCreateProfesor(pid)
													}
												/>
												<span>
													{raw.nombre}
													{raw.apellido
														? ` ${raw.apellido}`
														: ""}
												</span>
											</label>
										);
									}
								)}
							{profesoresQuery.data &&
								profesoresQuery.data.length === 0 &&
								!profesoresQuery.isLoading && (
									<div className="text-gray-400 text-xs">
										No hay profesores
									</div>
								)}
						</div>
					</div>
					<SheetFooter className="flex justify-end space-x-2 mt-4">
						<Button
							variant="outline"
							onClick={() => setShowCreate(false)}>
							Cancelar
						</Button>
						{createError && (
							<div className="text-red-500 text-xs whitespace-pre-line">
								{createError}
							</div>
						)}
						<Button
							onClick={handleCreateAsignatura}
							disabled={creating || !form.nombre}>
							{creating ? "Creando..." : "Crear"}
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>

			{/* Editar asignatura */}
			<Sheet
				open={showEdit}
				onOpenChange={setShowEdit}>
				<SheetContent className="space-y-4">
					<SheetHeader>
						<SheetTitle>Editar asignatura</SheetTitle>
					</SheetHeader>
					<div className="flex flex-col space-y-4">
						<label className="mb-1 font-medium">
							Nombre
						</label>
						<Input
							type="text"
							value={form.nombre}
							onChange={(e) =>
								setForm({ nombre: e.target.value })
							}
							placeholder="Nombre de la asignatura"
						/>
					</div>
					<SheetFooter className="flex justify-end space-x-2 mt-4">
						<Button
							variant="outline"
							onClick={() => setShowEdit(false)}>
							Cancelar
						</Button>
						<Button
							onClick={handleEdit}
							disabled={confirmLoading || !form.nombre}>
							Guardar
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>

			{/* ConfirmDialog for delete */}
			<ConfirmDialog
				open={showDelete}
				title="¿Eliminar esta asignatura?"
				description={
					deleteError || "Esta acción no se puede deshacer."
				}
				confirmText="Eliminar"
				cancelText="Cancelar"
				onConfirm={handleDelete}
				onCancel={() => {
					setShowDelete(false);
					setSelectedAsignatura(null);
					setDeleteError(null);
				}}
			/>

			{/* Assign profesores sheet */}
			<Sheet
				open={assignSheetOpen}
				onOpenChange={setAssignSheetOpen}>
				<SheetContent className="space-y-4">
					<SheetHeader>
						<SheetTitle>Asignar profesores</SheetTitle>
					</SheetHeader>
					<div className="space-y-2 pr-2 max-h-[60vh] overflow-y-auto">
						{profesoresQuery.isLoading && (
							<div className="text-gray-500 text-sm">
								Cargando...
							</div>
						)}
						{profesoresQuery.data &&
							(profesoresQuery.data as any[]).map(
								(raw: any) => {
									const p: Profesor = {
										...raw,
										id: raw.id ?? raw.id_usuario,
									};
									const pid = getProfesorId(p);
									return (
										<label
											key={pid}
											className="flex items-center gap-2 text-sm">
											<Checkbox
												checked={selectedProfesores.has(
													pid
												)}
												onCheckedChange={() =>
													toggleProfesorSelection(pid)
												}
											/>
											<span>
												{p.nombre}
												{p.apellido ? ` ${p.apellido}` : ""}
											</span>
										</label>
									);
								}
							)}
					</div>
					<SheetFooter className="flex justify-end space-x-2 mt-4">
						<Button
							variant="outline"
							onClick={() => setAssignSheetOpen(false)}>
							Cancelar
						</Button>
						<Button
							onClick={saveAssignments}
							disabled={
								assignMutation.isPending ||
								unassignMutation.isPending
							}>
							Guardar cambios
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</div>
	);
};

export default AdminAsignaturasPage;
