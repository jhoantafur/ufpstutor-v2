"use client";
import React from "react";
import {
	Tutoria,
	Student,
	Profesor,
	Asignatura,
} from "../types";
import { formatUtc } from "@/lib/date-utils";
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
	Tooltip,
	TooltipTrigger,
	TooltipContent,
	TooltipProvider,
} from "@/components/ui/tooltip";
import { differenceInHours, parseISO } from "date-fns";

interface Props {
	tutorias: Tutoria[];
	dropdownData: {
		students: Student[];
		profesores: Profesor[];
		asignaturas: Asignatura[];
	};
	onReschedule: (t: Tutoria) => void;
	onDelete: (id: number) => void;
}

function canReschedule(fecha_hora_inicio: string) {
	return (
		differenceInHours(
			parseISO(fecha_hora_inicio),
			new Date()
		) >= 24
	);
}

export const TutoriasTable: React.FC<Props> = ({
	tutorias,
	dropdownData,
	onReschedule,
	onDelete,
}) => {
	const getName = (id: any, arr: any[]) => {
		const f = arr.find((u) => String(u.id) === String(id));
		return f ? f.nombre : id;
	};
	return (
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
					{tutorias.map((t) => {
						const resched = canReschedule(
							t.fecha_hora_inicio
						);
						return (
							<TableRow key={t.id_tutoria}>
								<TableCell>{t.id_tutoria}</TableCell>
								<TableCell>
									{getName(
										t.id_estudiante,
										dropdownData.students
									)}
								</TableCell>
								<TableCell>
									{getName(
										t.id_profesor,
										dropdownData.profesores
									)}
								</TableCell>
								<TableCell>
									{getName(
										t.id_asignatura,
										dropdownData.asignaturas
									)}
								</TableCell>
								<TableCell>
									{formatUtc(t.fecha_hora_inicio)}
								</TableCell>
								<TableCell>
									{formatUtc(t.fecha_hora_fin)}
								</TableCell>
								<TableCell>{t.modalidad}</TableCell>
								<TableCell className="flex gap-2">
									<TooltipProvider>
										<Tooltip>
											<TooltipTrigger asChild>
												<span>
													<Button
														size="sm"
														variant="outline"
														disabled={!resched}
														onClick={() => onReschedule(t)}>
														Reprogramar
													</Button>
												</span>
											</TooltipTrigger>
											<TooltipContent>
												{resched
													? "Reprogramar tutoría"
													: "No se puede reprogramar (más de 24h)"}
											</TooltipContent>
										</Tooltip>
									</TooltipProvider>
									<Button
										size="sm"
										variant="destructive"
										onClick={() => onDelete(t.id_tutoria)}>
										Eliminar
									</Button>
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</div>
	);
};
