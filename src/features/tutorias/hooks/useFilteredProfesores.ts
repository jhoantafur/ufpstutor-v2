import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

import { Profesor } from "../types";

export function useFilteredProfesores(
	asignaturaId?: number | string
) {
	return useQuery<Profesor[], Error>({
		queryKey: ["profesores", "filtered", asignaturaId],
		queryFn: async () => {
			const res = await apiFetch(
				`/asignaturas/${asignaturaId}/profesores?only_with_availability=true`
			);
			return (res || []).map((p: any) => ({
				id:
					p.id_usuario ||
					p.id ||
					p.id_profesor ||
					p.id_profesor_asignatura,
				nombre:
					p.nombre_completo ||
					`${p.nombre || ""} ${p.apellido || ""}`.trim(),
			}));
		},
		enabled: !!asignaturaId,
		staleTime: 60_000, // Cache for 1 minute
	});
}
