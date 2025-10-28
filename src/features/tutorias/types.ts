export interface Tutoria {
	id_tutoria: number;
	id_estudiante: number;
	id_profesor: number;
	id_asignatura: number;
	estudiante?: string;
	profesor?: string;
	fecha_hora_inicio: string;
	fecha_hora_fin: string;
	modalidad: string;
}

export interface TutoriaForm {
	id_estudiante?: string | number;
	id_profesor?: string | number;
	id_asignatura?: string | number;
	fecha_hora_inicio?: string;
	fecha_hora_fin?: string;
	modalidad?: string;
}

export interface Student {
	id: number;
	nombre: string;
}
export interface Profesor {
	id: number;
	nombre: string;
}
export interface Asignatura {
	id: number;
	nombre: string;
}
