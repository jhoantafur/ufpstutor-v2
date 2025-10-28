"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
	Table,
	TableHeader,
	TableRow,
	TableHead,
	TableBody,
	TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
	apiFetch,
	getApiErrorMessage,
} from "@/lib/api-client";

interface Asignatura {
	id_asignatura: number;
	nombre_asignatura: string;
}

export default function TeacherAsignaturasPage() {
	const [userId, setUserId] = useState<number | null>(null);
	useEffect(() => {
		if (typeof window === "undefined") return;
		try {
			const userStr = localStorage.getItem("user");
			if (userStr) {
				const userObj = JSON.parse(userStr);
				setUserId(userObj.id_usuario || userObj.id);
			}
		} catch {}
	}, []);

	const asignaturasQuery = useQuery<Asignatura[], Error>({
		queryKey: ["profesor", "asignaturas", userId],
		queryFn: () =>
			apiFetch(`/asignaturas/profesor/${userId}`),
		enabled: !!userId,
		staleTime: 1000 * 60, // 1 min
	});

	return (
		<div className="p-8">
			<div className="flex justify-between items-center mb-6">
				<h1 className="font-bold text-2xl">
					Mis Asignaturas
				</h1>
				<div className="max-w-md text-muted-foreground text-sm text-right">
					Las asignaturas son asignadas por el
					administrador. Aquí solo puedes consultarlas y
					gestionar tus horarios de disponibilidad.
				</div>
			</div>
			{asignaturasQuery.isLoading && <p>Cargando...</p>}
			{asignaturasQuery.error && (
				<p className="text-red-600 text-sm">
					{getApiErrorMessage(asignaturasQuery.error)}
				</p>
			)}
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>ID</TableHead>
						<TableHead>Nombre</TableHead>
						<TableHead>Horario</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{(asignaturasQuery.data || []).map((a) => (
						<TableRow key={a.id_asignatura}>
							<TableCell>{a.id_asignatura}</TableCell>
							<TableCell>{a.nombre_asignatura}</TableCell>
							<TableCell>
								<Button
									size="sm"
									asChild
									variant="outline">
									<Link
										href={`/teacher/disponibilidad?asignatura=${a.id_asignatura}`}>
										Gestionar horario
									</Link>
								</Button>
							</TableCell>
						</TableRow>
					))}
					{asignaturasQuery.data?.length === 0 &&
						!asignaturasQuery.isLoading && (
							<TableRow>
								<TableCell
									colSpan={3}
									className="text-muted-foreground text-sm text-center">
									No tienes asignaturas asignadas.
								</TableCell>
							</TableRow>
						)}
				</TableBody>
			</Table>
		</div>
	);
}
