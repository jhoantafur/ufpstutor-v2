"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import { format, parseISO } from "date-fns";
import {
	FixedSizeList as List,
	ListChildComponentProps,
} from "react-window";
import { useNotifications } from "@/components/notifications-provider";

interface Notification {
	id_notificacion: number;
	titulo: string;
	descripcion?: string;
	leida: boolean;
	fecha_creacion: string;
	id_estudiante?: number;
	id_profesor?: number;
}

export const NotificationsPanel: React.FC = () => {
	const {
		notifications,
		markAsRead,
		markAllAsRead,
		unread,
	} = useNotifications();

	// Adapt shape expected by existing virtualized list row renderer
	const adapted: Notification[] = notifications.map(
		(n) => ({
			id_notificacion: n.id,
			titulo: n.titulo,
			descripcion: n.descripcion,
			leida: n.leida,
			fecha_creacion: n.fecha_creacion,
			// @ts-ignore adding tipo for row rendering via n.tipo
			tipo: (n as any).tipo,
		})
	);

	const NotificationRow = ({
		index,
		style,
		data,
	}: ListChildComponentProps) => {
		const n = data.items[index];
		return (
			<li
				key={n.id_notificacion}
				style={style}
				className={`py-3 px-2 flex flex-col gap-1 ${
					n.leida ? "bg-gray-50" : "bg-red-50"
				}`}>
				<div className="flex justify-between items-center">
					<span
						className={`font-medium ${
							n.leida ? "text-gray-500" : "text-red-700"
						}`}>
						{n.titulo}
					</span>
					{(n as any).tipo && (
						<span className="bg-gray-200 ml-2 px-2 py-0.5 rounded text-[10px] text-gray-600 uppercase tracking-wide">
							{(n as any).tipo}
						</span>
					)}
					{!n.leida && (
						<Button
							size="sm"
							variant="outline"
							onClick={() =>
								data.markAsRead(n.id_notificacion)
							}>
							Marcar como leída
						</Button>
					)}
				</div>
				<div className="text-gray-400 text-xs">
					{format(
						parseISO(n.fecha_creacion),
						"dd/MM/yyyy HH:mm"
					)}
				</div>
				{n.descripcion && (
					<div className="text-gray-700 text-sm">
						{n.descripcion}
					</div>
				)}
			</li>
		);
	};

	return (
		<div className="bg-white shadow p-4 rounded-lg w-full max-w-md">
			<div className="flex justify-between items-center mb-4">
				<h2 className="font-bold text-lg">
					Notificaciones
				</h2>
				{unread > 0 && (
					<Button
						size="sm"
						variant="ghost"
						onClick={markAllAsRead}>
						Marcar todas ({unread})
					</Button>
				)}
			</div>
			{adapted.length === 0 ? (
				<div className="text-gray-500">
					No tienes notificaciones.
				</div>
			) : (
				<List
					height={400}
					itemCount={adapted.length}
					itemSize={90}
					width={"100%"}
					itemData={{ items: adapted, markAsRead }}
					className="divide-y divide-gray-200">
					{NotificationRow}
				</List>
			)}
		</div>
	);
};
