"use client";
import {
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	apiFetch,
	getApiErrorMessage,
} from "@/lib/api-client";

export interface DisponibilidadItem {
	id_disponibilidad: number;
	id_profesor: number;
	id_asignatura: number;
	dia_semana: string;
	hora_inicio: string;
	hora_fin: string;
}

export interface CreateDisponibilidadInput {
	id_profesor: number;
	id_asignatura: number;
	dia_semana: string;
	hora_inicio: string;
	hora_fin: string;
}

export function useDisponibilidad(
	asignaturaId?: number,
	profesorId?: number
) {
	return useQuery<DisponibilidadItem[], Error>({
		queryKey: ["disponibilidad", profesorId, asignaturaId],
		queryFn: () =>
			apiFetch(
				`/disponibilidad/asignatura/${asignaturaId}/profesor/${profesorId}`
			),
		enabled: !!asignaturaId && !!profesorId,
		staleTime: 60_000,
	});
}

export function useCreateDisponibilidad() {
	const qc = useQueryClient();
	return useMutation<
		DisponibilidadItem,
		Error,
		CreateDisponibilidadInput
	>({
		mutationFn: (data) =>
			apiFetch(`/disponibilidad/`, {
				method: "POST",
				body: JSON.stringify(data),
			}),
		onSuccess: (data) => {
			qc.invalidateQueries({
				queryKey: [
					"disponibilidad",
					data.id_profesor,
					data.id_asignatura,
				],
			});
		},
	});
}

export function useDeleteDisponibilidad() {
	const qc = useQueryClient();
	return useMutation<
		{ ok: true } | null,
		Error,
		{
			id: number;
			id_profesor: number;
			id_asignatura: number;
		}
	>({
		mutationFn: ({ id }) =>
			apiFetch(`/disponibilidad/${id}`, {
				method: "DELETE",
			}),
		onSuccess: (_res, vars) => {
			qc.invalidateQueries({
				queryKey: [
					"disponibilidad",
					vars.id_profesor,
					vars.id_asignatura,
				],
			});
		},
	});
}

export interface UpdateDisponibilidadInput
	extends CreateDisponibilidadInput {
	id_disponibilidad: number;
}

export function useUpdateDisponibilidad() {
	const qc = useQueryClient();
	return useMutation<
		DisponibilidadItem,
		Error,
		UpdateDisponibilidadInput
	>({
		mutationFn: (data) =>
			apiFetch(
				`/disponibilidad/${data.id_disponibilidad}`,
				{ method: "PUT", body: JSON.stringify(data) }
			),
		onSuccess: (data) => {
			qc.invalidateQueries({
				queryKey: [
					"disponibilidad",
					data.id_profesor,
					data.id_asignatura,
				],
			});
		},
	});
}

export function availabilityError(err: unknown) {
	return getApiErrorMessage(err, "Error de disponibilidad");
}
